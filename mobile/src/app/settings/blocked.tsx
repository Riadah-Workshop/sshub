import { useQuery } from "@tanstack/react-query";
import { View } from "react-native";
import { EmptyState, ErrorState, Screen, Skeleton } from "@/components/states";
import { useToast } from "@/components/toast";
import { Button, Card, Text, tap } from "@/components/ui";
import { api } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { errorText } from "@/lib/errors";
import { useI18n } from "@/lib/i18n";
import { useAction } from "@/lib/queries";
import { colors } from "@/lib/theme";

type Blocked = { id: string; username: string; country: string };

// The people this user blocked, with a way to unblock each one.
export default function BlockedUsers() {
  const { t } = useI18n();
  const { user } = useAuth();
  const toast = useToast();
  const q = useQuery({ queryKey: ["blocks", user?.id], queryFn: () => api<{ blocks: Blocked[] }>("/blocks"), enabled: !!user });
  const unblock = useAction((id: string) => api(`/blocks/${id}/remove`, { method: "POST" }));

  if (q.isPending)
    return (
      <Screen padTop={false}>
        <Skeleton count={2} height={70} />
      </Screen>
    );
  if (q.isError)
    return (
      <Screen padTop={false}>
        <ErrorState error={q.error} onRetry={() => q.refetch()} />
      </Screen>
    );

  return (
    <Screen padTop={false} onRefresh={() => q.refetch()} refreshing={q.isRefetching}>
      {q.data.blocks.length ? (
        q.data.blocks.map((b) => (
          <Card key={b.id} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text weight="bold">@{b.username}</Text>
              <Text size={13} color={colors.slate}>
                {b.country}
              </Text>
            </View>
            <Button
              label={t.moderation.unblock}
              small
              variant="outline"
              loading={unblock.isPending && unblock.variables === b.id}
              onPress={() =>
                unblock.mutate(b.id, {
                  onSuccess: () => {
                    tap("success");
                    toast(t.moderation.unblocked);
                    q.refetch();
                  },
                  onError: (e) => toast(errorText(t, e), "error"),
                })
              }
            />
          </Card>
        ))
      ) : (
        <EmptyState text={t.moderation.blockedEmpty} />
      )}
    </Screen>
  );
}
