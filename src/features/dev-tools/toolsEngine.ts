/**
 * Pure, offline, zero-network implementations for all 20 Developer Toolbox utilities.
 * Honest disclaimer: JWT decoding performs local Base64URL decode ONLY — NOT signature verification.
 */

export type DevToolCategory = "Data" | "Network" | "Encoding" | "Text & Time";

export interface DevToolSpec {
  id: string;
  title: string;
  category: DevToolCategory;
  placeholder: string;
  note?: string;
  secondaryPlaceholder?: string;
  run: (input: string, secondary?: string) => string;
}

const HTTP_STATUS_MAP: Record<string, string> = {
  "100": "Continue",
  "101": "Switching Protocols",
  "200": "OK — Request succeeded",
  "201": "Created — Resource created",
  "204": "No Content — Succeeded with empty body",
  "301": "Moved Permanently",
  "302": "Found (Temporary Redirect)",
  "304": "Not Modified — Use cached copy",
  "307": "Temporary Redirect (preserve method)",
  "308": "Permanent Redirect (preserve method)",
  "400": "Bad Request — Malformed syntax",
  "401": "Unauthorized — Authentication required",
  "403": "Forbidden — Authenticated but denied",
  "404": "Not Found — Resource does not exist",
  "408": "Request Timeout",
  "409": "Conflict — State mismatch",
  "413": "Payload Too Large",
  "422": "Unprocessable Entity — Validation failed",
  "429": "Too Many Requests — Rate limited",
  "500": "Internal Server Error",
  "502": "Bad Gateway — Upstream error",
  "503": "Service Unavailable — Overloaded or maintenance",
  "504": "Gateway Timeout — Upstream timed out",
};

function encodeBase64(str: string): string {
  const bytes = encodeURIComponent(str).replace(/%([0-9A-F]{2})/g, (_, h: string) =>
    String.fromCharCode(parseInt(h, 16))
  );
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes.charCodeAt(i);
    const b = i + 1 < bytes.length ? bytes.charCodeAt(i + 1) : NaN;
    const c = i + 2 < bytes.length ? bytes.charCodeAt(i + 2) : NaN;
    out += chars[a >> 2];
    out += chars[((a & 3) << 4) | (Number.isNaN(b) ? 0 : b >> 4)];
    out += Number.isNaN(b) ? "=" : chars[((b & 15) << 2) | (Number.isNaN(c) ? 0 : c >> 6)];
    out += Number.isNaN(c) ? "=" : chars[c & 63];
  }
  return out;
}

function decodeBase64(input: string): string {
  const clean = input
    .replace(/[\s\r\n]+/g, "")
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  const padded = clean.padEnd(clean.length + ((4 - (clean.length % 4)) % 4), "=");
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
  let bin = "";
  for (let i = 0; i < padded.length; i += 4) {
    const a = chars.indexOf(padded[i]);
    const b = chars.indexOf(padded[i + 1]);
    const c = padded[i + 2] === "=" ? -1 : chars.indexOf(padded[i + 2]);
    const d = padded[i + 3] === "=" ? -1 : chars.indexOf(padded[i + 3]);
    if (a < 0 || b < 0 || (padded[i + 2] !== "=" && c < 0) || (padded[i + 3] !== "=" && d < 0)) {
      throw new Error("Invalid Base64 character");
    }
    bin += String.fromCharCode((a << 2) | (b >> 4));
    if (c >= 0) bin += String.fromCharCode(((b & 15) << 4) | (c >> 2));
    if (d >= 0) bin += String.fromCharCode(((c & 3) << 6) | d);
  }
  try {
    return decodeURIComponent(
      Array.from(bin)
        .map((ch) => `%${ch.charCodeAt(0).toString(16).padStart(2, "0")}`)
        .join("")
    );
  } catch {
    return bin;
  }
}

function sha256Hex(message: string): string {
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98,
    0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
    0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8,
    0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819,
    0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7,
    0xc67178f2,
  ];
  const rotr = (n: number, x: number) => (x >>> n) | (x << (32 - n));
  const utf8 = unescape(encodeURIComponent(message));
  const bytes = Array.from(utf8, (c) => c.charCodeAt(0));
  const bitLen = bytes.length * 8;
  bytes.push(0x80);
  while (bytes.length % 64 !== 56) bytes.push(0);
  const hi = Math.floor(bitLen / 0x100000000);
  const lo = bitLen >>> 0;
  for (let i = 3; i >= 0; i--) bytes.push((hi >>> (i * 8)) & 255);
  for (let i = 3; i >= 0; i--) bytes.push((lo >>> (i * 8)) & 255);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  for (let i = 0; i < bytes.length; i += 64) {
    const w = new Array<number>(64).fill(0);
    for (let j = 0; j < 16; j++) {
      w[j] =
        (bytes[i + j * 4] << 24) | (bytes[i + j * 4 + 1] << 16) | (bytes[i + j * 4 + 2] << 8) | bytes[i + j * 4 + 3];
    }
    for (let j = 16; j < 64; j++) {
      const s0 = rotr(7, w[j - 15]) ^ rotr(18, w[j - 15]) ^ (w[j - 15] >>> 3);
      const s1 = rotr(17, w[j - 2]) ^ rotr(19, w[j - 2]) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) | 0;
    }
    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;
    for (let j = 0; j < 64; j++) {
      const S1 = rotr(6, e) ^ rotr(11, e) ^ rotr(25, e);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + K[j] + w[j]) | 0;
      const S0 = rotr(2, a) ^ rotr(13, a) ^ rotr(22, a);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;
      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }
    h0 = (h0 + a) | 0;
    h1 = (h1 + b) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
    h5 = (h5 + f) | 0;
    h6 = (h6 + g) | 0;
    h7 = (h7 + h) | 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7].map((v) => (v >>> 0).toString(16).padStart(8, "0")).join("");
}

function ipToUint32(ip: string): number | null {
  const parts = ip.trim().split(".");
  if (parts.length !== 4) return null;
  let acc = 0;
  for (const part of parts) {
    if (!/^\d+$/.test(part)) return null;
    const n = Number(part);
    if (n < 0 || n > 255) return null;
    acc = ((acc << 8) | n) >>> 0;
  }
  return acc;
}

function uint32ToIp(n: number): string {
  return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join(".");
}

function generateUuidV4(): string {
  const bytes = new Array<number>(16).fill(0).map(() => Math.floor(Math.random() * 256));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export const DEV_TOOLS: DevToolSpec[] = [
  {
    id: "json-format",
    title: "JSON formatter & validator",
    category: "Data",
    placeholder: '{"ok":true,"count":3}',
    run: (input) => {
      const parsed = JSON.parse(input) as unknown;
      return JSON.stringify(parsed, null, 2);
    },
  },
  {
    id: "base64-encode",
    title: "Base64 encode",
    category: "Encoding",
    placeholder: "Hello NetPilot",
    run: (input) => encodeBase64(input),
  },
  {
    id: "base64-decode",
    title: "Base64 decode",
    category: "Encoding",
    placeholder: "SGVsbG8gTmV0UGlsb3Q=",
    run: (input) => decodeBase64(input),
  },
  {
    id: "url-encode",
    title: "URL encode",
    category: "Encoding",
    placeholder: "https://example.com/q?name=hello world",
    run: (input) => encodeURIComponent(input),
  },
  {
    id: "url-decode",
    title: "URL decode",
    category: "Encoding",
    placeholder: "hello%20world%21",
    run: (input) => decodeURIComponent(input),
  },
  {
    id: "jwt-decode",
    title: "JWT decoder",
    category: "Encoding",
    placeholder: "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjMifQ.sig",
    note: "Local decode only — NOT signature verification. Never trust claims without server-side cryptographic verification.",
    run: (input) => {
      const parts = input.trim().split(".");
      if (parts.length < 2) throw new Error("Expected header.payload[.signature]");
      const header = JSON.stringify(JSON.parse(decodeBase64(parts[0])) as unknown, null, 2);
      const payload = JSON.stringify(JSON.parse(decodeBase64(parts[1])) as unknown, null, 2);
      return `HEADER:\n${header}\n\nPAYLOAD (UNVERIFIED):\n${payload}`;
    },
  },
  {
    id: "uuid-v4",
    title: "UUID v4 generator",
    category: "Data",
    placeholder: "Tap Run (optional count 1–10)",
    run: (input) => {
      const count = Math.min(10, Math.max(1, parseInt(input.trim(), 10) || 1));
      return Array.from({ length: count }, generateUuidV4).join("\n");
    },
  },
  {
    id: "sha256",
    title: "SHA-256 hash",
    category: "Encoding",
    placeholder: "Text to hash locally",
    run: (input) => sha256Hex(input),
  },
  {
    id: "regex",
    title: "Regex tester",
    category: "Text & Time",
    placeholder: "Pattern e.g. \\d{1,3}(?:\\.\\d{1,3}){3}",
    secondaryPlaceholder: "Test text e.g. IP is 192.168.1.10",
    run: (pattern, text = "") => {
      const re = new RegExp(pattern, "g");
      const matches = Array.from(text.matchAll(re)).map((m) => m[0]);
      return matches.length > 0 ? `${matches.length} match(es):\n${matches.join("\n")}` : "No matches found.";
    },
  },
  {
    id: "epoch",
    title: "Epoch ↔ ISO timestamp",
    category: "Text & Time",
    placeholder: "1735689600 or 2027-01-01T00:00:00Z",
    run: (input) => {
      const clean = input.trim();
      if (!clean) {
        const now = Date.now();
        return `Now (ms): ${now}\nNow (s):  ${Math.floor(now / 1000)}\nISO:      ${new Date(now).toISOString()}`;
      }
      if (/^\d+$/.test(clean)) {
        const raw = Number(clean);
        const ms = raw < 10_000_000_000 ? raw * 1000 : raw;
        return `ISO:   ${new Date(ms).toISOString()}\nLocal: ${new Date(ms).toString()}`;
      }
      const d = new Date(clean);
      if (Number.isNaN(d.getTime())) throw new Error("Unrecognized timestamp or date string");
      return `Epoch (s):  ${Math.floor(d.getTime() / 1000)}\nEpoch (ms): ${d.getTime()}`;
    },
  },
  {
    id: "cidr",
    title: "IPv4 CIDR calculator",
    category: "Network",
    placeholder: "192.168.1.42/24",
    run: (input) => {
      const [ipStr, prefixStr] = input.trim().split("/");
      const ip = ipToUint32(ipStr ?? "");
      const prefix = parseInt(prefixStr ?? "", 10);
      if (ip === null || Number.isNaN(prefix) || prefix < 0 || prefix > 32) {
        throw new Error("Enter IPv4 CIDR like 192.168.1.0/24");
      }
      const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
      const network = (ip & mask) >>> 0;
      const broadcast = (network | (~mask >>> 0)) >>> 0;
      const total = Math.pow(2, 32 - prefix);
      const usable = prefix >= 31 ? total : Math.max(0, total - 2);
      return [
        `Network:   ${uint32ToIp(network)}/${prefix}`,
        `Netmask:   ${uint32ToIp(mask)}`,
        `Broadcast: ${uint32ToIp(broadcast)}`,
        `Usable:    ${usable.toLocaleString()} hosts`,
      ].join("\n");
    },
  },
  {
    id: "subnet-mask",
    title: "Subnet mask ↔ prefix",
    category: "Network",
    placeholder: "255.255.255.0 or /24",
    run: (input) => {
      const clean = input.trim().replace(/^\//, "");
      if (/^\d+$/.test(clean)) {
        const prefix = Number(clean);
        if (prefix < 0 || prefix > 32) throw new Error("Prefix must be 0–32");
        const mask = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
        return `/${prefix} = ${uint32ToIp(mask)}`;
      }
      const num = ipToUint32(clean);
      if (num === null) throw new Error("Enter a mask (255.255.255.0) or prefix (24)");
      const bits = num.toString(2).padStart(32, "0");
      if (!/^1*0*$/.test(bits)) throw new Error("Not a contiguous subnet mask");
      return `${clean} = /${bits.indexOf("0") === -1 ? 32 : bits.indexOf("0")}`;
    },
  },
  {
    id: "num-base",
    title: "Number base converter",
    category: "Data",
    placeholder: "255, 0xFF, or 0b11111111",
    run: (input) => {
      const clean = input.trim();
      const val = clean.startsWith("0b")
        ? parseInt(clean.slice(2), 2)
        : clean.startsWith("0o")
          ? parseInt(clean.slice(2), 8)
          : clean.startsWith("0x")
            ? parseInt(clean.slice(2), 16)
            : parseInt(clean, 10);
      if (Number.isNaN(val)) throw new Error("Enter a decimal, 0x hex, 0b binary, or 0o octal integer");
      return `DEC: ${val.toString(10)}\nHEX: 0x${val.toString(16).toUpperCase()}\nBIN: 0b${val.toString(2)}\nOCT: 0o${val.toString(8)}`;
    },
  },
  {
    id: "color",
    title: "Color Hex ↔ RGB",
    category: "Data",
    placeholder: "#4DA3FF or 77,163,255",
    run: (input) => {
      const clean = input.trim();
      if (/^#?[0-9a-fA-F]{6}$/.test(clean)) {
        const hex = clean.replace("#", "").toUpperCase();
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        return `HEX: #${hex}\nRGB: rgb(${r}, ${g}, ${b})`;
      }
      const m = clean.match(/^(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})$/);
      if (!m) throw new Error("Enter #RRGGBB or R,G,B");
      const [r, g, b] = [Number(m[1]), Number(m[2]), Number(m[3])];
      if (r > 255 || g > 255 || b > 255) throw new Error("RGB values must be 0–255");
      const hex = [r, g, b]
        .map((v) => v.toString(16).padStart(2, "0"))
        .join("")
        .toUpperCase();
      return `HEX: #${hex}\nRGB: rgb(${r}, ${g}, ${b})`;
    },
  },
  {
    id: "query-string",
    title: "Query string parser",
    category: "Network",
    placeholder: "https://example.com?a=1&b=hello%20world",
    run: (input) => {
      const q = input.includes("?") ? input.split("?").slice(1).join("?") : input;
      const pairs = q
        .replace(/^#/, "")
        .split("&")
        .filter(Boolean)
        .map((pair) => {
          const [k, v = ""] = pair.split("=");
          return `${decodeURIComponent(k)} = ${decodeURIComponent(v)}`;
        });
      return pairs.length > 0 ? pairs.join("\n") : "No query parameters found.";
    },
  },
  {
    id: "case-convert",
    title: "Case & slug converter",
    category: "Text & Time",
    placeholder: "NetPilot Network Diagnostics",
    run: (input) => {
      const words = input
        .trim()
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .split(/[\s_-]+/)
        .filter(Boolean)
        .map((w) => w.toLowerCase());
      return [
        `snake_case:  ${words.join("_")}`,
        `kebab-case:  ${words.join("-")}`,
        `camelCase:   ${words.map((w, i) => (i === 0 ? w : w[0].toUpperCase() + w.slice(1))).join("")}`,
        `UPPER_SNAKE: ${words.join("_").toUpperCase()}`,
      ].join("\n");
    },
  },
  {
    id: "units",
    title: "Byte & bitrate converter",
    category: "Network",
    placeholder: "100 (MB)",
    run: (input) => {
      const mb = parseFloat(input.trim());
      if (Number.isNaN(mb) || mb < 0) throw new Error("Enter a non-negative number in MB");
      return [
        `${mb} MB = ${(mb * 1024).toFixed(0)} KB`,
        `${mb} MB = ${(mb / 1024).toFixed(3)} GB`,
        `${mb} MB/s = ${(mb * 8).toFixed(1)} Mbps`,
        `${mb} Mbps = ${(mb / 8).toFixed(2)} MB/s`,
      ].join("\n");
    },
  },
  {
    id: "entropy",
    title: "Password entropy estimator",
    category: "Data",
    placeholder: "Enter sample string (never stored)",
    note: "Runs 100% locally in memory. Never logged or saved.",
    run: (input) => {
      if (!input) return "Enter a string to estimate entropy.";
      let pool = 0;
      if (/[a-z]/.test(input)) pool += 26;
      if (/[A-Z]/.test(input)) pool += 26;
      if (/\d/.test(input)) pool += 10;
      if (/[^a-zA-Z0-9]/.test(input)) pool += 32;
      const bits = input.length * Math.log2(Math.max(1, pool));
      const label = bits >= 80 ? "Strong" : bits >= 60 ? "Good" : bits >= 40 ? "Fair" : "Weak";
      return `Length:  ${input.length} chars\nPool:    ${pool} symbols\nEntropy: ${bits.toFixed(1)} bits (${label})`;
    },
  },
  {
    id: "http-status",
    title: "HTTP status reference",
    category: "Network",
    placeholder: "429",
    run: (input) => {
      const code = input.trim();
      if (!code) {
        return Object.entries(HTTP_STATUS_MAP)
          .slice(0, 10)
          .map(([k, v]) => `${k}: ${v}`)
          .join("\n");
      }
      return HTTP_STATUS_MAP[code] ? `${code}: ${HTTP_STATUS_MAP[code]}` : `Unknown or unlisted status code: ${code}`;
    },
  },
  {
    id: "text-diff",
    title: "Text diff summary",
    category: "Text & Time",
    placeholder: "Text A (one item per line)",
    secondaryPlaceholder: "Text B (one item per line)",
    run: (a, b = "") => {
      const linesA = new Set(
        a
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
      );
      const linesB = new Set(
        b
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean)
      );
      const added = Array.from(linesB).filter((l) => !linesA.has(l));
      const removed = Array.from(linesA).filter((l) => !linesB.has(l));
      return [
        `Added (${added.length}):`,
        ...(added.length > 0 ? added.map((l) => `+ ${l}`) : ["  (none)"]),
        `Removed (${removed.length}):`,
        ...(removed.length > 0 ? removed.map((l) => `- ${l}`) : ["  (none)"]),
      ].join("\n");
    },
  },
];
