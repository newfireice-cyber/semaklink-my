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

export function isBenchmarkIp(ip: string): boolean {
  const ipInt = ipv4ToInt(ip.trim());
  return ipInt !== null && inCidr(ipInt, "198.18.0.0", 15);
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = ip.trim().toLowerCase().replace(/^\[|\]$/g, "");

  if (normalized.includes(":")) {
    if (
      normalized === "::1" ||
      normalized === "::" ||
      normalized === "0:0:0:0:0:0:0:1" ||
      normalized === "0:0:0:0:0:0:0:0"
    ) {
      return true;
    }
    if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true;
    if (normalized.startsWith("fe80:")) return true;
    if (normalized.startsWith("ff")) return true;
    const mapped = normalized.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i);
    if (mapped) return isPrivateOrReservedIp(mapped[1]);
    const mappedHex = normalized.match(/^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/i);
    if (mappedHex) {
      const hi = Number.parseInt(mappedHex[1], 16);
      const lo = Number.parseInt(mappedHex[2], 16);
      const ipv4 = `${(hi >> 8) & 255}.${hi & 255}.${(lo >> 8) & 255}.${lo & 255}`;
      return isPrivateOrReservedIp(ipv4);
    }
    return false;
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
