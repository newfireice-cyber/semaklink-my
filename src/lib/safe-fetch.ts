import dns from "node:dns";
import http from "node:http";
import https from "node:https";
import { URL } from "node:url";
import {
  SsrfError,
  assertPublicHttpUrl,
  isBlockedResolvedIp,
} from "./ssrf";

const MAX_BODY_BYTES = 32_768;
const USER_AGENT =
  "SemakLinkMY/1.0 (+https://semaklink; Malaysia scam-link checker)";

export type SafeHop = {
  url: string;
  status: number;
  location: string | null;
  contentType: string | null;
  contentDisposition: string | null;
};

type LookupCallback = (
  err: NodeJS.ErrnoException | null,
  address: string | dns.LookupAddress[],
  family?: number,
) => void;

export function ssrfSafeLookup(
  hostname: string,
  options: dns.LookupOptions,
  callback: LookupCallback,
): void {
  dns.lookup(hostname, { all: true, verbatim: true }, (err, addresses) => {
    if (err) {
      callback(err, "", 4);
      return;
    }
    const list = Array.isArray(addresses) ? addresses : [];
    const safe = list.filter((entry) => !isBlockedResolvedIp(entry.address));
    if (safe.length === 0) {
      callback(new SsrfError("Resolved address is private or reserved"), "", 4);
      return;
    }
    if (options.all) {
      callback(null, safe);
      return;
    }
    callback(null, safe[0].address, safe[0].family);
  });
}

function requestOnce(
  url: URL,
  method: "HEAD" | "GET",
  timeoutMs: number,
): Promise<SafeHop> {
  assertPublicHttpUrl(url);

  const transport = url.protocol === "https:" ? https : http;
  const port = url.port
    ? Number(url.port)
    : url.protocol === "https:"
      ? 443
      : 80;

  return new Promise((resolve, reject) => {
    const req = transport.request(
      {
        protocol: url.protocol,
        hostname: url.hostname,
        port,
        path: `${url.pathname}${url.search}`,
        method,
        lookup: ssrfSafeLookup,
        servername: url.hostname,
        timeout: timeoutMs,
        headers: {
          "user-agent": USER_AGENT,
          accept: "*/*",
          "accept-encoding": "identity",
          ...(method === "GET" ? { range: "bytes=0-2047" } : {}),
        },
      },
      (res) => {
        const hop: SafeHop = {
          url: url.toString(),
          status: res.statusCode ?? 0,
          location: res.headers.location ?? null,
          contentType: res.headers["content-type"] ?? null,
          contentDisposition: Array.isArray(res.headers["content-disposition"])
            ? res.headers["content-disposition"].join(" ")
            : (res.headers["content-disposition"] ?? null),
        };

        let received = 0;
        res.on("data", (chunk: Buffer) => {
          received += chunk.length;
          if (received > MAX_BODY_BYTES) {
            res.destroy();
          }
        });
        res.on("end", () => resolve(hop));
        res.on("close", () => resolve(hop));
        res.on("error", reject);
      },
    );

    req.on("timeout", () => {
      req.destroy(new Error("Request timed out"));
    });
    req.on("error", reject);
    req.end();
  });
}

export async function fetchHop(
  url: URL,
  timeoutMs: number,
): Promise<SafeHop> {
  try {
    const head = await requestOnce(url, "HEAD", timeoutMs);
    if (head.status !== 405 && head.status !== 403 && head.status !== 501) {
      return head;
    }
  } catch (error) {
    if (error instanceof SsrfError) throw error;
  }
  return requestOnce(url, "GET", timeoutMs);
}

export async function unrollRedirects(
  start: URL,
  options: { maxHops?: number; timeoutMs?: number } = {},
): Promise<{ hops: SafeHop[]; finalUrl: URL; blocked?: string }> {
  const maxHops = options.maxHops ?? 5;
  const timeoutMs = options.timeoutMs ?? 5000;
  const hops: SafeHop[] = [];
  let current = start;

  for (let i = 0; i <= maxHops; i += 1) {
    try {
      assertPublicHttpUrl(current);
    } catch (error) {
      return {
        hops,
        finalUrl: current,
        blocked:
          error instanceof Error ? error.message : "Destination blocked",
      };
    }

    const hop = await fetchHop(current, timeoutMs);
    hops.push(hop);

    const redirect =
      hop.status >= 300 && hop.status < 400 && hop.location
        ? hop.location
        : null;
    if (!redirect) {
      return { hops, finalUrl: current };
    }
    if (i === maxHops) {
      return { hops, finalUrl: current };
    }

    let next: URL;
    try {
      next = new URL(redirect, current);
    } catch {
      return { hops, finalUrl: current };
    }
    if (next.protocol !== "http:" && next.protocol !== "https:") {
      return {
        hops,
        finalUrl: current,
        blocked: "Redirect used a non-http scheme",
      };
    }
    current = next;
  }

  return { hops, finalUrl: current };
}
