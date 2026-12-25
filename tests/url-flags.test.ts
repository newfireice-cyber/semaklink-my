import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { collectStaticUrlSignals } from "../src/lib/url-flags";

describe("URL red flags", () => {
  it("detects APK download links", () => {
    const signals = collectStaticUrlSignals(
      new URL("https://maybank2u-verify-secure.xyz/login.apk"),
    );
    assert.ok(signals.some((signal) => signal.id === "apk_download"));
  });

  it("detects executable download extensions", () => {
    for (const ext of [".exe", ".scr", ".msi"]) {
      const signals = collectStaticUrlSignals(new URL(`https://files.example.com/update${ext}`));
      assert.ok(
        signals.some((signal) => signal.id === "apk_download"),
        `expected ${ext} to be flagged`,
      );
    }
  });

  it("detects punycode / IDN hosts", () => {
    const signals = collectStaticUrlSignals(new URL("https://xn--maybank-9za.example/login"));
    assert.ok(signals.some((signal) => signal.id === "punycode"));
  });

  it("detects raw IP URLs", () => {
    const signals = collectStaticUrlSignals(new URL("http://203.0.113.10/login"));
    assert.ok(signals.some((signal) => signal.id === "raw_ip"));
  });

  it("detects credential-trick URLs with @", () => {
    const signals = collectStaticUrlSignals(
      new URL("https://maybank2u.com.my@evil.example/login"),
    );
    assert.ok(signals.some((signal) => signal.id === "credential_trick"));
  });

  it("detects suspicious TLDs and shorteners", () => {
    const tld = collectStaticUrlSignals(new URL("https://hadiah-percuma.xyz/claim"));
    assert.ok(tld.some((signal) => signal.id === "suspicious_tld"));

    const short = collectStaticUrlSignals(new URL("https://bit.ly/akaun-maybank"));
    assert.ok(short.some((signal) => signal.id === "url_shortener"));
  });
});
