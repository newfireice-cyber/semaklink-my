import { getDomain, getPublicSuffix } from "tldts";
import {
  DANGEROUS_EXTENSIONS,
  SUSPICIOUS_TLDS,
  URL_SHORTENERS,
} from "./brands";
import { canonicalizeHostname, isRawIpHostname } from "./ssrf";
import type { Signal } from "./types";

export function collectStaticUrlSignals(url: URL): Signal[] {
  const signals: Signal[] = [];
  const hostname = canonicalizeHostname(url.hostname);
  const registrable = getDomain(hostname);
  const labels = hostname.split(".").filter(Boolean);

  if (url.username || url.password || url.href.includes("@")) {
    signals.push({
      id: "credential_trick",
      severity: "high",
    });
  }

  if (isRawIpHostname(hostname)) {
    signals.push({
      id: "raw_ip",
      severity: "high",
      params: { host: hostname },
    });
  }

  if (hostname.includes("xn--") || url.hostname.toLowerCase().includes("xn--")) {
    signals.push({
      id: "punycode",
      severity: "caution",
      params: { host: hostname },
    });
  }

  if (labels.length >= 5) {
    signals.push({
      id: "excessive_subdomains",
      severity: "caution",
      params: { count: labels.length },
    });
  }

  const publicSuffix = getPublicSuffix(hostname) ?? "";
  const tld = publicSuffix.split(".").pop() ?? "";
  if (SUSPICIOUS_TLDS.has(tld)) {
    signals.push({
      id: "suspicious_tld",
      severity: "caution",
      params: { tld: `.${tld}` },
    });
  }

  const path = `${url.pathname}${url.search}`.toLowerCase();
  const dangerous = DANGEROUS_EXTENSIONS.find((ext) => path.includes(ext));
  if (dangerous) {
    signals.push({
      id: "apk_download",
      severity: "high",
      params: { ext: dangerous },
    });
  }

  const shortenerHost = registrable ?? hostname;
  if (URL_SHORTENERS.has(shortenerHost) || URL_SHORTENERS.has(hostname)) {
    signals.push({
      id: "url_shortener",
      severity: "caution",
      params: { host: shortenerHost },
    });
  }

  return signals;
}

export function pathLooksDangerous(url: URL): boolean {
  const path = `${url.pathname}${url.search}`.toLowerCase();
  return DANGEROUS_EXTENSIONS.some((ext) => path.includes(ext));
}
