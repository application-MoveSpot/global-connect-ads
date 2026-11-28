/**
 * React Query hooks pour les missions d'installation (pose/dépose).
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

// Tables nouvellement créées non encore dans les types auto-générés Supabase
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabase as unknown as any;
import type {
  InstallationMission,
  MissionProof,
  UpdateMissionStatusPayload,
  ValidateMissionPayload,
  DispatchMissionPayload,
  DispatchMissionResponse,
} from "@/lib/missions/types";

// ─────────────────────────────────────────────────────────────────────────────
// Clés de cache
// ─────────────────────────────────────────────────────────────────────────────
export const missionsKeys = {
  all: () => ["missions"] as const,
  byCampaign: (id: string) => ["missions", "campaign", id] as const,
  byPayee: (uid: string) => ["missions", "payee", uid] as const,
  available: (uid: string) => ["missions", "available", uid] as const,
  proofs: (missionId: string) => ["missions", "proofs", missionId] as const,
};

// ─────────────────────────────────────────────────────────────────────────────
// Lire les missions d'une campagne (admin / propriétaire)
// ─────────────────────────────────────────────────────────────────────────────
export function useCampaignMissions(campaignId: string) {
  return useQuery({
    queryKey: missionsKeys.byCampaign(campaignId),
    queryFn: async (): Promise<InstallationMission[]> => {
      const { data, error } = await db
        .from("installation_missions")
        .select(
          `
          *,
          payee_profile:payee_profiles!payee_id ( id, user_id, full_name, city, phone, certification_status )
        `,
        )
        .eq("campaign_request_id", campaignId)
        .order("mission_type", { ascending: true });

      if (error) throw error;
      return (data ?? []) as unknown as InstallationMission[];
    },
    enabled: !!campaignId,
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Lire les missions du prestataire connecté
// ─────────────────────────────────────────────────────────────────────────────
export function useMyMissions(payeeUserId: string) {
  return useQuery({
    queryKey: missionsKeys.byPayee(payeeUserId),
    queryFn: async (): Promise<InstallationMission[]> => {
      const { data, error } = await db
        .from("installation_missions")
        .select(`
          *,
          campaign:campaign_requests!campaign_request_id ( title, ad_format, emplacement_support )
        `)
        .eq("payee_user_id", payeeUserId)
        .not("status", "in", '("cancelled","validated")')
        .order("scheduled_date", { ascending: true });

      if (error) throw error;
      return (data ?? []) as unknown as InstallationMission[];
    },
    enabled: !!payeeUserId,
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Lire les preuves d'une mission
// ─────────────────────────────────────────────────────────────────────────────
export function useMissionProofs(missionId: string) {
  return useQuery({
    queryKey: missionsKeys.proofs(missionId),
    queryFn: async (): Promise<MissionProof[]> => {
      const { data, error } = await db
        .from("mission_proofs")
        .select("*")
        .eq("mission_id", missionId)
        .order("uploaded_at", { ascending: true });

      if (error) throw error;
      return (data ?? []) as unknown as MissionProof[];
    },
    enabled: !!missionId,
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Dispatcher une mission (admin)
// ─────────────────────────────────────────────────────────────────────────────
export function useDispatchMission() {
  const queryClient = useQueryClient();

  return useMutation<DispatchMissionResponse, Error, DispatchMissionPayload>({
    mutationFn: async (payload) => {
      const { data, error } = await supabase.functions.invoke<DispatchMissionResponse>(
        "dispatch-missions",
        { body: payload },
      );
      if (error) throw new Error(error.message);
      return data!;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: missionsKeys.byCampaign(variables.campaign_request_id),
      });
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Mettre à jour le statut d'une mission (prestataire)
// ─────────────────────────────────────────────────────────────────────────────
export function useUpdateMissionStatus() {
  const queryClient = useQueryClient();

  return useMutation<InstallationMission, Error, UpdateMissionStatusPayload>({
    mutationFn: async (payload) => {
      const { data, error } = await supabase.functions.invoke<{ mission: InstallationMission }>(
        "update-mission-status",
        { body: payload },
      );
      if (error) throw new Error(error.message);
      return data!.mission;
    },
    onSuccess: (mission) => {
      queryClient.invalidateQueries({
        queryKey: missionsKeys.byCampaign(mission.campaign_request_id),
      });
      queryClient.invalidateQueries({
        queryKey: missionsKeys.byPayee(mission.payee_user_id!),
      });
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Valider une mission (admin)
// ─────────────────────────────────────────────────────────────────────────────
export function useValidateMission() {
  const queryClient = useQueryClient();

  return useMutation<
    { mission: InstallationMission; payout_queued: boolean },
    Error,
    ValidateMissionPayload
  >({
    mutationFn: async (payload) => {
      const { data, error } = await supabase.functions.invoke<{
        mission: InstallationMission;
        payout_queued: boolean;
      }>("update-mission-status/validate", { body: payload });
      if (error) throw new Error(error.message);
      return data!;
    },
    onSuccess: ({ mission }) => {
      queryClient.invalidateQueries({
        queryKey: missionsKeys.byCampaign(mission.campaign_request_id),
      });
      queryClient.invalidateQueries({ queryKey: ["missions"] });
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Signaler une pose impossible (art. 15bis CGU)
// ─────────────────────────────────────────────────────────────────────────────
export type PoseImpossibleFaultCause = "vehicle_dirty" | "body_damage" | "vehicle_absent" | "other";

export interface ReportPoseImpossiblePayload {
  mission_id: string;
  reason: string;
  photo_paths: Array<{ path: string; url: string | null }>;
  fault_cause: PoseImpossibleFaultCause;
}

export interface ReportPoseImpossibleResponse {
  ok: boolean;
  mission_id: string;
  status: string;
  reported_at: string;
  fault_cause: PoseImpossibleFaultCause;
  owner_fault: boolean;
}

export function useReportPoseImpossible() {
  const queryClient = useQueryClient();

  return useMutation<ReportPoseImpossibleResponse, Error, ReportPoseImpossiblePayload>({
    mutationFn: async (payload) => {
      const { data, error } = await supabase.functions.invoke<ReportPoseImpossibleResponse>(
        "report-pose-impossible",
        { body: payload },
      );
      if (error) throw new Error(error.message);
      return data!;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["missions"] });
      // Invalider aussi les queries par payee
      queryClient.invalidateQueries({ queryKey: ["missions", "payee"] });
      queryClient.invalidateQueries({
        predicate: (q) => Array.isArray(q.queryKey) && q.queryKey.includes(variables.mission_id),
      });
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Soumettre la validation d'une pose (poseur) — 4 photos obligatoires
// ─────────────────────────────────────────────────────────────────────────────
export interface SubmitInstallationPhoto {
  proof_type: "face_avant" | "face_arriere" | "profil_gauche" | "profil_droit";
  storage_path: string;
  storage_url: string | null;
}

export interface SubmitInstallationPayload {
  missionId: string;
  photos: SubmitInstallationPhoto[];
  providerNotes?: string;
}

export interface SubmitInstallationResponse {
  ok: boolean;
  mission_id: string;
  status: string;
  submitted_at: string;
  proofs_inserted: number;
}

export function useSubmitInstallation() {
  const queryClient = useQueryClient();

  return useMutation<SubmitInstallationResponse, Error, SubmitInstallationPayload>({
    mutationFn: async ({ missionId, photos, providerNotes }) => {
      const { data, error } = await supabase.functions.invoke<SubmitInstallationResponse>(
        "validate-installation",
        {
          body: {
            mission_id: missionId,
            photos,
            provider_notes: providerNotes,
          },
        },
      );
      if (error) throw new Error(error.message);
      return data!;
    },
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: ["missions"] });
      queryClient.invalidateQueries({ queryKey: ["missions", "payee"] });
      queryClient.invalidateQueries({
        predicate: (q) => Array.isArray(q.queryKey) && q.queryKey.includes(result.mission_id),
      });
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Admin : missions en attente de modération
// ─────────────────────────────────────────────────────────────────────────────
export interface AdminPendingInstallation {
  id: string;
  mission_type: "pose" | "depose";
  status: string;
  campaign_request_id: string;
  payee_user_id: string | null;
  provider_notes: string | null;
  validation_submitted_at: string | null;
  payee_profiles: {
    full_name: string | null;
    phone: string | null;
    city: string | null;
  } | null;
  mission_proofs: Array<{
    id: string;
    proof_type: string;
    storage_url: string | null;
    uploaded_at: string;
  }>;
}

export function useAdminPendingInstallations() {
  return useQuery({
    queryKey: ["missions", "admin", "pending_validation"],
    queryFn: async (): Promise<AdminPendingInstallation[]> => {
      const { data, error } = await db
        .from("installation_missions")
        .select(
          `
          *,
          payee_profiles!payee_id ( full_name, phone, city ),
          mission_proofs!mission_id ( id, proof_type, storage_url, uploaded_at )
        `,
        )
        .eq("status", "pending_validation")
        .order("validation_submitted_at", { ascending: true });

      if (error) throw error;
      return (data ?? []) as unknown as AdminPendingInstallation[];
    },
  });
}

export function useApproveInstallation() {
  const queryClient = useQueryClient();

  return useMutation<
    { ok: boolean; mission_id: string },
    Error,
    { missionId: string; adminNotes?: string }
  >({
    mutationFn: async ({ missionId, adminNotes }) => {
      const { data, error } = await supabase.functions.invoke("approve-installation", {
        body: { mission_id: missionId, admin_notes: adminNotes },
      });
      if (error) throw new Error(error.message);
      return data!;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["missions", "admin", "pending_validation"] });
      queryClient.invalidateQueries({ queryKey: ["missions"] });
    },
  });
}

export function useRejectInstallation() {
  const queryClient = useQueryClient();

  return useMutation<
    { ok: boolean; mission_id: string },
    Error,
    { missionId: string; rejectionReason: string }
  >({
    mutationFn: async ({ missionId, rejectionReason }) => {
      const { data, error } = await supabase.functions.invoke("reject-installation", {
        body: { mission_id: missionId, rejection_reason: rejectionReason },
      });
      if (error) throw new Error(error.message);
      return data!;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["missions", "admin", "pending_validation"] });
      queryClient.invalidateQueries({ queryKey: ["missions"] });
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Lire les missions disponibles (dispatched) pour un poseur
// ─────────────────────────────────────────────────────────────────────────────
export function useAvailableMissions(payeeUserId: string) {
  return useQuery({
    queryKey: missionsKeys.available(payeeUserId),
    queryFn: async (): Promise<InstallationMission[]> => {
      // La nouvelle policy RLS filtre automatiquement les missions dispatched
      // où le poseur figure dans mission_dispatch_log avec response='pending'
      const { data, error } = await db
        .from("installation_missions")
        .select(`
          *,
          campaign:campaign_requests!campaign_request_id ( title, ad_format, emplacement_support )
        `)
        .eq("status", "dispatched")
        .order("scheduled_date", { ascending: true });

      if (error) throw error;
      return (data ?? []) as unknown as InstallationMission[];
    },
    enabled: !!payeeUserId,
    refetchInterval: 30_000,
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Accepter une mission disponible (poseur)
// ─────────────────────────────────────────────────────────────────────────────
export function useAcceptMission() {
  const queryClient = useQueryClient();

  return useMutation<InstallationMission, Error, { missionId: string; payeeUserId: string }>({
    mutationFn: async ({ missionId }) => {
      const { data, error } = await supabase.functions.invoke<{
        ok: boolean;
        mission: InstallationMission;
        mission_id?: string;
      }>("accept-mission", { body: { mission_id: missionId } });

      if (error) throw new Error(error.message);
      if (!data?.ok) throw new Error((data as { error?: string })?.error ?? "Acceptation échouée");
      return data.mission;
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: missionsKeys.available(variables.payeeUserId),
      });
      queryClient.invalidateQueries({
        queryKey: missionsKeys.byPayee(variables.payeeUserId),
      });
    },
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// Uploader une preuve photo et créer l'entrée en base
// ─────────────────────────────────────────────────────────────────────────────
export function useUploadMissionProof() {
  const queryClient = useQueryClient();

  return useMutation<
    MissionProof,
    Error,
    { missionId: string; proofType: "avant" | "pendant" | "apres"; file: File }
  >({
    mutationFn: async ({ missionId, proofType, file }) => {
      // 1. Upload vers Supabase Storage
      const ext = file.name.split(".").pop() ?? "jpg";
      const path = `mission-proofs/${missionId}/${proofType}-${Date.now()}.${ext}`;

      const { error: uploadErr } = await supabase.storage
        .from("mission-proofs")
        .upload(path, file, { upsert: false });

      if (uploadErr) throw uploadErr;

      // 2. Obtenir l'URL publique signée (1 heure)
      const signedResult = await supabase.storage
        .from("mission-proofs")
        .createSignedUrl(path, 3600);
      const signedUrl = signedResult.data?.signedUrl ?? null;

      // 3. Insérer en base via update-mission-status (photos incluses dans payload)
      const { data, error } = await db
        .from("mission_proofs")
        .insert({
          mission_id: missionId,
          proof_type: proofType,
          storage_path: path,
          storage_url: signedUrl,
          uploaded_by: (await supabase.auth.getUser()).data.user?.id,
        })
        .select()
        .single();

      if (error) throw error;
      return data as unknown as MissionProof;
    },
    onSuccess: (proof) => {
      queryClient.invalidateQueries({
        queryKey: missionsKeys.proofs(proof.mission_id),
      });
    },
  });
}
