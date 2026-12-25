"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  COPY,
  LANGS,
  translateSignal,
  whatsappWarning,
  type Lang,
} from "@/lib/i18n";
import type { CheckErrorCode, CheckResult, Verdict } from "@/lib/types";

const HISTORY_KEY = "semaklink-history-v1";
const LANG_KEY = "semaklink-lang-v1";

type HistoryItem = {
  url: string;
  verdict: Verdict;
  checkedAt: string;
};

function verdictClass(verdict: Verdict): string {
  if (verdict === "high") return "bg-[#9b1c1c] text-white";
  if (verdict === "caution") return "bg-[#b45309] text-white";
  if (verdict === "official") return "bg-[#0f6b4c] text-white";
  return "bg-[#1d4e89] text-white";
}

function signalDot(severity: CheckResult["signals"][number]["severity"]): string {
  if (severity === "high") return "bg-[#9b1c1c]";
  if (severity === "caution") return "bg-[#b45309]";
  if (severity === "ok") return "bg-[#0f6b4c]";
  return "bg-[#5b6b73]";
}

const listeners = new Set<() => void>();
const EMPTY_HISTORY: HistoryItem[] = [];
let cachedHistoryRaw: string | null = null;
let cachedHistory: HistoryItem[] = EMPTY_HISTORY;

function emitStore() {
  listeners.forEach((listener) => listener());
}

function subscribeStore(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function readLang(): Lang {
  try {
    const stored = window.localStorage.getItem(LANG_KEY);
    if (stored === "ms" || stored === "en" || stored === "zh") return stored;
  } catch {
    return "ms";
  }
  return "ms";
}

function readHistory(): HistoryItem[] {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (raw === cachedHistoryRaw) return cachedHistory;
    cachedHistoryRaw = raw;
    cachedHistory = raw ? (JSON.parse(raw) as HistoryItem[]) : EMPTY_HISTORY;
    return cachedHistory;
  } catch {
    return cachedHistory;
  }
}

export default function CheckerApp() {
  const lang = useSyncExternalStore(subscribeStore, readLang, () => "ms" as Lang);
  const history = useSyncExternalStore(subscribeStore, readHistory, () => EMPTY_HISTORY);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [copied, setCopied] = useState(false);

  const t = COPY[lang];

  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-Hans" : lang;
  }, [lang]);

  function setLang(next: Lang) {
    window.localStorage.setItem(LANG_KEY, next);
    emitStore();
  }

  const warningText = useMemo(() => {
    if (!result) return "";
    return whatsappWarning(lang, result.verdict, result.inputUrl, result.finalUrl);
  }, [lang, result]);

  async function runCheck(value = input) {
    setLoading(true);
    setError(null);
    setCopied(false);
    try {
      const response = await fetch("/api/check", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ input: value }),
      });
      const data = (await response.json()) as CheckResult & {
        error?: CheckErrorCode | "fetch_failed";
      };
      if (!response.ok || data.error) {
        const code = data.error ?? "unknown";
        setResult(null);
        setError(t.errors[code] ?? t.errors.unknown);
        return;
      }
      setResult(data);
      const nextHistory = [
        { url: data.inputUrl, verdict: data.verdict, checkedAt: data.checkedAt },
        ...history.filter((item) => item.url !== data.inputUrl),
      ].slice(0, 8);
      const serialized = JSON.stringify(nextHistory);
      window.localStorage.setItem(HISTORY_KEY, serialized);
      cachedHistoryRaw = serialized;
      cachedHistory = nextHistory;
      emitStore();
    } catch {
      setResult(null);
      setError(t.errors.fetch_failed);
    } finally {
      setLoading(false);
    }
  }

  async function copyWarning() {
    if (!warningText) return;
    await navigator.clipboard.writeText(warningText);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-5 px-4 pb-10 pt-4 sm:pt-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#0f6b4c]">
            Malaysia
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-[#10231c]">
            {t.appName}
          </h1>
          <p className="mt-1 text-sm leading-6 text-[#3d5248]">{t.tagline}</p>
        </div>
        <div
          className="flex shrink-0 rounded-full border border-[#c9d7cf] bg-white p-1"
          role="group"
          aria-label="Language"
        >
          {LANGS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLang(item.id)}
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                lang === item.id
                  ? "bg-[#0f6b4c] text-white"
                  : "text-[#3d5248] hover:bg-[#eef5f0]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </header>

      <section className="rounded-3xl border border-[#d5e3db] bg-white p-4 shadow-[0_10px_30px_rgba(16,35,28,0.06)]">
        <label htmlFor="link-input" className="text-sm font-medium text-[#10231c]">
          {t.pasteLabel}
        </label>
        <textarea
          id="link-input"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={t.pastePlaceholder}
          rows={5}
          className="mt-2 w-full resize-y rounded-2xl border border-[#c9d7cf] bg-[#f7fbf8] px-3 py-3 text-base leading-6 text-[#10231c] outline-none ring-[#0f6b4c] focus:ring-2"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setInput("https://www.maybank2u.com.my");
            }}
            className="rounded-full border border-[#c9d7cf] px-3 py-1.5 text-xs font-medium text-[#3d5248]"
          >
            {t.exampleOfficial}
          </button>
          <button
            type="button"
            onClick={() => {
              setInput("https://maybank2u-verify-secure.xyz/login.apk");
            }}
            className="rounded-full border border-[#c9d7cf] px-3 py-1.5 text-xs font-medium text-[#3d5248]"
          >
            {t.exampleLookalike}
          </button>
        </div>
        <button
          type="button"
          onClick={() => runCheck()}
          disabled={loading}
          className="mt-4 flex h-12 w-full items-center justify-center rounded-2xl bg-[#0f6b4c] text-base font-semibold text-white disabled:opacity-70"
        >
          {loading ? t.checking : t.check}
        </button>
        {error ? (
          <p className="mt-3 rounded-2xl bg-[#fdecec] px-3 py-2 text-sm text-[#9b1c1c]">
            {error}
          </p>
        ) : null}
      </section>

      {result ? (
        <section className="overflow-hidden rounded-3xl border border-[#d5e3db] bg-white shadow-[0_10px_30px_rgba(16,35,28,0.06)]">
          <div className={`px-4 py-4 ${verdictClass(result.verdict)}`}>
            <p className="text-xs uppercase tracking-[0.16em] opacity-80">SemakLink MY</p>
            <h2 className="mt-1 text-2xl font-semibold">{t.verdict[result.verdict]}</h2>
            <p className="mt-1 text-sm leading-6 opacity-95">{t.verdictHint[result.verdict]}</p>
          </div>
          <div className="space-y-4 p-4">
            {result.extractedFromMessage ? (
              <p className="rounded-2xl bg-[#eef5f0] px-3 py-2 text-sm text-[#0f6b4c]">
                {t.extracted}
              </p>
            ) : null}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#5b6b73]">
                {t.destination}
              </p>
              <p className="mt-1 break-all font-mono text-sm text-[#10231c]">
                {result.finalUrl ?? result.inputUrl}
              </p>
            </div>
            {result.redirects.length > 1 ? (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#5b6b73]">
                  {t.redirects}
                </p>
                <ol className="mt-1 space-y-1 text-sm text-[#3d5248]">
                  {result.redirects.map((hop) => (
                    <li key={`${hop.url}-${hop.status}`} className="break-all">
                      {hop.status} · {hop.url}
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-[#5b6b73]">
                {t.signalsTitle}
              </p>
              <ul className="mt-2 space-y-2">
                {result.signals.map((signal, index) => (
                  <li key={`${signal.id}-${index}`} className="flex gap-2 text-sm leading-6 text-[#10231c]">
                    <span className={`mt-2 h-2 w-2 shrink-0 rounded-full ${signalDot(signal.severity)}`} />
                    <span>{translateSignal(lang, signal)}</span>
                  </li>
                ))}
              </ul>
            </div>
            <p className="text-xs leading-5 text-[#5b6b73]">{t.disclaimer}</p>
            <button
              type="button"
              onClick={copyWarning}
              className="flex h-11 w-full items-center justify-center rounded-2xl border border-[#0f6b4c] text-sm font-semibold text-[#0f6b4c]"
            >
              {copied ? t.copied : t.copyWarning}
            </button>
          </div>
        </section>
      ) : null}

      <section className="rounded-3xl border border-[#d5e3db] bg-white p-4">
        <h2 className="text-base font-semibold text-[#10231c]">{t.safetyTitle}</h2>
        <p className="mt-1 text-sm leading-6 text-[#3d5248]">{t.safetyIntro}</p>
        <ul className="mt-3 space-y-2 text-sm leading-6 text-[#10231c]">
          <li>{t.nsrc}</li>
          <li>{t.nsrcNote}</li>
          <li>{t.bankHotline}</li>
          <li>
            {t.semakmule}{" "}
            <a
              className="font-medium text-[#0f6b4c] underline"
              href="https://semakmule.rmp.gov.my"
              target="_blank"
              rel="noopener noreferrer"
            >
              semakmule.rmp.gov.my
            </a>
          </li>
        </ul>
      </section>

      <section className="rounded-3xl border border-[#d5e3db] bg-white p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-[#10231c]">{t.history}</h2>
          {history.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                window.localStorage.removeItem(HISTORY_KEY);
                cachedHistoryRaw = null;
                cachedHistory = EMPTY_HISTORY;
                emitStore();
              }}
              className="text-xs font-medium text-[#5b6b73]"
            >
              {t.clearHistory}
            </button>
          ) : null}
        </div>
        {history.length === 0 ? (
          <p className="mt-2 text-sm text-[#5b6b73]">{t.historyEmpty}</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {history.map((item) => (
              <li key={`${item.url}-${item.checkedAt}`}>
                <button
                  type="button"
                  onClick={() => {
                    setInput(item.url);
                    void runCheck(item.url);
                  }}
                  className="flex w-full items-center justify-between gap-3 rounded-2xl bg-[#f7fbf8] px-3 py-2 text-left"
                >
                  <span className="truncate text-sm text-[#10231c]">{item.url}</span>
                  <span className="shrink-0 text-xs font-semibold text-[#3d5248]">
                    {t.verdict[item.verdict]}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="px-1 text-center text-xs leading-5 text-[#5b6b73]">{t.footer}</p>
    </div>
  );
}
