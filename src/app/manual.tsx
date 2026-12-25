import React, { useMemo, useRef, useState } from "react";
import { View, Text, ScrollView, TextInput, TouchableOpacity } from "react-native";
import { BookOpen, Search, X } from "lucide-react-native";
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
    <View style={{ flex: 1, backgroundColor: "#020617" }} className="flex-1">
      {/* Sticky Search & Section Jump Bar */}
      <View className="bg-slate-900 border-b border-slate-800 px-4 pt-3 pb-3" style={{ gap: 10 }}>
        <View className="flex-row items-center bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 gap-2">
          <Search size={15} color="#64748b" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search manual (e.g. bufferbloat, 5G, WoL)..."
            placeholderTextColor="#475569"
            autoCapitalize="none"
            autoCorrect={false}
            className="flex-1 text-slate-100 text-xs py-0"
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={() => setQuery("")} accessibilityLabel="Clear search">
              <X size={15} color="#64748b" />
            </TouchableOpacity>
          )}
        </View>

        {!normalizedQuery && (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {sections.map((section) => {
              const isActive = activeSectionId === section.id;
              return (
                <TouchableOpacity
                  key={section.id}
                  onPress={() => handleJump(section.id)}
                  className={`px-3 py-1.5 rounded-full border ${
                    isActive ? "bg-sky-500/20 border-sky-500" : "bg-slate-950 border-slate-800"
                  }`}
                >
                  <Text className={`text-[11px] font-bold ${isActive ? "text-sky-400" : "text-slate-400"}`}>
                    {section.title}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </View>

      <ScrollView ref={scrollRef} contentContainerStyle={{ padding: 16, paddingBottom: 48, gap: 16 }}>
        {/* Hero Intro Card */}
        {!normalizedQuery && (
          <View className="bg-slate-900 border border-slate-800 rounded-3xl p-5" style={{ gap: 10 }}>
            <View className="flex-row items-center gap-2.5">
              <View className="p-2 rounded-xl bg-sky-500/15 border border-sky-500/30">
                <BookOpen size={18} color="#0ea5e9" />
              </View>
              <Text className="text-[10px] font-black uppercase tracking-widest text-sky-400">
                Complete Guide • Offline
              </Text>
            </View>
            <MarkdownBlocks blocks={intro} />
          </View>
        )}

        {visibleSections.length > 0 ? (
          visibleSections.map((section) => (
            <View
              key={section.id}
              onLayout={(e) => {
                sectionOffsets.current[section.id] = e.nativeEvent.layout.y;
              }}
              className="bg-slate-900 border border-slate-800 rounded-3xl p-5"
              style={{ gap: 12 }}
            >
              <View className="border-b border-slate-800/70 pb-3">
                <Text className="text-lg font-black text-slate-100">{section.title}</Text>
              </View>
              <MarkdownBlocks blocks={section.blocks} />
            </View>
          ))
        ) : (
          <View className="bg-slate-900 border border-slate-800 rounded-3xl p-8 items-center">
            <BookOpen size={28} color="#475569" className="mb-3" />
            <Text className="text-slate-300 font-bold text-sm">No matching sections</Text>
            <Text className="text-slate-500 text-xs mt-1 text-center">
              Try another keyword like &quot;Wi-Fi&quot;, &quot;DNS&quot;, &quot;Dual-SIM&quot;, or &quot;CSV&quot;.
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
