import { getDomain } from "tldts";
import { checkDns } from "./dns-check";
import { extractFirstUrl, normalizeUserUrl } from "./extract-url";
import { detectBrandMatch } from "./lookalike";
import { lookupRdap } from "./rdap";
import { unrollRedirects } from "./safe-fetch";
import {
  SsrfError,
  assertPublicHttpUrl,
  canonicalizeHostname,
  hostnameLooksBlocked,
} from "./ssrf";
import { checkTls } from "./tls-check";
import type { CheckErrorCode, CheckResult, Signal, Verdict } from "./types";
import { collectStaticUrlSignals, pathLooksDangerous } from "./url-flags";

export class CheckError extends Error {
  code: CheckErrorCode;
  constructor(code: CheckErrorCode, message: string) {
    super(message);
    this.code = code;
    this.name = "CheckError";
  }
}

function uniqueSignals(signals: Signal[]): Signal[] {
  const seen = new Set<string>();
  const out: Signal[] = [];
  for (const signal of signals) {
    const key = `${signal.id}:${JSON.stringify(signal.params ?? {})}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(signal);
  }
  return out;
}

function scoreVerdict(signals: Signal[], official: boolean): Verdict {
  const ids = new Set(signals.map((signal) => signal.id));
  if (
    ids.has("lookalike_brand") ||
    ids.has("apk_download") ||
    ids.has("credential_trick") ||
    ids.has("raw_ip") ||
    ids.has("ssrf_blocked")
  ) {
    return "high";
  }

  if (official) {
    if (
      ids.has("https_missing") ||
      ids.has("tls_invalid") ||
      ids.has("dns_fail") ||
      ids.has("punycode")
    ) {
      return "caution";
    }
    return "official";
  }

  let score = 0;
  if (ids.has("punycode")) score += 40;
  if (ids.has("suspicious_tld")) score += 25;
  if (ids.has("url_shortener")) score += 20;
  if (ids.has("shortener_unresolved")) score += 25;
  if (ids.has("excessive_subdomains")) score += 20;
  if (ids.has("https_missing")) score += 25;
  if (ids.has("tls_invalid")) score += 35;
  if (ids.has("domain_age_new_30")) score += 45;
  if (ids.has("domain_age_new_90")) score += 20;
  if (ids.has("dns_fail")) score += 30;
  if (ids.has("fetch_failed")) score += 10;

  if (score >= 70) return "high";
  if (score >= 25) return "caution";
  return "low";
}

export async function analyzeInput(rawInput: string): Promise<CheckResult> {
  const input = rawInput.trim();
  if (!input) {
    throw new CheckError("empty", "Paste a link or message first");
  }
  if (input.length > 4000) {
    throw new CheckError("too_long", "That message is too long to check");
  }

  const extracted = extractFirstUrl(input);
  if (!extracted.url) {
    throw new CheckError("no_url", "No link was found in that text");
  }

  let parsed: URL;
  try {
    parsed = normalizeUserUrl(extracted.url);
  } catch {
    throw new CheckError("invalid_url", "That does not look like a valid link");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new CheckError("unsupported_scheme", "Only http and https links can be checked");
  }

  const signals: Signal[] = collectStaticUrlSignals(parsed);
  const startHost = canonicalizeHostname(parsed.hostname);
  const startBrand = detectBrandMatch(startHost);

  if (startBrand.kind === "official") {
    signals.push({
      id: "official_domain",
      severity: "ok",
      params: { brand: startBrand.brand.name, domain: startHost },
    });
  } else if (startBrand.kind === "lookalike") {
    signals.push({
      id: "lookalike_brand",
      severity: "high",
      params: { brand: startBrand.brand.name, host: startHost },
    });
  }

  const checkedAt = new Date().toISOString();
  const base = {
    inputUrl: parsed.toString(),
    extractedFromMessage: extracted.extractedFromMessage,
    checkedAt,
  };

  if (hostnameLooksBlocked(startHost) || parsed.username || parsed.password) {
    signals.push({
      id: "ssrf_blocked",
      severity: "high",
      params: { host: startHost },
    });
    const unique = uniqueSignals(signals);
    return {
      ...base,
      finalUrl: parsed.toString(),
      hostname: startHost,
      registrableDomain: getDomain(startHost),
      verdict: "high",
      signals: unique,
      redirects: [],
      dns: null,
      tls: null,
      rdap: null,
      officialBrand: startBrand.kind === "official" ? startBrand.brand.name : null,
      impersonatedBrand:
        startBrand.kind === "lookalike" ? startBrand.brand.name : null,
    };
  }

  try {
    assertPublicHttpUrl(parsed);
  } catch (error) {
    if (error instanceof SsrfError) {
      throw new CheckError("blocked", error.message);
    }
    throw error;
  }

  const dns = await checkDns(startHost);
  if (dns.resolves) {
    signals.push({
      id: "dns_ok",
      severity: "ok",
      params: {
        ns: dns.ns.slice(0, 3).join(", ") || "none",
      },
    });
  } else {
    signals.push({ id: "dns_fail", severity: "caution", params: { host: startHost } });
  }

  let finalUrl = parsed;
  let redirects: CheckResult["redirects"] = [];
  try {
    const unrolled = await unrollRedirects(parsed, { maxHops: 5, timeoutMs: 5000 });
    redirects = unrolled.hops.map((hop) => ({ url: hop.url, status: hop.status }));
    finalUrl = unrolled.finalUrl;
    if (unrolled.blocked) {
      signals.push({
        id: "ssrf_blocked",
        severity: "high",
        params: { host: canonicalizeHostname(finalUrl.hostname) },
      });
    }
    if (redirects.length > 1) {
      signals.push({
        id: "redirect_chain",
        severity: "info",
        params: { hops: redirects.length - 1, final: finalUrl.toString() },
      });
    }
    signals.push({
      id: "final_destination",
      severity: "info",
      params: { url: finalUrl.toString() },
    });

    const lastHop = unrolled.hops.at(-1);
    const disposition = `${lastHop?.contentDisposition ?? ""} ${lastHop?.contentType ?? ""}`.toLowerCase();
    if (
      pathLooksDangerous(finalUrl) ||
      disposition.includes(".apk") ||
      disposition.includes("application/vnd.android")
    ) {
      signals.push({
        id: "apk_download",
        severity: "high",
        params: { ext: ".apk" },
      });
    }
  } catch (error) {
    if (error instanceof SsrfError) {
      signals.push({
        id: "ssrf_blocked",
        severity: "high",
        params: { host: startHost },
      });
    } else {
      signals.push({
        id: "fetch_failed",
        severity: "info",
        params: { host: startHost },
      });
      if (signals.some((signal) => signal.id === "url_shortener")) {
        signals.push({ id: "shortener_unresolved", severity: "caution" });
      }
    }
  }

  const finalHost = canonicalizeHostname(finalUrl.hostname);
  if (finalHost !== startHost) {
    const finalFlags = collectStaticUrlSignals(finalUrl);
    signals.push(...finalFlags);
    const finalBrand = detectBrandMatch(finalHost);
    if (finalBrand.kind === "official") {
      signals.push({
        id: "official_domain",
        severity: "ok",
        params: { brand: finalBrand.brand.name, domain: finalHost },
      });
    } else if (finalBrand.kind === "lookalike") {
      signals.push({
        id: "lookalike_brand",
        severity: "high",
        params: { brand: finalBrand.brand.name, host: finalHost },
      });
    }
  }

  if (finalUrl.protocol === "https:") {
    signals.push({ id: "https_ok", severity: "ok" });
  } else {
    signals.push({ id: "https_missing", severity: "caution" });
  }

  const [tls, rdap] = await Promise.all([
    finalUrl.protocol === "https:" || parsed.protocol === "https:"
      ? checkTls(finalHost)
      : Promise.resolve(null),
    lookupRdap(finalHost),
  ]);

  if (tls) {
    if (tls.ok) {
      const failedFetch = signals.findIndex((signal) => signal.id === "fetch_failed");
      if (failedFetch >= 0) signals.splice(failedFetch, 1);
      signals.push({
        id: "tls_info",
        severity: "ok",
        params: {
          issuer: tls.issuer ?? "unknown",
          ageDays: tls.ageDays ?? 0,
        },
      });
    } else if (tls.error === "timeout" || tls.error === "blocked") {
      signals.push({ id: "tls_unavailable", severity: "info" });
    } else {
      signals.push({
        id: "tls_invalid",
        severity: "caution",
        params: { reason: "invalid" },
      });
    }
  }

  if (rdap.available && typeof rdap.ageDays === "number") {
    if (rdap.ageDays < 30) {
      signals.push({
        id: "domain_age_new_30",
        severity: "high",
        params: { days: rdap.ageDays },
      });
    } else if (rdap.ageDays < 90) {
      signals.push({
        id: "domain_age_new_90",
        severity: "caution",
        params: { days: rdap.ageDays },
      });
    } else {
      signals.push({
        id: "domain_age_ok",
        severity: "ok",
        params: { days: rdap.ageDays },
      });
    }
  } else {
    signals.push({ id: "rdap_unavailable", severity: "info" });
  }

  const unique = uniqueSignals(signals);
  const finalBrand = detectBrandMatch(finalHost);
  const official =
    (startBrand.kind === "official" || finalBrand.kind === "official") &&
    !unique.some((signal) => signal.id === "lookalike_brand");

  if (official && unique.some((signal) => signal.id === "https_missing")) {
    unique.push({ id: "http_only_official", severity: "caution" });
  }

  return {
    ...base,
    finalUrl: finalUrl.toString(),
    hostname: finalHost,
    registrableDomain: getDomain(finalHost),
    verdict: scoreVerdict(unique, official),
    signals: unique,
    redirects,
    dns,
    tls,
    rdap,
    officialBrand:
      finalBrand.kind === "official"
        ? finalBrand.brand.name
        : startBrand.kind === "official"
          ? startBrand.brand.name
          : null,
    impersonatedBrand:
      finalBrand.kind === "lookalike"
        ? finalBrand.brand.name
        : startBrand.kind === "lookalike"
          ? startBrand.brand.name
          : null,
  };
}
