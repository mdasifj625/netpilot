import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { isRandomizedMac, resolveMacVendor } from "../macVendors.ts";

describe("macVendors", () => {
  it("resolves known manufacturers regardless of separator or case", () => {
    assert.equal(resolveMacVendor("74:83:c2:11:22:33"), "Ubiquiti");
    assert.equal(resolveMacVendor("B8-27-EB-AA-BB-CC"), "Raspberry Pi");
    assert.equal(resolveMacVendor("00:11:22:33:44:55"), null);
  });

  it("detects locally administered randomized MAC addresses", () => {
    assert.equal(isRandomizedMac("DA:A1:19:00:11:22"), true);
    assert.equal(isRandomizedMac("74:83:C2:11:22:33"), false);
  });
});
