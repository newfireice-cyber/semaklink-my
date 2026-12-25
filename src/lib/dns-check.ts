import dns from "node:dns/promises";
import { isBlockedResolvedIp } from "./ssrf";
import type { DnsInfo } from "./types";

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<T>((_, reject) => {
        timer = setTimeout(() => reject(new Error("DNS timeout")), ms);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export async function checkDns(hostname: string, timeoutMs = 3000): Promise<DnsInfo> {
  const empty: DnsInfo = { resolves: false, a: [], aaaa: [], ns: [] };
  try {
    const [a, aaaa, ns] = await Promise.all([
      withTimeout(dns.resolve4(hostname), timeoutMs).catch(() => [] as string[]),
      withTimeout(dns.resolve6(hostname), timeoutMs).catch(() => [] as string[]),
      withTimeout(dns.resolveNs(hostname), timeoutMs).catch(() => [] as string[]),
    ]);

    const publicA = a.filter((ip) => !isBlockedResolvedIp(ip));
    const publicAaaa = aaaa.filter((ip) => !isBlockedResolvedIp(ip));
    return {
      resolves: publicA.length > 0 || publicAaaa.length > 0,
      a: publicA,
      aaaa: publicAaaa,
      ns,
    };
  } catch {
    return empty;
  }
}
