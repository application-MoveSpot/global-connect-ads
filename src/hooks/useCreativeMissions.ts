import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabase as typedSupabase } from "@/integrations/supabase/client";
import type { CreativeMission } from "@/lib/missions/types";

const QUERY_KEY = "creative_missions";

// La table creative_missions n'est pas encore dans les types générés : ce client non typé
// est limité à ce fichier, à retirer quand la table existera et que les types seront régénérés.
const supabase = typedSupabase as unknown as SupabaseClient;

// ── Provider side ─────────────────────────────────────────────────────────────

export function useMyCreativeMissions(userId: string) {
  return useQuery<CreativeMission[]>({
    queryKey: [QUERY_KEY, "provider", userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("creative_missions")
        .select("*")
        .eq("provider_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as CreativeMission[]) ?? [];
    },
    enabled: !!userId,
    staleTime: 30_000,
  });
}

export function useDeliverCreativeMission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      missionId,
      deliverableUrls,
      deliverableNotes,
    }: {
      missionId: string;
      deliverableUrls: string[];
      deliverableNotes?: string;
    }) => {
      const { error } = await supabase
        .from("creative_missions")
        .update({
          status: "delivered",
          deliverable_urls: deliverableUrls,
          deliverable_notes: deliverableNotes ?? null,
          delivered_at: new Date().toISOString(),
        })
        .eq("id", missionId);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [QUERY_KEY] });
    },
  });
}

export function useStartCreativeMission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (missionId: string) => {
      const { error } = await supabase
        .from("creative_missions")
        .update({ status: "in_progress" })
        .eq("id", missionId);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [QUERY_KEY] });
    },
  });
}

// ── Advertiser side ───────────────────────────────────────────────────────────

export function useAdvertiserCreativeMissions(userId: string) {
  return useQuery<CreativeMission[]>({
    queryKey: [QUERY_KEY, "advertiser", userId],
    queryFn: async () => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("creative_missions")
        .select("*")
        .eq("advertiser_id", userId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as CreativeMission[]) ?? [];
    },
    enabled: !!userId,
    staleTime: 30_000,
  });
}

export function useValidateCreativeMission() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      missionId,
      requestRevision,
      revisionNote,
    }: {
      missionId: string;
      requestRevision?: boolean;
      revisionNote?: string;
    }) => {
      const patch = requestRevision
        ? { status: "revision_requested", revision_note: revisionNote ?? null }
        : { status: "validated", validated_at: new Date().toISOString() };
      const { error } = await supabase
        .from("creative_missions")
        .update(patch)
        .eq("id", missionId);
      if (error) throw error;
    },
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: [QUERY_KEY] });
    },
  });
}
