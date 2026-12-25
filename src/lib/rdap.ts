import { getDomain } from "tldts";
import type { RdapInfo } from "./types";

type RdapEvent = { eventAction?: string; eventDate?: string };
type RdapEntity = {
  roles?: string[];
  vcardArray?: unknown;
  handle?: string;
};
type RdapResponse = {
  events?: RdapEvent[];
  entities?: RdapEntity[];
};

function registrarName(entities: RdapEntity[] | undefined): string | undefined {
  if (!entities) return undefined;
  const registrar = entities.find((entity) => entity.roles?.includes("registrar"));
  if (!registrar) return undefined;
  const vcard = registrar.vcardArray;
  if (Array.isArray(vcard) && Array.isArray(vcard[1])) {
    for (const row of vcard[1]) {
      if (Array.isArray(row) && row[0] === "fn" && typeof row[3] === "string") {
        return row[3];
      }
    }
  }
  return registrar.handle;
}

export async function lookupRdap(
  hostname: string,
  timeoutMs = 5000,
): Promise<RdapInfo> {
  const domain = getDomain(hostname);
  if (!domain) {
    return { available: false, error: "no_registrable_domain" };
  }

  const endpoints = domain.endsWith(".my")
    ? [
        `https://rdap.mynic.my/rdap/domain/${encodeURIComponent(domain)}`,
        `https://rdap.org/domain/${encodeURIComponent(domain)}`,
      ]
    : [`https://rdap.org/domain/${encodeURIComponent(domain)}`];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    let data: RdapResponse | null = null;
    let lastError = "rdap_failed";
    for (const endpoint of endpoints) {
      try {
        const response = await fetch(endpoint, {
          method: "GET",
          redirect: "follow",
          signal: controller.signal,
          headers: {
            accept: "application/rdap+json, application/json",
            "user-agent": "SemakLinkMY/1.0",
          },
        });
        if (!response.ok) {
          lastError = `rdap_http_${response.status}`;
          continue;
        }
        data = (await response.json()) as RdapResponse;
        break;
      } catch (error) {
        lastError = error instanceof Error ? error.message : "rdap_failed";
      }
    }
    if (!data) {
      return { available: false, error: lastError };
    }
    const created = data.events?.find((event) =>
      ["registration", "registered"].includes((event.eventAction ?? "").toLowerCase()),
    )?.eventDate;
    if (!created) {
      return { available: false, error: "no_registration_date" };
    }
    const createdAt = new Date(created);
    if (Number.isNaN(createdAt.getTime())) {
      return { available: false, error: "invalid_registration_date" };
    }
    const ageDays = Math.max(
      0,
      Math.floor((Date.now() - createdAt.getTime()) / 86_400_000),
    );
    return {
      available: true,
      createdAt: createdAt.toISOString(),
      ageDays,
      registrar: registrarName(data.entities),
    };
  } catch (error) {
    return {
      available: false,
      error: error instanceof Error ? error.message : "rdap_failed",
    };
  } finally {
    clearTimeout(timer);
  }
}
