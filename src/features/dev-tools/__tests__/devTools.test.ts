import { DEV_TOOLS } from "../toolsEngine";

function runTool(id: string, input: string, secondary?: string): string {
  const tool = DEV_TOOLS.find((t) => t.id === id);
  if (!tool) throw new Error(`Missing tool: ${id}`);
  return tool.run(input, secondary);
}

describe("Developer Toolbox (20 tools)", () => {
  test("contains exactly 20 offline utilities", () => {
    expect(DEV_TOOLS).toHaveLength(20);
  });

  test("formats JSON, Base64, URL, and SHA-256 accurately", () => {
    expect(runTool("json-format", '{"a":1}')).toBe('{\n  "a": 1\n}');
    expect(runTool("base64-encode", "NetPilot")).toBe("TmV0UGlsb3Q=");
    expect(runTool("base64-decode", "TmV0UGlsb3Q=")).toBe("NetPilot");
    expect(runTool("url-encode", "a b")).toBe("a%20b");
    expect(runTool("url-decode", "a%20b")).toBe("a b");
    expect(runTool("sha256", "abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });

  test("JWT decoder labels output as unverified local decode only", () => {
    const jwtTool = DEV_TOOLS.find((t) => t.id === "jwt-decode")!;
    expect(jwtTool.note).toMatch(/NOT signature verification/i);
    const out = jwtTool.run("eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.sig");
    expect(out).toContain("UNVERIFIED");
    expect(out).toContain('"sub": "123"');
  });

  test("CIDR, subnet mask, UUID, regex, color, and diff work offline", () => {
    expect(runTool("cidr", "192.168.1.42/24")).toContain("192.168.1.0/24");
    expect(runTool("subnet-mask", "/24")).toBe("/24 = 255.255.255.0");
    expect(runTool("uuid-v4", "1")).toMatch(/^[0-9a-f-]{36}$/);
    expect(runTool("regex", "\\d+", "a1 b22")).toContain("2 match(es)");
    expect(runTool("color", "#4DA3FF")).toContain("rgb(77, 163, 255)");
    expect(runTool("text-diff", "a\nb", "b\nc")).toContain("+ c");
  });
});
