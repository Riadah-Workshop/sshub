import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { ProjectCard } from "@/components/project";
import { EmptyState, ErrorState, PageHeader, Skeleton } from "@/components/states";
import { Chip, Text, tap } from "@/components/ui";
import { fmt, STAGES } from "@/lib/constants";
import { useI18n } from "@/lib/i18n";
import { activeFilterCount, filterStore, useFilters, useProjects } from "@/lib/queries";
import { colors, radius } from "@/lib/theme";

export default function Projects() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const filters = useFilters();
  const q = useProjects(filters);
  const n = activeFilterCount(filters);

  const header = (
    <View style={{ gap: 14, paddingTop: insets.top + 16, paddingBottom: 6 }}>
      <PageHeader
        title={t.projects.title}
        subtitle={q.data ? fmt(t.projects.count, { count: q.data.projects.length }) : undefined}
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={n ? fmt(t.app.filters.active, { count: n }) : t.app.filters.title}
            onPress={() => {
              tap();
              router.push("/filters");
            }}
            style={{ flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: n ? colors.navy : colors.white, borderWidth: 1, borderColor: n ? colors.navy : colors.line, borderRadius: radius.pill, paddingHorizontal: 14, height: 40 }}
          >
            <Text size={16} color={n ? colors.lime : colors.navy}>
              ☰
            </Text>
            <Text weight="semibold" size={14} color={n ? colors.white : colors.navy}>
              {n ? fmt(t.app.filters.active, { count: n }) : t.app.filters.title}
            </Text>
          </Pressable>
        }
      />
      {/* Quick stage switcher */}
      <FlatList
        horizontal
        data={[null, ...STAGES]}
        keyExtractor={(s) => s ?? "all"}
        showsHorizontalScrollIndicator={false}
        style={{ marginHorizontal: -20 }}
        contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}
        renderItem={({ item }) => (
          <Chip
            label={item ? t.labels.stage[item] : t.projects.all}
            selected={(filters.stage ?? null) === item}
            onPress={() => filterStore.set({ ...filters, stage: item ?? undefined })}
          />
        )}
      />
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: colors.paper }}>
      <StatusBar style="dark" />
      <FlatList
        data={q.data?.projects ?? []}
        keyExtractor={(p) => p.id}
        renderItem={({ item }) => <ProjectCard p={item} />}
        ListHeaderComponent={header}
        ListEmptyComponent={
          q.isPending ? <Skeleton /> : q.isError ? <ErrorState error={q.error} onRetry={() => q.refetch()} /> : <EmptyState text={t.projects.empty} />
        }
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 100, gap: 14 }}
        refreshing={q.isRefetching}
        onRefresh={() => q.refetch()}
      />
    </View>
  );
}
