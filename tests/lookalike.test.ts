import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { detectBrandMatch } from "../src/lib/lookalike";

describe("Malaysian brand lookalike detection", () => {
  it("flags official Maybank domains as official", () => {
    const match = detectBrandMatch("www.maybank2u.com.my");
    assert.equal(match.kind, "official");
    if (match.kind === "official") {
      assert.equal(match.brand.id, "maybank");
    }
  });

  it("flags official government domains as official", () => {
    assert.equal(detectBrandMatch("mytax.hasil.gov.my").kind, "official");
    assert.equal(detectBrandMatch("www.kwsp.gov.my").kind, "official");
    assert.equal(detectBrandMatch("semakmule.rmp.gov.my").kind, "official");
  });

  it("detects hyphenated Maybank impersonation", () => {
    const match = detectBrandMatch("maybank2u-verify-secure.xyz");
    assert.equal(match.kind, "lookalike");
    if (match.kind === "lookalike") {
      assert.equal(match.brand.id, "maybank");
    }
  });

  it("detects brand names hidden in subdomains", () => {
    const match = detectBrandMatch("cimbclicks.secure-login.xyz");
    assert.equal(match.kind, "lookalike");
    if (match.kind === "lookalike") {
      assert.equal(match.brand.id, "cimb");
    }
  });

  it("detects typosquatting of Public Bank", () => {
    const match = detectBrandMatch("pbebnk.com");
    assert.equal(match.kind, "lookalike");
    if (match.kind === "lookalike") {
      assert.equal(match.brand.id, "publicbank");
      assert.equal(match.reason, "typosquat");
    }
  });

  it("does not treat unrelated domains as lookalikes", () => {
    assert.equal(detectBrandMatch("wikipedia.org").kind, "none");
    assert.equal(detectBrandMatch("google.com").kind, "none");
  });
});
