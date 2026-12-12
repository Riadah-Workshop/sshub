import { useAuth } from "@/lib/auth";

// Which tabs each account sees. Saved: everyone except admins. Manage: owners ("My projects") and admins ("Review").
export function useTabSet() {
  const { user } = useAuth();
  const role = user?.role;
  return {
    saved: role !== "ADMIN",
    manage: role === "ADMIN" ? ("admin" as const) : role === "OWNER" ? ("owner" as const) : null,
  };
}
