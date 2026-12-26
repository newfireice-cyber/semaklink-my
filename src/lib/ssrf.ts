import { isIP } from "node:net";
import { domainToASCII } from "node:url";

const BLOCKED_HOSTNAMES = new Set([
  "localhost",
  "localhost.localdomain",
  "metadata.google.internal",
  "metadata.google.com",
  "metadata",
  "kubernetes",
  "kubernetes.default",
  "kubernetes.default.svc",
]);

const BLOCKED_SUFFIXES = [
  ".localhost",
  ".local",
  ".internal",
  ".intranet",
  ".lan",
  ".home",
  ".corp",
  ".localdomain",
];

export class SsrfError extends Error {
  constructor(message = "Destination is not allowed") {
    super(message);
    this.name = "SsrfError";
  }
}

function ipv4ToInt(ip: string): number | null {
  const parts = ip.split(".");
  if (parts.length !== 4) return null;
  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const octet = Number(part);
    if (octet > 255) return null;
    value = (value << 8) + octet;
  }
  return value >>> 0;
}

function inCidr(ipInt: number, base: string, bits: number): boolean {
  const baseInt = ipv4ToInt(base);
  if (baseInt === null) return false;
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (ipInt & mask) === (baseInt & mask);
}

/**
 * Expands an IPv6 literal (compressed, uppercase, zone id, embedded IPv4 tail)
 * into its eight 16-bit hextets. Returns null when the text is not valid IPv6.
 */
function parseIpv6Hextets(input: string): number[] | null {
  let text = input.trim().toLowerCase().replace(/^\[|\]$/g, "");
  const zone = text.indexOf("%");
  if (zone !== -1) text = text.slice(0, zone);
  if (!text.includes(":") || !/^[0-9a-f:.]+$/.test(text)) return null;

  // Embedded IPv4 tail, e.g. ::ffff:192.168.0.1
  const lastColon = text.lastIndexOf(":");
  const tail = text.slice(lastColon + 1);
  if (tail.includes(".")) {
    const v4 = ipv4ToInt(tail);
    if (v4 === null) return null;
    const hi = ((v4 >>> 16) & 0xffff).toString(16);
    const lo = (v4 & 0xffff).toString(16);
    text = `${text.slice(0, lastColon + 1)}${hi}:${lo}`;
  }

  const halves = text.split("::");
  if (halves.length > 2) return null;

  const parseGroups = (part: string): number[] | null => {
    if (part === "") return [];
    const groups: number[] = [];
    for (const group of part.split(":")) {
      if (!/^[0-9a-f]{1,4}$/.test(group)) return null;
      groups.push(Number.parseInt(group, 16));
    }
    return groups;
  };

  const head = parseGroups(halves[0]);
  if (head === null) return null;
  if (halves.length === 1) return head.length === 8 ? head : null;

  const rest = parseGroups(halves[1]);
  if (rest === null) return null;
  const missing = 8 - head.length - rest.length;
  if (missing < 1) return null;
  return [...head, ...new Array<number>(missing).fill(0), ...rest];
}

function hextetsToIpv4(hi: number, lo: number): string {
  return `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
}

function isPrivateOrReservedIpv6(text: string): boolean {
  const h = parseIpv6Hextets(text);
  // Not a valid IPv6 literal: keep the previous behaviour and do not classify it.
  if (h === null) return false;

  const firstFiveZero = h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0;

  // :: (unspecified) and ::1 (loopback)
  if (firstFiveZero && h[5] === 0 && h[6] === 0 && (h[7] === 0 || h[7] === 1)) {
    return true;
  }

  // IPv4-mapped (::ffff:0:0/96) and deprecated IPv4-compatible (::/96) forms:
  // judge the embedded IPv4 address.
  if (firstFiveZero && (h[5] === 0xffff || h[5] === 0)) {
    return isPrivateOrReservedIp(hextetsToIpv4(h[6], h[7]));
  }
  if (h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0xffff && h[5] === 0) {
    return isPrivateOrReservedIp(hextetsToIpv4(h[6], h[7]));
  }

  // NAT64 well-known prefix 64:ff9b::/96 embeds an IPv4 address.
  if (h[0] === 0x64 && h[1] === 0xff9b && h[2] === 0 && h[3] === 0 && h[4] === 0 && h[5] === 0) {
    return isPrivateOrReservedIp(hextetsToIpv4(h[6], h[7]));
  }
  // NAT64 local-use prefix 64:ff9b:1::/48 (RFC 8215) is reserved for local-use translation.
  if (h[0] === 0x64 && h[1] === 0xff9b && h[2] === 1) {
    return true;
  }

  // Unique local fc00::/7
  if ((h[0] & 0xfe00) === 0xfc00) return true;
  // Link-local fe80::/10 (fe80:: through febf:ffff:...:ffff)
  if ((h[0] & 0xffc0) === 0xfe80) return true;
  // Multicast ff00::/8
  if ((h[0] & 0xff00) === 0xff00) return true;
  // Discard-only 100::/64
  if (h[0] === 0x0100 && h[1] === 0 && h[2] === 0 && h[3] === 0) return true;

  return false;
}

export function isBenchmarkIp(ip: string): boolean {
  const ipInt = ipv4ToInt(ip.trim());
  return ipInt !== null && inCidr(ipInt, "198.18.0.0", 15);
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase().replace(/^\[|\]$/g, "");

  if (normalized.includes(":")) {
    return isPrivateOrReservedIpv6(normalized);
  }

  const ipInt = ipv4ToInt(normalized);
  if (ipInt === null) return true;

  return (
    inCidr(ipInt, "0.0.0.0", 8) ||
    inCidr(ipInt, "10.0.0.0", 8) ||
    inCidr(ipInt, "100.64.0.0", 10) ||
    inCidr(ipInt, "127.0.0.0", 8) ||
    inCidr(ipInt, "169.254.0.0", 16) ||
    inCidr(ipInt, "172.16.0.0", 12) ||
    inCidr(ipInt, "192.0.0.0", 24) ||
    inCidr(ipInt, "192.0.2.0", 24) ||
    inCidr(ipInt, "192.168.0.0", 16) ||
    inCidr(ipInt, "198.51.100.0", 24) ||
    inCidr(ipInt, "203.0.113.0", 24) ||
    inCidr(ipInt, "224.0.0.0", 4) ||
    inCidr(ipInt, "240.0.0.0", 4)
  );
}

function parseIpv4Literal(hostname: string): string | null {
  if (isIP(hostname) === 4) return hostname;

  if (/^\d+$/.test(hostname)) {
    const value = Number(hostname);
    if (!Number.isSafeInteger(value) || value < 0 || value > 0xffffffff) {
      return null;
    }
    return [
      (value >>> 24) & 255,
      (value >>> 16) & 255,
      (value >>> 8) & 255,
      value & 255,
    ].join(".");
  }

  if (/^0x[0-9a-f]+$/i.test(hostname)) {
    const value = Number.parseInt(hostname, 16);
    if (!Number.isSafeInteger(value) || value < 0 || value > 0xffffffff) {
      return null;
    }
    return [
      (value >>> 24) & 255,
      (value >>> 16) & 255,
      (value >>> 8) & 255,
      value & 255,
    ].join(".");
  }

  const dotted = hostname.split(".");
  if (dotted.length === 4 && dotted.every((part) => /^(0x[0-9a-f]+|\d+)$/i.test(part))) {
    const octets = dotted.map((part) =>
      part.toLowerCase().startsWith("0x")
        ? Number.parseInt(part, 16)
        : Number(part),
    );
    if (octets.every((n) => Number.isInteger(n) && n >= 0 && n <= 255)) {
      return octets.join(".");
    }
  }

  return null;
}

export function canonicalizeHostname(hostname: string): string {
  const stripped = hostname.trim().toLowerCase().replace(/\.$/, "").replace(/^\[|\]$/g, "");
  const ascii = domainToASCII(stripped);
  return ascii || stripped;
}

export function hostnameLooksBlocked(hostname: string): boolean {
  const host = canonicalizeHostname(hostname);
  if (!host) return true;
  if (BLOCKED_HOSTNAMES.has(host)) return true;
  if (BLOCKED_SUFFIXES.some((suffix) => host.endsWith(suffix))) return true;

  const ipv4 = parseIpv4Literal(host);
  if (ipv4) return isPrivateOrReservedIp(ipv4) || isBenchmarkIp(ipv4);
  if (isIP(host)) return isPrivateOrReservedIp(host) || isBenchmarkIp(host);
  return false;
}

export function isBlockedResolvedIp(ip: string): boolean {
  // 198.18.0.0/15 is RFC 2544 benchmarking space. Some sandboxed resolvers
  // answer public hostnames with these addresses, so resolved results are
  // allowed while literal 198.18 URLs stay blocked.
  return isPrivateOrReservedIp(ip);
}

export function assertPublicHttpUrl(url: URL): void {
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new SsrfError("Only http and https URLs can be checked");
  }
  if (url.username || url.password) {
    // Credential-trick URLs are still analysed as text, but we refuse to fetch them.
    throw new SsrfError("URLs with embedded credentials are not fetched");
  }
  if (!url.hostname) {
    throw new SsrfError("URL is missing a hostname");
  }
  if (hostnameLooksBlocked(url.hostname)) {
    throw new SsrfError("Private, loopback, or metadata destinations are blocked");
  }
}

export function isRawIpHostname(hostname: string): boolean {
  const host = canonicalizeHostname(hostname);
  return Boolean(parseIpv4Literal(host) || isIP(host));
}
