import React, { useMemo } from "react";
import { ScrollView, Text, View, type TextStyle } from "react-native";
import { Info } from "lucide-react-native";
import { useTheme } from "../design-system";
import { FONT_FAMILIES } from "../design-system/tokens";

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

    if (trimmed.startsWith("```")) {
      const lang = trimmed.slice(3).trim();
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++;
      blocks.push({ type: "code", text: codeLines.join("\n"), lang });
      continue;
    }

    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      blocks.push({ type: "hr" });
      i++;
      continue;
    }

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

    if (trimmed.startsWith(">")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith(">")) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
        i++;
      }
      blocks.push({ type: "blockquote", text: quoteLines.join(" ") });
      continue;
    }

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

    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i++;
      }
      blocks.push({ type: "ul", items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ""));
        i++;
      }
      blocks.push({ type: "ol", items });
      continue;
    }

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

function InlineText({ text, baseStyle }: { text: string; baseStyle: TextStyle }) {
  const { colors } = useTheme();
  const tokenRegex = /(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g;
  const parts = text.split(tokenRegex).filter(Boolean);

  return (
    <>
      {parts.map((part, idx) => {
        if (part.startsWith("**") && part.endsWith("**")) {
          return (
            <Text key={idx} style={[baseStyle, { fontFamily: FONT_FAMILIES.sansSemiBold, color: colors.textPrimary }]}>
              {part.slice(2, -2)}
            </Text>
          );
        }
        if (part.startsWith("`") && part.endsWith("`")) {
          return (
            <Text
              key={idx}
              style={{
                fontFamily: FONT_FAMILIES.monoRegular,
                fontSize: Math.max(11, (baseStyle.fontSize ?? 14) - 1.5),
                lineHeight: baseStyle.lineHeight,
                color: colors.accentPrimary,
              }}
            >
              {part.slice(1, -1)}
            </Text>
          );
        }
        if (part.startsWith("*") && part.endsWith("*")) {
          return (
            <Text key={idx} style={[baseStyle, { fontStyle: "italic", color: colors.textSecondary }]}>
              {part.slice(1, -1)}
            </Text>
          );
        }
        return (
          <Text key={idx} style={baseStyle}>
            {part}
          </Text>
        );
      })}
    </>
  );
}

export function MarkdownBlocks({ blocks }: { blocks: MarkdownBlock[] }) {
  const { colors, icon, radius, spacing, type } = useTheme();
  const bodyStyle: TextStyle = { ...type("body"), lineHeight: 22, color: colors.textSecondary };
  const tableCellStyle: TextStyle = { ...type("caption"), lineHeight: 17, color: colors.textSecondary };

  return (
    <View style={{ gap: spacing.md }}>
      {blocks.map((block, idx) => {
        switch (block.type) {
          case "h1":
            return (
              <Text key={idx} style={[type("screenTitle"), { color: colors.textPrimary }]}>
                {block.text}
              </Text>
            );
          case "h2":
            return (
              <Text key={idx} style={[type("screenTitle"), { color: colors.textPrimary, marginTop: spacing.xs }]}>
                {block.text}
              </Text>
            );
          case "h3":
            return (
              <Text key={idx} style={[type("sectionTitle"), { color: colors.accentPrimary, marginTop: spacing.xs }]}>
                {block.text}
              </Text>
            );
          case "hr":
            return <View key={idx} style={{ height: 1, backgroundColor: colors.borderHairline }} />;
          case "paragraph":
            return (
              <Text key={idx} style={bodyStyle}>
                <InlineText text={block.text} baseStyle={bodyStyle} />
              </Text>
            );
          case "blockquote":
            return (
              <View
                key={idx}
                style={{
                  backgroundColor: colors.bgSubtle,
                  borderWidth: 1,
                  borderColor: colors.borderHairline,
                  borderLeftWidth: 3,
                  borderLeftColor: colors.accentPrimary,
                  borderRadius: radius.control,
                  padding: spacing.md,
                  flexDirection: "row",
                  alignItems: "flex-start",
                  gap: spacing.sm,
                }}
              >
                <Info
                  size={icon.inline}
                  color={colors.accentPrimary}
                  strokeWidth={icon.strokeWidth}
                  style={{ marginTop: 2 }}
                />
                <Text style={[bodyStyle, { flex: 1, color: colors.textPrimary }]}>
                  <InlineText text={block.text} baseStyle={{ ...bodyStyle, color: colors.textPrimary }} />
                </Text>
              </View>
            );
          case "code":
            return (
              <View
                key={idx}
                style={{
                  backgroundColor: colors.bgCanvas,
                  borderWidth: 1,
                  borderColor: colors.borderHairline,
                  borderRadius: radius.control,
                  padding: spacing.md,
                }}
              >
                <Text style={[type("captionMono"), { color: colors.textPrimary, lineHeight: 18 }]}>{block.text}</Text>
              </View>
            );
          case "ul":
            return (
              <View key={idx} style={{ gap: spacing.xs + 2 }}>
                {block.items.map((item, itemIdx) => (
                  <View key={itemIdx} style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing.sm }}>
                    <View
                      style={{
                        width: 5,
                        height: 5,
                        borderRadius: 999,
                        backgroundColor: colors.accentPrimary,
                        marginTop: 9,
                      }}
                    />
                    <Text style={[bodyStyle, { flex: 1 }]}>
                      <InlineText text={item} baseStyle={bodyStyle} />
                    </Text>
                  </View>
                ))}
              </View>
            );
          case "ol":
            return (
              <View key={idx} style={{ gap: spacing.xs + 2 }}>
                {block.items.map((item, itemIdx) => (
                  <View key={itemIdx} style={{ flexDirection: "row", alignItems: "flex-start", gap: spacing.sm }}>
                    <Text style={[type("captionMono"), { color: colors.accentPrimary, marginTop: 2, minWidth: 18 }]}>
                      {itemIdx + 1}.
                    </Text>
                    <Text style={[bodyStyle, { flex: 1 }]}>
                      <InlineText text={item} baseStyle={bodyStyle} />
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
                style={{
                  backgroundColor: colors.bgCanvas,
                  borderWidth: 1,
                  borderColor: colors.borderHairline,
                  borderRadius: radius.control,
                }}
              >
                <View style={{ minWidth: 300 }}>
                  <View
                    style={{
                      flexDirection: "row",
                      backgroundColor: colors.bgSubtle,
                      borderBottomWidth: 1,
                      borderBottomColor: colors.borderHairline,
                    }}
                  >
                    {block.headers.map((header, hIdx) => (
                      <View
                        key={hIdx}
                        style={{
                          minWidth: header.length > 14 ? 140 : 104,
                          maxWidth: 220,
                          flex: 1,
                          paddingHorizontal: spacing.sm + 2,
                          paddingVertical: spacing.sm,
                        }}
                      >
                        <Text style={[type("label"), { color: colors.textSecondary }]}>{header}</Text>
                      </View>
                    ))}
                  </View>
                  {block.rows.map((row, rIdx) => (
                    <View
                      key={rIdx}
                      style={{
                        flexDirection: "row",
                        borderBottomWidth: rIdx < block.rows.length - 1 ? 1 : 0,
                        borderBottomColor: colors.borderHairline,
                      }}
                    >
                      {row.map((cell, cIdx) => (
                        <View
                          key={cIdx}
                          style={{
                            minWidth: (block.headers[cIdx]?.length ?? 0) > 14 ? 140 : 104,
                            maxWidth: 220,
                            flex: 1,
                            paddingHorizontal: spacing.sm + 2,
                            paddingVertical: spacing.sm,
                          }}
                        >
                          <Text style={tableCellStyle}>
                            <InlineText text={cell} baseStyle={tableCellStyle} />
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
