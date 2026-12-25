const TRAILING_PUNCTUATION = /[),.;:!?，。！？、》」』】>]+$/u;

const URL_WITH_SCHEME =
  /\bhttps?:\/\/[^\s<>"'`]+/gi;

const URL_WITHOUT_SCHEME =
  /\b(?:www\.)?(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}(?::\d{2,5})?(?:\/[^\s<>"'`]*)?/gi;

function cleanCandidate(raw: string): string {
  return raw.replace(TRAILING_PUNCTUATION, "").trim();
}

function looksLikeUrl(candidate: string): boolean {
  try {
    const withScheme = /^https?:\/\//i.test(candidate)
      ? candidate
      : `https://${candidate}`;
    const parsed = new URL(withScheme);
    return Boolean(parsed.hostname && parsed.hostname.includes("."));
  } catch {
    return false;
  }
}

export function extractFirstUrl(input: string): {
  url: string | null;
  extractedFromMessage: boolean;
} {
  const text = input.trim();
  if (!text) {
    return { url: null, extractedFromMessage: false };
  }

  const whole = cleanCandidate(text);
  if (!/\s/.test(whole) && looksLikeUrl(whole)) {
    const url = /^https?:\/\//i.test(whole) ? whole : `https://${whole}`;
    return { url, extractedFromMessage: false };
  }

  const schemeMatches = text.match(URL_WITH_SCHEME) ?? [];
  for (const match of schemeMatches) {
    const candidate = cleanCandidate(match);
    if (looksLikeUrl(candidate)) {
      return { url: candidate, extractedFromMessage: true };
    }
  }

  const bareMatches = text.match(URL_WITHOUT_SCHEME) ?? [];
  for (const match of bareMatches) {
    const candidate = cleanCandidate(match);
    if (looksLikeUrl(candidate)) {
      const url = /^https?:\/\//i.test(candidate)
        ? candidate
        : `https://${candidate}`;
      return { url, extractedFromMessage: true };
    }
  }

  return { url: null, extractedFromMessage: false };
}

export function normalizeUserUrl(raw: string): URL {
  const trimmed = raw.trim();
  const withScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;
  return new URL(withScheme);
}
