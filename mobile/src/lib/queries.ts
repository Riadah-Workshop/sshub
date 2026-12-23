import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSyncExternalStore } from "react";
import { api, type AdminOverview, type Dashboard, type ProjectCard, type ProjectDetail } from "./api";
import { useAuth } from "./auth";

// ---- Filters shared by the Projects tab and the filter sheet ----

export type Filters = { stage?: string; gov?: string; partner?: string; cap?: string; sort?: "match" };
let filters: Filters = {};
const listeners = new Set<() => void>();
export const filterStore = {
  get: () => filters,
  set(next: Filters) {
    filters = next;
    listeners.forEach((l) => l());
  },
  subscribe(l: () => void) {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};
export const useFilters = () => useSyncExternalStore(filterStore.subscribe, filterStore.get, filterStore.get);
export const activeFilterCount = (f: Filters) => Object.values(f).filter(Boolean).length;

function query(f: Filters) {
  const p = new URLSearchParams(Object.entries(f).filter(([, v]) => v) as [string, string][]).toString();
  return p ? `?${p}` : "";
}

// ---- Queries (keyed by user so switching accounts never shows stale data) ----

export function useProjects(f: Filters = {}) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["projects", user?.id ?? "guest", f],
    queryFn: () => api<{ projects: ProjectCard[]; hasProfile: boolean }>(`/projects${query(f)}`),
  });
}

export function useProject(id: string) {
  const { user } = useAuth();
  return useQuery({ queryKey: ["project", id, user?.id ?? "guest"], queryFn: () => api<ProjectDetail>(`/projects/${id}`) });
}

export function useDashboard() {
  const { user } = useAuth();
  return useQuery({ queryKey: ["dashboard", user?.id], queryFn: () => api<Dashboard>("/dashboard"), enabled: !!user });
}

export function useAdmin() {
  const { user } = useAuth();
  return useQuery({ queryKey: ["admin", user?.id], queryFn: () => api<AdminOverview>("/admin"), enabled: user?.role === "ADMIN" });
}

// Any change refreshes the lists that may show it.
export function useAction<V, R = unknown>(fn: (v: V) => Promise<R>) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      for (const key of ["projects", "project", "dashboard", "admin", "settings", "advisor", "report", "advisorShared", "advisorLegal", "blocks"]) qc.invalidateQueries({ queryKey: [key] });
    },
  });
}
