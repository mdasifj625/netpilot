import React, { useMemo, useRef, useState } from "react";
import { ScrollView, Text, TextInput, TouchableOpacity, View } from "react-native";
import { BookOpen, Search, X } from "lucide-react-native";
import { EmptyState, useTheme } from "../design-system";
import { USER_MANUAL_MARKDOWN } from "../content/userManual";
import { MarkdownBlocks, parseMarkdown, splitIntoSections, type MarkdownBlock } from "../components/MarkdownViewer";

function blockMatchesQuery(block: MarkdownBlock, q: string): boolean {
  switch (block.type) {
    case "h1":
    case "h2":
    case "h3":
    case "paragraph":
    case "blockquote":
    case "code":
      return block.text.toLowerCase().includes(q);
    case "ul":
    case "ol":
      return block.items.some((item) => item.toLowerCase().includes(q));
    case "table":
      return (
        block.headers.some((h) => h.toLowerCase().includes(q)) ||
        block.rows.some((row) => row.some((c) => c.toLowerCase().includes(q)))
      );
    default:
      return false;
  }
}

export default function ManualScreen() {
  const { colors, icon, layout, radius, spacing, type } = useTheme();
  const [query, setQuery] = useState("");
  const [activeSectionId, setActiveSectionId] = useState<string | null>(null);
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const sectionOffsets = useRef<Record<string, number>>({});

  const { intro, sections } = useMemo(() => splitIntoSections(parseMarkdown(USER_MANUAL_MARKDOWN)), []);

  const normalizedQuery = query.trim().toLowerCase();
  const visibleSections = useMemo(() => {
    if (!normalizedQuery) return sections;
    return sections.filter(
      (section) =>
        section.title.toLowerCase().includes(normalizedQuery) ||
        section.blocks.some((b) => blockMatchesQuery(b, normalizedQuery))
    );
  }, [sections, normalizedQuery]);

  const handleJump = (id: string) => {
    setActiveSectionId(id);
    const y = sectionOffsets.current[id];
    if (typeof y === "number") {
      scrollRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.bgCanvas }}>
      {/* Sticky Search & Section Jump Bar */}
      <View
        style={{
          backgroundColor: colors.bgSurface,
          borderBottomWidth: 1,
          borderBottomColor: colors.borderHairline,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          gap: spacing.sm,
        }}
      >
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            backgroundColor: colors.bgCanvas,
            borderWidth: 1,
            borderColor: colors.borderHairline,
            borderRadius: radius.control,
            paddingHorizontal: spacing.md,
            minHeight: layout.touchTargetMin - 4,
            gap: spacing.sm,
          }}
        >
          <Search size={icon.inline} color={colors.textMuted} strokeWidth={icon.strokeWidth} />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search manual (e.g. bufferbloat, 5G, WoL)..."
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            style={[type("body"), { flex: 1, color: colors.textPrimary, paddingVertical: 0 }]}
          />
          {query.length > 0 ? (
            <TouchableOpacity
              onPress={() => setQuery("")}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              style={{ padding: spacing.xs }}
            >
              <X size={icon.inline} color={colors.textMuted} strokeWidth={icon.strokeWidth} />
            </TouchableOpacity>
          ) : null}
        </View>

        {!normalizedQuery ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.xs + 2 }}>
            {sections.map((section) => {
              const isActive = activeSectionId === section.id;
              return (
                <TouchableOpacity
                  key={section.id}
                  onPress={() => handleJump(section.id)}
                  accessibilityRole="button"
                  style={{
                    paddingHorizontal: spacing.md,
                    paddingVertical: spacing.xs + 2,
                    borderRadius: radius.pill,
                    borderWidth: 1,
                    backgroundColor: isActive ? colors.accentSoft : colors.bgCanvas,
                    borderColor: isActive ? colors.accentPrimary : colors.borderHairline,
                  }}
                >
                  <Text style={[type("caption"), { color: isActive ? colors.accentPrimary : colors.textSecondary }]}>
                    {section.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        ) : null}
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{
          padding: spacing.lg,
          paddingBottom: spacing.xxxl + spacing.lg,
          gap: spacing.lg,
          width: "100%",
          maxWidth: layout.screenMaxWidth,
          alignSelf: "center",
        }}
      >
        {!normalizedQuery ? (
          <View
            style={{
              backgroundColor: colors.bgSurface,
              borderWidth: 1,
              borderColor: colors.borderHairline,
              borderRadius: radius.card,
              padding: spacing.lg,
              gap: spacing.sm,
            }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
              <BookOpen size={icon.inline} color={colors.accentPrimary} strokeWidth={icon.strokeWidth} />
              <Text style={[type("label"), { color: colors.accentPrimary }]}>Offline guide</Text>
            </View>
            <MarkdownBlocks blocks={intro} />
          </View>
        ) : null}

        {visibleSections.length > 0 ? (
          visibleSections.map((section) => (
            <View
              key={section.id}
              onLayout={(e) => {
                sectionOffsets.current[section.id] = e.nativeEvent.layout.y;
              }}
              style={{
                backgroundColor: colors.bgSurface,
                borderWidth: 1,
                borderColor: colors.borderHairline,
                borderRadius: radius.card,
                padding: spacing.lg,
                gap: spacing.md,
              }}
            >
              <View
                style={{ borderBottomWidth: 1, borderBottomColor: colors.borderHairline, paddingBottom: spacing.sm }}
              >
                <Text style={[type("screenTitle"), { color: colors.textPrimary }]}>{section.title}</Text>
              </View>
              <MarkdownBlocks blocks={section.blocks} />
            </View>
          ))
        ) : (
          <EmptyState
            title="No matching sections"
            description='Try another keyword like "Wi-Fi", "DNS", "Dual-SIM", or "CSV".'
            iconNode={<BookOpen size={icon.empty} color={colors.textMuted} strokeWidth={icon.strokeWidth} />}
          />
        )}
      </ScrollView>
    </View>
  );
}
