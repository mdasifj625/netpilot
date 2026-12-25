import fs from "node:fs";
import path from "node:path";

const rootDir = process.cwd();
const manualPath = path.join(rootDir, "docs", "USER_MANUAL.md");
const outputPath = path.join(rootDir, "src", "content", "userManual.ts");

const markdown = fs.readFileSync(manualPath, "utf8");
const escaped = JSON.stringify(markdown);

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(
  outputPath,
  `// Auto-generated from docs/USER_MANUAL.md by scripts/sync-manual.mjs.\n// Do not edit directly — run \`yarn sync:manual\` after updating docs/USER_MANUAL.md.\n// prettier-ignore\nexport const USER_MANUAL_MARKDOWN: string = ${escaped};\n`,
  "utf8"
);

console.log(`Synced docs/USER_MANUAL.md -> src/content/userManual.ts (${markdown.length} chars)`);
