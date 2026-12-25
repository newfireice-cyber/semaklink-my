export type Verdict = "high" | "caution" | "official" | "low";

export type SignalSeverity = "high" | "caution" | "ok" | "info";

export type SignalId =
  | "official_domain"
  | "lookalike_brand"
  | "raw_ip"
  | "credential_trick"
  | "punycode"
  | "excessive_subdomains"
  | "suspicious_tld"
  | "apk_download"
  | "url_shortener"
  | "redirect_chain"
  | "final_destination"
  | "https_ok"
  | "https_missing"
  | "tls_invalid"
  | "tls_info"
  | "tls_unavailable"
  | "domain_age_new_30"
  | "domain_age_new_90"
  | "domain_age_ok"
  | "rdap_unavailable"
  | "dns_ok"
  | "dns_fail"
  | "ssrf_blocked"
  | "fetch_failed"
  | "shortener_unresolved"
  | "http_only_official";

export type Signal = {
  id: SignalId;
  severity: SignalSeverity;
  params?: Record<string, string | number>;
};

export type RedirectHop = {
  url: string;
  status: number;
};

export type DnsInfo = {
  resolves: boolean;
  a: string[];
  aaaa: string[];
  ns: string[];
};

export type TlsInfo = {
  ok: boolean;
  issuer?: string;
  validFrom?: string;
  validTo?: string;
  ageDays?: number;
  authorized?: boolean;
  error?: string;
};

export type RdapInfo = {
  available: boolean;
  createdAt?: string;
  ageDays?: number;
  registrar?: string;
  error?: string;
};

export type CheckResult = {
  inputUrl: string;
  extractedFromMessage: boolean;
  finalUrl: string | null;
  hostname: string | null;
  registrableDomain: string | null;
  verdict: Verdict;
  signals: Signal[];
  redirects: RedirectHop[];
  dns: DnsInfo | null;
  tls: TlsInfo | null;
  rdap: RdapInfo | null;
  officialBrand: string | null;
  impersonatedBrand: string | null;
  checkedAt: string;
};

export type CheckErrorCode =
  | "empty"
  | "no_url"
  | "invalid_url"
  | "unsupported_scheme"
  | "too_long"
  | "rate_limited"
  | "blocked";
