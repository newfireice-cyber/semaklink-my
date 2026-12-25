import { getDomain } from "tldts";
import { domainToUnicode } from "node:url";
import { MALAYSIAN_BRANDS, type Brand } from "./brands";
import { canonicalizeHostname } from "./ssrf";

export type BrandMatch =
  | { kind: "official"; brand: Brand }
  | { kind: "lookalike"; brand: Brand; reason: "keyword" | "typosquat" | "hyphen" }
  | { kind: "none" };

const CONFUSABLES: Record<string, string> = {
  "0": "o",
  "1": "l",
  "3": "e",
  "4": "a",
  "5": "s",
  "7": "t",
  "@": "a",
  $: "s",
};

function foldConfusables(value: string): string {
  return value
    .toLowerCase()
    .split("")
    .map((char) => CONFUSABLES[char] ?? char)
    .join("");
}

function compact(value: string): string {
  return foldConfusables(value).replace(/[^a-z0-9]/g, "");
}

function tokens(hostname: string): string[] {
  return foldConfusables(hostname)
    .split(/[.-]/)
    .map((part) => part.replace(/[^a-z0-9]/g, ""))
    .filter(Boolean);
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 0; i < a.length; i += 1) {
    let last = i;
    prev[0] = i + 1;
    for (let j = 0; j < b.length; j += 1) {
      const current = prev[j + 1];
      const cost = a[i] === b[j] ? 0 : 1;
      prev[j + 1] = Math.min(prev[j + 1] + 1, prev[j] + 1, last + cost);
      last = current;
    }
  }
  return prev[b.length];
}

export function hostMatchesOfficialDomain(hostname: string, domain: string): boolean {
  const host = canonicalizeHostname(hostname);
  const official = canonicalizeHostname(domain);
  return host === official || host.endsWith(`.${official}`);
}

export function findOfficialBrand(hostname: string): Brand | null {
  for (const brand of MALAYSIAN_BRANDS) {
    if (brand.officialDomains.some((domain) => hostMatchesOfficialDomain(hostname, domain))) {
      return brand;
    }
  }
  return null;
}

export function detectBrandMatch(hostname: string): BrandMatch {
  const ascii = canonicalizeHostname(hostname);
  const unicode = (domainToUnicode(ascii) || ascii).toLowerCase();
  const official = findOfficialBrand(ascii) ?? findOfficialBrand(unicode);
  if (official) {
    return { kind: "official", brand: official };
  }

  const hostTokens = new Set([...tokens(ascii), ...tokens(unicode)]);
  const packed = compact(`${ascii} ${unicode}`);
  const hyphenated = ascii.includes("-") || unicode.includes("-");

  for (const brand of MALAYSIAN_BRANDS) {
    for (const keyword of brand.keywords) {
      const folded = compact(keyword);
      if (folded.length >= 4 && packed.includes(folded)) {
        return {
          kind: "lookalike",
          brand,
          reason: hyphenated ? "hyphen" : "keyword",
        };
      }
    }
    for (const keyword of brand.shortKeywords) {
      if (hostTokens.has(compact(keyword))) {
        return {
          kind: "lookalike",
          brand,
          reason: hyphenated ? "hyphen" : "keyword",
        };
      }
    }

    const registrable = getDomain(ascii) ?? ascii;
    const sld = registrable.split(".")[0] ?? "";
    for (const domain of brand.officialDomains) {
      const officialSld = domain.split(".")[0] ?? "";
      if (officialSld.length < 5 || sld.length < 5) continue;
      const distance = levenshtein(foldConfusables(sld), foldConfusables(officialSld));
      if (distance > 0 && distance <= 2) {
        return { kind: "lookalike", brand, reason: "typosquat" };
      }
    }
  }

  return { kind: "none" };
}
