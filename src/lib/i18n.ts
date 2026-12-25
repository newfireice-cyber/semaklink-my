import type { CheckErrorCode, Signal, Verdict } from "./types";

export type Lang = "ms" | "en" | "zh";

export const LANGS: { id: Lang; label: string }[] = [
  { id: "ms", label: "BM" },
  { id: "en", label: "EN" },
  { id: "zh", label: "中文" },
];

type Dict = {
  appName: string;
  tagline: string;
  pasteLabel: string;
  pastePlaceholder: string;
  check: string;
  checking: string;
  extracted: string;
  disclaimer: string;
  signalsTitle: string;
  destination: string;
  redirects: string;
  dns: string;
  tls: string;
  rdap: string;
  history: string;
  historyEmpty: string;
  clearHistory: string;
  copyWarning: string;
  copied: string;
  safetyTitle: string;
  safetyIntro: string;
  nsrc: string;
  nsrcNote: string;
  bankHotline: string;
  semakmule: string;
  footer: string;
  officialSite: string;
  exampleOfficial: string;
  exampleLookalike: string;
  verdict: Record<Verdict, string>;
  verdictHint: Record<Verdict, string>;
  errors: Record<CheckErrorCode | "fetch_failed" | "unknown", string>;
};

export const COPY: Record<Lang, Dict> = {
  ms: {
    appName: "SemakLink MY",
    tagline: "Semak pautan mencurigakan sebelum anda klik.",
    pasteLabel: "Tampal pautan atau mesej WhatsApp / SMS",
    pastePlaceholder:
      "Contoh: Sila sahkan akaun anda di https://... atau tampal keseluruhan mesej.",
    check: "Semak pautan",
    checking: "Sedang menyemak…",
    extracted: "Pautan pertama dalam mesej telah diekstrak secara automatik.",
    disclaimer:
      "Tiada semakan automatik dapat mengesan 100% penipuan. Jika ragu-ragu, jangan klik dan hubungi saluran rasmi.",
    signalsTitle: "Apa yang kami jumpa",
    destination: "Destinasi akhir",
    redirects: "Rantaian ubah hala",
    dns: "DNS",
    tls: "Sijil HTTPS",
    rdap: "Umur domain",
    history: "Semakan terkini di peranti ini",
    historyEmpty: "Belum ada semakan. Sejarah disimpan hanya dalam pelayar anda.",
    clearHistory: "Padam sejarah",
    copyWarning: "Salin amaran untuk WhatsApp",
    copied: "Amaran disalin",
    safetyTitle: "Jika anda sudah terpedaya atau wang telah keluar",
    safetyIntro:
      "Bertindak segera. Jangan tunggu esok, dan jangan ikut arahan pemanggil yang mendakwa mereka dari pihak berkuasa.",
    nsrc: "Hubungi Pusat Respons Penipuan Nasional (NSRC) di 997.",
    nsrcNote:
      "NSRC tidak pernah membuat panggilan keluar kepada orang ramai. Sesiapa yang menelefon dan mengaku pegawai NSRC ialah penipu.",
    bankHotline:
      "Hubungi talian hotline 24/7 bank anda menggunakan nombor di belakang kad, bukan nombor dalam SMS.",
    semakmule:
      "Semak nombor akaun atau telefon di portal rasmi PDRM SemakMule: semakmule.rmp.gov.my",
    footer:
      "SemakLink MY ialah alat semakan bebas. Ia tidak berafiliasi dengan mana-mana bank, PDRM, atau kerajaan Malaysia.",
    officialSite: "Domain rasmi",
    exampleOfficial: "Cuba domain rasmi",
    exampleLookalike: "Cuba contoh tiruan",
    verdict: {
      high: "Risiko Tinggi",
      caution: "Berhati-hati",
      official: "Nampak Rasmi",
      low: "Risiko Rendah",
    },
    verdictHint: {
      high: "Jangan klik, jangan muat turun, dan jangan masukkan kata laluan atau OTP.",
      caution: "Ada tanda mencurigakan. Semak semula sebelum meneruskan.",
      official: "Nama domain sepadan dengan laman rasmi yang kami kenali. Tetap jangan kongsi OTP.",
      low: "Tiada tanda bahaya yang jelas ditemui, tetapi kekal berwaspada.",
    },
    errors: {
      empty: "Sila tampal pautan atau mesej dahulu.",
      no_url: "Tiada pautan dijumpai dalam teks itu.",
      invalid_url: "Teks itu tidak kelihatan seperti pautan yang sah.",
      unsupported_scheme: "Hanya pautan http dan https boleh disemak.",
      too_long: "Mesej itu terlalu panjang untuk disemak.",
      rate_limited: "Terlalu banyak semakan. Cuba lagi sebentar.",
      blocked: "Destinasi itu tidak dibenarkan untuk disemak.",
      fetch_failed: "Semakan tidak dapat diselesaikan. Cuba lagi.",
      unknown: "Ralat tidak dijangka. Cuba lagi.",
    },
  },
  en: {
    appName: "SemakLink MY",
    tagline: "Check a suspicious link before you tap it.",
    pasteLabel: "Paste a link or a WhatsApp / SMS message",
    pastePlaceholder:
      "Example: Please verify your account at https://... or paste the whole message.",
    check: "Check link",
    checking: "Checking…",
    extracted: "The first link in the message was extracted automatically.",
    disclaimer:
      "No automated check catches 100% of scams. If you are unsure, do not click and use official channels.",
    signalsTitle: "What we found",
    destination: "Final destination",
    redirects: "Redirect chain",
    dns: "DNS",
    tls: "HTTPS certificate",
    rdap: "Domain age",
    history: "Recent checks on this device",
    historyEmpty: "No checks yet. History stays only in your browser.",
    clearHistory: "Clear history",
    copyWarning: "Copy warning for WhatsApp",
    copied: "Warning copied",
    safetyTitle: "If you already clicked or money has left your account",
    safetyIntro:
      "Act immediately. Do not wait until tomorrow, and do not follow instructions from a caller claiming to be an authority.",
    nsrc: "Call the National Scam Response Centre (NSRC) on 997.",
    nsrcNote:
      "NSRC never makes outbound calls to the public. Anyone who calls claiming to be an NSRC officer is a scammer.",
    bankHotline:
      "Call your bank’s official 24/7 hotline using the number on the back of your card, not a number from an SMS.",
    semakmule:
      "Check account or phone numbers on PDRM’s official SemakMule portal: semakmule.rmp.gov.my",
    footer:
      "SemakLink MY is an independent checking tool. It is not affiliated with any bank, PDRM, or the Malaysian government.",
    officialSite: "Official domain",
    exampleOfficial: "Try an official domain",
    exampleLookalike: "Try a lookalike example",
    verdict: {
      high: "High Risk",
      caution: "Caution",
      official: "Looks Official",
      low: "Low Risk",
    },
    verdictHint: {
      high: "Do not click, do not download, and do not enter passwords or OTPs.",
      caution: "Suspicious signs were found. Double-check before you continue.",
      official: "The domain matches an official site we recognise. Still never share an OTP.",
      low: "No clear danger signs were found, but stay alert.",
    },
    errors: {
      empty: "Paste a link or message first.",
      no_url: "No link was found in that text.",
      invalid_url: "That does not look like a valid link.",
      unsupported_scheme: "Only http and https links can be checked.",
      too_long: "That message is too long to check.",
      rate_limited: "Too many checks. Please try again shortly.",
      blocked: "That destination is not allowed to be checked.",
      fetch_failed: "The check could not be completed. Please try again.",
      unknown: "Unexpected error. Please try again.",
    },
  },
  zh: {
    appName: "SemakLink MY",
    tagline: "在点击可疑链接之前，先检查一下。",
    pasteLabel: "粘贴链接，或整段 WhatsApp / 短信",
    pastePlaceholder: "例如：请在 https://... 验证账户，或直接粘贴整段消息。",
    check: "检查链接",
    checking: "正在检查…",
    extracted: "已自动提取消息中的第一个链接。",
    disclaimer: "任何自动检查都无法识别 100% 的骗局。如有怀疑，请勿点击，并改用官方渠道。",
    signalsTitle: "检查结果明细",
    destination: "最终网址",
    redirects: "跳转过程",
    dns: "DNS",
    tls: "HTTPS 证书",
    rdap: "域名年龄",
    history: "本机最近检查",
    historyEmpty: "还没有检查记录。历史只保存在你的浏览器里。",
    clearHistory: "清除记录",
    copyWarning: "复制 WhatsApp 警告",
    copied: "警告已复制",
    safetyTitle: "如果已经点开，或账户资金已转出",
    safetyIntro: "请立即处理。不要等到明天，也不要听从自称执法人员的来电指示。",
    nsrc: "拨打国家诈骗应对中心（NSRC）热线 997。",
    nsrcNote: "NSRC 绝不会主动致电公众。任何自称 NSRC 官员的来电都是骗子。",
    bankHotline: "请使用银行卡背面的官方 24 小时热线联系银行，不要拨打短信里的号码。",
    semakmule: "可在 PDRM 官方 SemakMule 网站核对账户或电话：semakmule.rmp.gov.my",
    footer: "SemakLink MY 是独立检查工具，与任何银行、PDRM 或马来西亚政府均无关联。",
    officialSite: "官方域名",
    exampleOfficial: "试试官方域名",
    exampleLookalike: "试试仿冒示例",
    verdict: {
      high: "高风险",
      caution: "需谨慎",
      official: "看起来是官方链接",
      low: "低风险",
    },
    verdictHint: {
      high: "不要点击、不要下载，也不要输入密码或 OTP。",
      caution: "发现可疑迹象。继续之前请再三核对。",
      official: "域名与我们识别的官方网站一致。仍然不要分享 OTP。",
      low: "没有发现明显危险迹象，但仍需保持警惕。",
    },
    errors: {
      empty: "请先粘贴链接或消息。",
      no_url: "这段文字里没有找到链接。",
      invalid_url: "这看起来不是有效链接。",
      unsupported_scheme: "只能检查 http 和 https 链接。",
      too_long: "这段消息太长，无法检查。",
      rate_limited: "检查次数过多，请稍后再试。",
      blocked: "该目标不允许检查。",
      fetch_failed: "检查未能完成，请再试一次。",
      unknown: "出现意外错误，请再试一次。",
    },
  },
};

function fill(template: string, params?: Record<string, string | number>): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    params[key] === undefined ? `{${key}}` : String(params[key]),
  );
}

const SIGNAL_TEXT: Record<Lang, Record<Signal["id"], string>> = {
  ms: {
    official_domain: "Domain {domain} sepadan dengan laman rasmi {brand}.",
    lookalike_brand:
      "Hos {host} meniru {brand}, tetapi bukan domain rasmi. Ini taktik penyamaran yang biasa.",
    raw_ip: "Pautan menggunakan alamat IP mentah ({host}), bukan nama domain biasa.",
    credential_trick:
      "Pautan mengandungi simbol @. Bahagian sebelum @ boleh mengelirukan, manakala destinasi sebenar ada selepasnya.",
    punycode:
      "Domain menggunakan punycode/IDN ({host}). Penipu kadangkala meniru huruf yang hampir sama.",
    excessive_subdomains:
      "Nama hos mempunyai {count} label. Subdomain yang berlebihan sering digunakan untuk menyamar.",
    suspicious_tld: "Domain menggunakan TLD berisiko tinggi {tld}.",
    apk_download:
      "Pautan kelihatan seperti muat turun fail {ext}. Jangan pasang APK atau fail boleh laku dari SMS/WhatsApp.",
    url_shortener:
      "Ini pemendek URL ({host}). Destinasi sebenar disembunyikan sehingga pautan dibuka.",
    redirect_chain: "Pautan melalui {hops} ubah hala sebelum sampai ke destinasi akhir.",
    final_destination: "Destinasi akhir yang dikesan: {url}",
    https_ok: "Destinasi akhir menggunakan HTTPS.",
    https_missing: "Destinasi akhir tidak menggunakan HTTPS.",
    tls_invalid: "Sijil HTTPS tidak sah atau tidak dapat disahkan.",
    tls_info: "Sijil HTTPS dikeluarkan oleh {issuer}, umur sijil kira-kira {ageDays} hari.",
    tls_unavailable: "Sijil HTTPS tidak dapat diperiksa dalam masa yang ditetapkan.",
    domain_age_new_30: "Domain didaftarkan baru-baru ini ({days} hari). Domain baharu berisiko tinggi.",
    domain_age_new_90: "Domain masih muda ({days} hari). Berhati-hati.",
    domain_age_ok: "Domain telah didaftarkan kira-kira {days} hari.",
    rdap_unavailable: "Umur domain tidak dapat disahkan melalui RDAP. Semakan lain tetap diteruskan.",
    dns_ok: "Domain dapat diselesaikan dalam DNS. Pelayan nama: {ns}.",
    dns_fail: "Domain {host} tidak dapat diselesaikan dalam DNS.",
    ssrf_blocked:
      "Destinasi {host} disekat kerana ia merujuk kepada rangkaian peribadi, loopback, atau metadata.",
    fetch_failed: "Pelayan tidak dapat membuka pautan ini dengan selamat.",
    shortener_unresolved: "Pemendek URL tidak dapat dibuka sepenuhnya, jadi destinasi sebenar belum pasti.",
    http_only_official: "Ini domain rasmi, tetapi sambungan bukan HTTPS.",
  },
  en: {
    official_domain: "Domain {domain} matches the official {brand} site.",
    lookalike_brand:
      "Host {host} imitates {brand} but is not an official domain. This is a common impersonation tactic.",
    raw_ip: "The link uses a raw IP address ({host}) instead of a normal domain name.",
    credential_trick:
      "The link contains an @ symbol. Text before @ can be misleading; the real destination is after it.",
    punycode:
      "The domain uses punycode/IDN ({host}). Scammers sometimes mimic lookalike characters.",
    excessive_subdomains:
      "The hostname has {count} labels. Extra subdomains are often used to impersonate a brand.",
    suspicious_tld: "The domain uses the high-abuse TLD {tld}.",
    apk_download:
      "The link looks like a {ext} download. Do not install APK or executable files from SMS or WhatsApp.",
    url_shortener:
      "This is a URL shortener ({host}). The real destination stays hidden until the link is opened.",
    redirect_chain: "The link passed through {hops} redirects before the final destination.",
    final_destination: "Detected final destination: {url}",
    https_ok: "The final destination uses HTTPS.",
    https_missing: "The final destination does not use HTTPS.",
    tls_invalid: "The HTTPS certificate is invalid or could not be verified.",
    tls_info: "HTTPS certificate issued by {issuer}; certificate age is about {ageDays} days.",
    tls_unavailable: "The HTTPS certificate could not be checked in time.",
    domain_age_new_30: "The domain was registered recently ({days} days). Newly registered domains are high risk.",
    domain_age_new_90: "The domain is still young ({days} days). Treat it with caution.",
    domain_age_ok: "The domain was registered about {days} days ago.",
    rdap_unavailable: "Domain age could not be confirmed through RDAP. Other checks still ran.",
    dns_ok: "The domain resolves in DNS. Name servers: {ns}.",
    dns_fail: "Domain {host} did not resolve in DNS.",
    ssrf_blocked:
      "Destination {host} was blocked because it points to a private, loopback, or metadata network.",
    fetch_failed: "The server could not open this link safely.",
    shortener_unresolved: "The short link could not be fully unrolled, so the real destination is still unclear.",
    http_only_official: "This is an official domain, but the connection is not HTTPS.",
  },
  zh: {
    official_domain: "域名 {domain} 与 {brand} 官方网站一致。",
    lookalike_brand: "主机名 {host} 在模仿 {brand}，但并不是官方域名。这是常见的假冒手法。",
    raw_ip: "该链接使用原始 IP 地址（{host}），而不是正常域名。",
    credential_trick: "链接包含 @ 符号。@ 前面的文字可能用来迷惑人，真正目标在 @ 之后。",
    punycode: "该域名使用 punycode/IDN（{host}）。骗子有时会用相似字符进行伪装。",
    excessive_subdomains: "主机名包含 {count} 段标签。过多子域名常被用来假冒品牌。",
    suspicious_tld: "该域名使用高风险后缀 {tld}。",
    apk_download: "该链接看起来像 {ext} 下载。不要从短信或 WhatsApp 安装 APK 或可执行文件。",
    url_shortener: "这是短链接（{host}）。真正目标在打开之前是隐藏的。",
    redirect_chain: "该链接经过 {hops} 次跳转后才到达最终网址。",
    final_destination: "检测到的最终网址：{url}",
    https_ok: "最终网址使用 HTTPS。",
    https_missing: "最终网址没有使用 HTTPS。",
    tls_invalid: "HTTPS 证书无效或无法验证。",
    tls_info: "HTTPS 证书由 {issuer} 签发，证书大约已使用 {ageDays} 天。",
    tls_unavailable: "未能在限定时间内检查 HTTPS 证书。",
    domain_age_new_30: "该域名最近才注册（{days} 天）。新注册域名风险较高。",
    domain_age_new_90: "该域名仍然较新（{days} 天），请谨慎。",
    domain_age_ok: "该域名大约已注册 {days} 天。",
    rdap_unavailable: "无法通过 RDAP 确认域名年龄。其他检查仍已完成。",
    dns_ok: "域名可以在 DNS 中解析。域名服务器：{ns}。",
    dns_fail: "域名 {host} 无法在 DNS 中解析。",
    ssrf_blocked: "目标 {host} 已被拦截，因为它指向专用、回环或元数据网络。",
    fetch_failed: "服务器无法安全打开此链接。",
    shortener_unresolved: "短链接未能完全展开，真正目标仍不明确。",
    http_only_official: "这是官方域名，但连接不是 HTTPS。",
  },
};

export function translateSignal(lang: Lang, signal: Signal): string {
  return fill(SIGNAL_TEXT[lang][signal.id], signal.params);
}

export function whatsappWarning(
  lang: Lang,
  verdict: Verdict,
  url: string,
  finalUrl: string | null,
): string {
  const label = COPY[lang].verdict[verdict];
  if (lang === "ms") {
    return [
      "Amaran SemakLink MY",
      `Keputusan: ${label}`,
      `Pautan: ${url}`,
      finalUrl && finalUrl !== url ? `Destinasi akhir: ${finalUrl}` : "",
      COPY[lang].verdictHint[verdict],
      "Jangan klik pautan mencurigakan. Jika sudah tertipu, hubungi NSRC 997 atau hotline bank di belakang kad. NSRC tidak pernah menelefon orang ramai.",
    ]
      .filter(Boolean)
      .join("\n");
  }
  if (lang === "zh") {
    return [
      "SemakLink MY 警告",
      `结果：${label}`,
      `链接：${url}`,
      finalUrl && finalUrl !== url ? `最终网址：${finalUrl}` : "",
      COPY[lang].verdictHint[verdict],
      "不要点击可疑链接。如果已经受骗，请拨打 NSRC 997 或银行卡背面的银行热线。NSRC 绝不会主动致电公众。",
    ]
      .filter(Boolean)
      .join("\n");
  }
  return [
    "SemakLink MY warning",
    `Result: ${label}`,
    `Link: ${url}`,
    finalUrl && finalUrl !== url ? `Final destination: ${finalUrl}` : "",
    COPY[lang].verdictHint[verdict],
    "Do not tap suspicious links. If you were already scammed, call NSRC 997 or your bank hotline on the back of your card. NSRC never calls the public.",
  ]
    .filter(Boolean)
    .join("\n");
}
