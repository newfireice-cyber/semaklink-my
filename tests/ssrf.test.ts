import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  SsrfError,
  assertPublicHttpUrl,
  hostnameLooksBlocked,
  isPrivateOrReservedIp,
} from "../src/lib/ssrf";

describe("SSRF protection", () => {
  it("blocks loopback, private, link-local, and metadata IPs", () => {
    for (const ip of [
      "127.0.0.1",
      "10.0.0.8",
      "192.168.1.20",
      "172.16.5.4",
      "169.254.169.254",
      "0.0.0.0",
      "::1",
      "fc00::1",
      "fe80::1",
    ]) {
      assert.equal(isPrivateOrReservedIp(ip), true, ip);
    }
  });

  it("allows public IPs", () => {
    assert.equal(isPrivateOrReservedIp("8.8.8.8"), false);
    assert.equal(isPrivateOrReservedIp("1.1.1.1"), false);
  });

  it("blocks literal benchmark IPs but allows them only as DNS answers", () => {
    assert.equal(hostnameLooksBlocked("198.18.0.10"), true);
    assert.equal(isPrivateOrReservedIp("198.18.0.10"), false);
  });

  it("blocks localhost and metadata hostnames", () => {
    assert.equal(hostnameLooksBlocked("localhost"), true);
    assert.equal(hostnameLooksBlocked("metadata.google.internal"), true);
    assert.equal(hostnameLooksBlocked("127.0.0.1"), true);
    assert.equal(hostnameLooksBlocked("169.254.169.254"), true);
  });

  it("blocks decimal and hex loopback encodings", () => {
    assert.equal(hostnameLooksBlocked("2130706433"), true);
    assert.equal(hostnameLooksBlocked("0x7f000001"), true);
  });

  it("rejects non-http schemes and private destinations before fetch", () => {
    assert.throws(() => assertPublicHttpUrl(new URL("file:///etc/passwd")), SsrfError);
    assert.throws(() => assertPublicHttpUrl(new URL("http://127.0.0.1/admin")), SsrfError);
    assert.throws(
      () => assertPublicHttpUrl(new URL("http://169.254.169.254/latest/meta-data")),
      SsrfError,
    );
    assert.doesNotThrow(() => assertPublicHttpUrl(new URL("https://www.maybank2u.com.my")));
  });
});
