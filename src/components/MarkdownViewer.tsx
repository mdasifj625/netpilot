import React, { useMemo } from "react";
import { View, Text, ScrollView } from "react-native";
import { Info } from "lucide-react-native";

export type MarkdownBlock =
  | { type: "h1"; text: string }
  | { type: "h2"; text: string; id: string }
  | { type: "h3"; text: string }
  | { type: "hr" }
  | { type: "paragraph"; text: string }
  | { type: "blockquote"; text: string }
  | { type: "code"; text: string; lang: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] };

export interface ManualSection {
  id: string;
  title: string;
  blocks: MarkdownBlock[];
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

export function parseMarkdown(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Fenced code block
    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // consume closing fence
      blocks.push({ type: "code", text: codeLines.join("\n"), lang });
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

    // Headings
    if (trimmed.startsWith("### ")) {
      blocks.push({ type: "h3", text: trimmed.slice(4).trim() });
      i++;
      continue;
    }
    if (trimmed.startsWith("## ")) {
      const title = trimmed.slice(3).trim();
      blocks.push({ type: "h2", text: title, id: slugify(title) });
      i++;
      continue;
    }
    if (trimmed.startsWith("# ")) {
      blocks.push({ type: "h1", text: trimmed.slice(2).trim() });
      i++;
      continue;
    }

    // Blockquote
    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push({ type: "blockquote", text: quoteLines.join(" ") });
      continue;
    }

    // Markdown table
    if (
      trimmed.startsWith("|") &&
      i + 1 < lines.length &&
      /^\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)+\|?$/.test(lines[i + 1].trim())
    ) {
      const headers = parseTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().startsWith("|")) {
        rows.push(parseTableRow(lines[i]));
        i++;
      }
      blocks.push({ type: "table", headers, rows });
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i++;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

    // Paragraph (join consecutive plain lines)
    const paraLines: string[] = [trimmed];
    i++;
    while (
      i < lines.length &&
      lines[i].trim() !== "" &&
      !/^(#{1,3}\s|>|```|[-*]\s|\d+\.\s|\||-{3,}$)/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }
    blocks.push({ type: "paragraph", text: paraLines.join(" ") });
  }

  return blocks;
}

export function splitIntoSections(blocks: MarkdownBlock[]): { intro: MarkdownBlock[]; sections: ManualSection[] } {
  const intro: MarkdownBlock[] = [];
  const sections: ManualSection[] = [];
  let current: ManualSection | null = null;

  for (const block of blocks) {
    if (block.type === "hr") continue;
    if (block.type === "h2") {
      current = { id: block.id, title: block.text, blocks: [] };
      sections.push(current);
      continue;
    }
    if (current) {
      current.blocks.push(block);
    } else {
      intro.push(block);
    }
  }

  return { intro, sections };
}

function renderInline(text: string, baseClass: string) {
  // Split into bold, italic, and inline code tokens
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  const parts = text.split(tokenRegex).filter(Boolean);

  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <Text key={idx} className={`${baseClass} font-bold text-slate-100`}>
          {part.slice(2, -2)}
        </Text>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <Text key={idx} className="font-mono text-[13px] text-sky-300 bg-slate-800/90">
          {` ${part.slice(1, -1)} `}
        </Text>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <Text key={idx} className={`${baseClass} italic text-slate-300`}>
          {part.slice(1, -1)}
        </Text>
      );
    }
    return (
      <Text key={idx} className={baseClass}>
        {part}
      </Text>
    );
  });
}

export function MarkdownBlocks({ blocks }: { blocks: MarkdownBlock[] }) {
  return (
    <View style={{ gap: 12 }}>
      {blocks.map((block, idx) => {
        switch (block.type) {
          case "h1":
            return (
              <Text key={idx} className="text-[26px] leading-8 font-black text-slate-50 tracking-tight">
                {block.text}
              </Text>
            );
          case "h2":
            return (
              <Text key={idx} className="text-xl leading-7 font-black text-slate-100 mt-2">
                {block.text}
              </Text>
            );
          case "h3":
            return (
              <Text key={idx} className="text-[13px] font-black uppercase tracking-wider text-sky-400 mt-3 mb-0.5">
                {block.text}
              </Text>
            );
          case "hr":
            return <View key={idx} className="h-[1px] bg-slate-800/80 my-2" />;
          case "paragraph":
            return (
              <Text key={idx} className="text-[15px] leading-6 text-slate-300">
                {renderInline(block.text, "text-[15px] leading-6 text-slate-300")}
              </Text>
            );
          case "blockquote":
            return (
              <View
                key={idx}
                className="bg-sky-500/10 border border-sky-500/25 rounded-2xl p-4 flex-row items-start gap-3"
              >
                <Info size={17} color="#38bdf8" style={{ marginTop: 3 }} />
                <Text className="flex-1 text-[14px] leading-6 text-sky-100">
                  {renderInline(block.text, "text-[14px] leading-6 text-sky-100")}
                </Text>
              </View>
            );
          case "code":
            return (
              <View key={idx} className="bg-slate-950 border border-slate-800 rounded-2xl p-4">
                <Text className="font-mono text-[13px] leading-6 text-slate-200">{block.text}</Text>
              </View>
            );
          case "ul":
            return (
              <View key={idx} style={{ gap: 10 }}>
                {block.items.map((item, itemIdx) => (
                  <View
                    key={itemIdx}
                    className="flex-row items-start gap-3 bg-slate-950/45 border border-slate-800/50 rounded-2xl px-3.5 py-3"
                  >
                    <View className="w-2 h-2 rounded-full bg-sky-400 mt-2" />
                    <Text className="flex-1 text-[14px] leading-6 text-slate-300">
                      {renderInline(item, "text-[14px] leading-6 text-slate-300")}
                    </Text>
                  </View>
                ))}
              </View>
            );
          case "ol":
            return (
              <View key={idx} style={{ gap: 10 }}>
                {block.items.map((item, itemIdx) => (
                  <View
                    key={itemIdx}
                    className="flex-row items-start gap-3 bg-slate-950/45 border border-slate-800/50 rounded-2xl px-3.5 py-3"
                  >
                    <View className="w-6 h-6 rounded-full bg-sky-500/15 border border-sky-500/35 items-center justify-center mt-0.5">
                      <Text className="text-[11px] font-black text-sky-400">{itemIdx + 1}</Text>
                    </View>
                    <Text className="flex-1 text-[14px] leading-6 text-slate-300">
                      {renderInline(item, "text-[14px] leading-6 text-slate-300")}
                    </Text>
                  </View>
                ))}
              </View>
            );
          case "table":
            return (
              <ScrollView
                key={idx}
                horizontal
                showsHorizontalScrollIndicator={false}
                className="bg-slate-950/70 border border-slate-800 rounded-2xl overflow-hidden"
              >
                <View style={{ minWidth: 310 }}>
                  <View className="flex-row bg-slate-800/80 border-b border-slate-700/80">
                    {block.headers.map((header, hIdx) => (
                      <View
                        key={hIdx}
                        style={{ minWidth: header.length > 14 ? 140 : 104, maxWidth: 220, flex: 1 }}
                        className="px-3 py-2.5"
                      >
                        <Text className="text-[10px] font-black uppercase tracking-wider text-sky-300">{header}</Text>
                      </View>
                    ))}
                  </View>
                  {block.rows.map((row, rIdx) => (
                    <View
                      key={rIdx}
                      className={`flex-row ${rIdx < block.rows.length - 1 ? "border-b border-slate-800/60" : ""} ${
                        rIdx % 2 === 1 ? "bg-slate-900/50" : "bg-transparent"
                      }`}
                    >
                      {row.map((cell, cIdx) => (
                        <View
                          key={cIdx}
                          style={{
                            minWidth: (block.headers[cIdx]?.length ?? 0) > 14 ? 140 : 104,
                            maxWidth: 220,
                            flex: 1,
                          }}
                          className="px-3 py-2.5"
                        >
                          <Text className="text-[11px] leading-4 text-slate-300">
                            {renderInline(cell, "text-[11px] leading-4 text-slate-300")}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ))}
                </View>
              </ScrollView>
            );
          default:
            return null;
        }
      })}
    </View>
  );
}

export function MarkdownViewer({ markdown }: { markdown: string }) {
  const blocks = useMemo(() => parseMarkdown(markdown), [markdown]);
  return <MarkdownBlocks blocks={blocks} />;
}
