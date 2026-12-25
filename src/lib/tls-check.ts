import tls from "node:tls";
import { ssrfSafeLookup } from "./safe-fetch";
import { hostnameLooksBlocked } from "./ssrf";
import type { TlsInfo } from "./types";

export async function checkTls(hostname: string, timeoutMs = 4000): Promise<TlsInfo> {
  if (hostnameLooksBlocked(hostname)) {
    return { ok: false, error: "blocked" };
  }

  return new Promise((resolve) => {
    const socket = tls.connect(
      {
        host: hostname,
        port: 443,
        servername: hostname,
        lookup: ssrfSafeLookup,
        timeout: timeoutMs,
        rejectUnauthorized: false,
      },
      () => {
        const cert = socket.getPeerCertificate();
        const authorized = socket.authorized;
        socket.end();

        if (!cert || Object.keys(cert).length === 0) {
          resolve({ ok: false, authorized, error: "no_certificate" });
          return;
        }

        const validFrom = cert.valid_from;
        const validTo = cert.valid_to;
        const issued = validFrom ? new Date(validFrom) : null;
        const ageDays =
          issued && !Number.isNaN(issued.getTime())
            ? Math.max(0, Math.floor((Date.now() - issued.getTime()) / 86_400_000))
            : undefined;
        const issuer =
          (typeof cert.issuer === "object" &&
            (cert.issuer.O || cert.issuer.CN || Object.values(cert.issuer)[0])) ||
          undefined;

        const expired = validTo ? new Date(validTo).getTime() < Date.now() : false;
        resolve({
          ok: Boolean(authorized) && !expired,
          authorized,
          issuer: issuer ? String(issuer) : undefined,
          validFrom,
          validTo,
          ageDays,
          error: authorized ? (expired ? "expired" : undefined) : socket.authorizationError?.message,
        });
      },
    );

    socket.on("timeout", () => {
      socket.destroy();
      resolve({ ok: false, error: "timeout" });
    });
    socket.on("error", (error) => {
      resolve({ ok: false, error: error.message });
    });
  });
}
