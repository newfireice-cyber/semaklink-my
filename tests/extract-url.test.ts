import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { extractFirstUrl } from "../src/lib/extract-url";

describe("extractFirstUrl", () => {
  it("returns a bare https URL unchanged", () => {
    const result = extractFirstUrl("https://www.maybank2u.com.my/login");
    assert.equal(result.url, "https://www.maybank2u.com.my/login");
    assert.equal(result.extractedFromMessage, false);
  });

  it("adds https when the user pastes a domain only", () => {
    const result = extractFirstUrl("maybank2u.com.my");
    assert.equal(result.url, "https://maybank2u.com.my");
  });

  it("extracts the first URL from a WhatsApp-style message", () => {
    const message =
      "Maybank: Akaun anda akan digantung. Sila sahkan di https://maybank2u-verify-secure.xyz/login.apk sekarang.";
    const result = extractFirstUrl(message);
    assert.equal(result.url, "https://maybank2u-verify-secure.xyz/login.apk");
    assert.equal(result.extractedFromMessage, true);
  });

  it("extracts a URL from an SMS that uses www without a scheme", () => {
    const message = "PosLaju: Parcel tertahan. Semak www.poslaju-track.xyz/bayar";
    const result = extractFirstUrl(message);
    assert.equal(result.url, "https://www.poslaju-track.xyz/bayar");
    assert.equal(result.extractedFromMessage, true);
  });

  it("strips trailing punctuation from a pasted SMS link", () => {
    const result = extractFirstUrl("Klik https://bit.ly/akaun-maybank.");
    assert.equal(result.url, "https://bit.ly/akaun-maybank");
  });

  it("returns null when no URL is present", () => {
    const result = extractFirstUrl("Sila hubungi saya semula petang ini.");
    assert.equal(result.url, null);
  });
});
