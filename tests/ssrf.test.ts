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

  it("blocks the full IPv6 link-local range fe80::/10", () => {
    for (const ip of [
      "fe80::1",
      "fe81::1",
      "fe90::1",
      "fea0::1",
      "febf::1",
      "febf:ffff:ffff:ffff:ffff:ffff:ffff:ffff",
      "FE90::1",
      "FEBF::ABCD",
      "fe90::1%eth0",
      "FEA0::1%25eth0",
      "[febf::1]",
      "fe80:0:0:0:0:0:0:1",
      "fe9f:1234::abcd",
    ]) {
      assert.equal(isPrivateOrReservedIp(ip), true, ip);
    }
  });

  it("allows public IPv6 addresses outside the link-local range", () => {
    for (const ip of [
      "2606:4700:4700::1111",
      "2001:4860:4860::8888",
      "fe7f::1",
      "fec0::1",
      "2001:db8::1",
      "::ffff:8.8.8.8",
    ]) {
      assert.equal(isPrivateOrReservedIp(ip), false, ip);
    }
  });

  it("blocks IPv6 loopback, unspecified, unique-local, and multicast", () => {
    for (const ip of ["::1", "::", "0:0:0:0:0:0:0:1", "fc00::1", "fd12:3456::1", "ff02::1"]) {
      assert.equal(isPrivateOrReservedIp(ip), true, ip);
    }
  });

  it("judges IPv4-mapped IPv6 addresses by the embedded IPv4 address", () => {
    for (const ip of [
      "::ffff:127.0.0.1",
      "::ffff:7f00:1",
      "0:0:0:0:0:ffff:7f00:1",
      "0:0:0:0:0:ffff:127.0.0.1",
      "::ffff:169.254.169.254",
      "::FFFF:10.0.0.1",
    ]) {
      assert.equal(isPrivateOrReservedIp(ip), true, ip);
    }
  });

  it("blocks NAT64 local-use prefix 64:ff9b:1::/48 and private well-known NAT64", () => {
    for (const ip of [
      "64:ff9b:1::1",
      "64:ff9b:1::127.0.0.1",
      "64:ff9b:1::8.8.8.8",
      "64:ff9b:1:abcd::1",
      "64:ff9b:1:ffff:ffff:ffff:ffff:ffff",
      "64:ff9b::127.0.0.1",
      "64:ff9b::169.254.169.254",
    ]) {
      assert.equal(isPrivateOrReservedIp(ip), true, ip);
    }
    assert.equal(isPrivateOrReservedIp("64:ff9b::8.8.8.8"), false);
    assert.throws(() => assertPublicHttpUrl(new URL("http://[64:ff9b:1::1]/")), SsrfError);
  });

  it("rejects link-local IPv6 literal URLs before fetch", () => {
    assert.throws(() => assertPublicHttpUrl(new URL("http://[fe90::1]/")), SsrfError);
    assert.throws(() => assertPublicHttpUrl(new URL("http://[febf::1]/")), SsrfError);
    assert.throws(() => assertPublicHttpUrl(new URL("https://[FEA0::1]/")), SsrfError);
    assert.doesNotThrow(() => assertPublicHttpUrl(new URL("https://[2606:4700:4700::1111]/")));
  });
});
