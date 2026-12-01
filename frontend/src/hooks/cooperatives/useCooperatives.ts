/**
 * React Query hooks for cooperative-related API endpoints.
 *
 * Apex admin: full CRUD on cooperatives and member management.
 * Cooperative users: read-only profile, members, dimensions via self-service routes.
 *
 * All API calls go through apiClient (openapi-fetch) which has the auth interceptor
 * injecting the Bearer token automatically. Never use raw fetch here.
 */

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useOfflineQuery } from "@/hooks/shared/useOfflineQuery";
import { apiClient } from "@/openapi-client";
import type { components } from "@/openapi-client/api";
import { getAccessToken, getUserProfile } from "@/services/shared/authService";
import { runMutation } from "@/services/shared/syncQueueService";
import { cacheGet, cacheSet, cacheDelete } from "@/services/shared/offlineCache";
import { offlineCacheKeys } from "@/services/shared/offlineCacheKeys";

const COOPERATIVES_KEY = "cooperatives";
const COOPERATIVE_SELF_KEY = "cooperative-self";
const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "";

export type CooperativeResponse = components["schemas"]["CooperativeResponse"] & {
  /** Database id, as submissions refer to the cooperative (`id` is the Keycloak group). */
  database_id?: string | null;
};
type MemberResponse = components["schemas"]["MemberResponse"];

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Extract a human-readable error message from an unknown thrown value. */
function extractErrorMessage(err: unknown): string {
  if (err && typeof err === "object") {
    const e = err as Record<string, unknown>;
    const msg = e["message"] ?? e["error"] ?? e["detail"];
    if (typeof msg === "string" && msg.length > 0) return msg;
  }
  return String(err);
}

// ─── Apex admin: Cooperative CRUD ────────────────────────────────────────────

export const useCooperatives = () =>
  useOfflineQuery({
    queryKey: [COOPERATIVES_KEY],
    ...offlineCacheKeys.cooperativesList(),
    queryFn: async () => {
      const { data, error } = await apiClient.GET("/api/v1/apex/cooperatives");
      if (error) throw new Error(extractErrorMessage(error));
      return (data as unknown as CooperativeResponse[]) ?? [];
    },
    retry: false,
  });

export const useCooperative = (id: string, tokenOverride?: string) =>
  useOfflineQuery({
    queryKey: [COOPERATIVES_KEY, id],
    ...offlineCacheKeys.cooperative(id),
    queryFn: async () => {
      const headers = tokenOverride ? { Authorization: `Bearer ${tokenOverride}` } : undefined;
      const { data, error } = await apiClient.GET("/api/v1/apex/cooperatives/{id}", {
        params: { path: { id } },
        headers,
      });
      if (error) throw new Error(extractErrorMessage(error));
      return data as unknown as CooperativeResponse;
    },
    enabled: !!id,
  });

export interface CreateCooperativeInput {
  name: string;
  description?: string;
  institution_type: string;
  reg_no: string;
  tin?: string;
  address?: string;
  postal_address?: string;
  georeference?: string;
  region: string;
  geographic_classif: string;
  phone?: string;
  sector: string;
  sector_other?: string;
  responsible_financial?: string;
  responsible_non_financial?: string;
  status?: string;
  registered_on: string;
  accounting_year?: string;
  /** Mambu branch ID of the SACCO. Links the cooperative to Mambu at creation. */
  mambu_branch_id?: string;
}

export const useCreateCooperative = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateCooperativeInput) => {
      const localId = crypto.randomUUID();
      const optimistic = {
        id: localId,
        ...body,
      } as unknown as CooperativeResponse;

      const userId = getUserProfile()?.id ?? "anon";
      try {
        const cachedList = await cacheGet<CooperativeResponse[]>(
          "cooperatives",
          "cooperatives-list",
          userId,
          true,
        );
        if (cachedList) {
          if (!cachedList.some((c) => c.id === localId)) {
            const updated = [optimistic, ...cachedList];
            await cacheSet("cooperatives", "cooperatives-list", userId, updated);
          }
        } else {
          await cacheSet("cooperatives", "cooperatives-list", userId, [optimistic]);
        }
      } catch (e) {
        console.warn("Failed to update cached cooperatives list on create", e);
      }

      try {
        await cacheSet("cooperatives", `cooperative-${localId}`, userId, optimistic);
      } catch (e) {
        // ignore
      }

      const payload = {
        ...body,
        id: localId,
      };

      return runMutation<CooperativeResponse>("/api/v1/apex/cooperatives", "POST", {
        body: payload,
        optimisticData: optimistic,
        online: async () => {
          const { data, error } = await apiClient.POST("/api/v1/apex/cooperatives", {
            body: payload as never,
          });
          if (error) throw new Error(extractErrorMessage(error));
          return data as unknown as CooperativeResponse;
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [COOPERATIVES_KEY] });
      queryClient.invalidateQueries({ queryKey: ["cooperative-profiles"] });
    },
  });
};

export const useUpdateCooperative = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...body }: { id: string; name?: string; description?: string }) => {
      const userId = getUserProfile()?.id ?? "anon";
      try {
        const cachedList = await cacheGet<CooperativeResponse[]>(
          "cooperatives",
          "cooperatives-list",
          userId,
          true,
        );
        if (cachedList) {
          const updated = cachedList.map((c) =>
            c.id === id ? { ...c, ...body } : c,
          ) as CooperativeResponse[];
          await cacheSet("cooperatives", "cooperatives-list", userId, updated);
        }
      } catch (e) {
        // ignore
      }

      try {
        const cachedDetail = await cacheGet<CooperativeResponse>(
          "cooperatives",
          `cooperative-${id}`,
          userId,
          true,
        );
        if (cachedDetail) {
          const updated = { ...cachedDetail, ...body } as CooperativeResponse;
          await cacheSet("cooperatives", `cooperative-${id}`, userId, updated);
        }
      } catch (e) {
        // ignore
      }

      return runMutation<CooperativeResponse>("/api/v1/apex/cooperatives/{id}", "PATCH", {
        pathParams: { id },
        body,
        optimisticData: body as unknown as CooperativeResponse,
        online: async () => {
          const { data, error } = await apiClient.PATCH("/api/v1/apex/cooperatives/{id}", {
            params: { path: { id } },
            body: body as never,
          });
          if (error) throw new Error(extractErrorMessage(error));
          return data as unknown as CooperativeResponse;
        },
      });
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: [COOPERATIVES_KEY] });
      queryClient.invalidateQueries({ queryKey: [COOPERATIVES_KEY, variables.id] });
    },
  });
};

/** Delete a cooperative (requires verification token) */
export const useDeleteCooperative = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, verificationToken }: { id: string; verificationToken: string }) => {
      const userId = getUserProfile()?.id ?? "anon";
      try {
        const cachedList = await cacheGet<CooperativeResponse[]>(
          "cooperatives",
          "cooperatives-list",
          userId,
          true,
        );
        if (cachedList) {
          const updated = cachedList.filter((c) => c.id !== id);
          await cacheSet("cooperatives", "cooperatives-list", userId, updated);
        }
      } catch (e) {
        // ignore
      }

      try {
        await cacheDelete("cooperatives", `cooperative-${id}`);
      } catch (e) {
        // ignore
      }

      return runMutation<void>("/api/v1/apex/cooperatives/{id}", "DELETE", {
        pathParams: { id },
        verificationToken,
        online: async () => {
          const { error } = await apiClient.DELETE("/api/v1/apex/cooperatives/{id}", {
            params: {
              path: { id },
              header: { "x-verification-token": verificationToken } as never,
            },
          });
          if (error) throw new Error(extractErrorMessage(error));
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [COOPERATIVES_KEY] });
      queryClient.invalidateQueries({ queryKey: ["cooperative-profiles"] });
    },
  });
};

/** Get cascade delete preview for a cooperative */
export const useCooperativeDeletePreview = (id: string) =>
  useOfflineQuery({
    queryKey: [COOPERATIVES_KEY, id, "delete-preview"],
    cacheTable: "cooperatives",
    cacheKey: `cooperative-${id}-delete-preview`,
    queryFn: async () => {
      const { data, error } = await apiClient.GET("/api/v1/apex/cooperatives/{id}/delete-preview", {
        params: { path: { id } },
      });
      if (error) throw new Error(extractErrorMessage(error));
      return data;
    },
    enabled: !!id,
  });

// ─── Apex admin: Member management ──────────────────────────────────────────

export const useCooperativeMembers = (cooperativeId: string) =>
  useOfflineQuery({
    queryKey: [COOPERATIVES_KEY, cooperativeId, "members"],
    ...offlineCacheKeys.cooperativeMembers(cooperativeId),
    queryFn: async () => {
      const { data, error } = await apiClient.GET("/api/v1/apex/cooperatives/{id}/members", {
        params: { path: { id: cooperativeId } },
      });
      if (error) throw new Error(extractErrorMessage(error));
      return (data as unknown as MemberResponse[]) ?? [];
    },
    enabled: !!cooperativeId,
  });

export const useAddCooperativeMember = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      cooperativeId,
      ...body
    }: {
      cooperativeId: string;
      email: string;
      first_name: string;
      last_name: string;
      role: string;
      assigned_dimensions?: string[];
    }) => {
      return runMutation<MemberResponse>("/api/v1/apex/cooperatives/{id}/members", "POST", {
        pathParams: { id: cooperativeId },
        body,
        optimisticData: body as unknown as MemberResponse,
        online: async () => {
          const { data, error } = await apiClient.POST("/api/v1/apex/cooperatives/{id}/members", {
            params: { path: { id: cooperativeId } },
            body: body as never,
          });
          if (error) throw new Error(extractErrorMessage(error));
          return data as unknown as MemberResponse;
        },
      });
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: [COOPERATIVES_KEY, variables.cooperativeId, "members"],
      });
    },
  });
};

export const useUpdateCooperativeMember = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      cooperativeId,
      userId,
      first_name,
      last_name,
    }: {
      cooperativeId: string;
      userId: string;
      first_name?: string;
      last_name?: string;
    }) => {
      return runMutation<MemberResponse>(
        "/api/v1/apex/cooperatives/{group_id}/members/{user_id}",
        "PATCH",
        {
          pathParams: { group_id: cooperativeId, user_id: userId },
          body: { first_name, last_name },
          optimisticData: { first_name, last_name } as unknown as MemberResponse,
          online: async () => {
            const { data, error } = await apiClient.PATCH(
              "/api/v1/apex/cooperatives/{group_id}/members/{user_id}",
              {
                params: { path: { group_id: cooperativeId, user_id: userId } },
                body: { first_name, last_name } as never,
              },
            );
            if (error) throw new Error(extractErrorMessage(error));
            return data as unknown as MemberResponse;
          },
        },
      );
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: [COOPERATIVES_KEY, variables.cooperativeId, "members"],
      });
    },
  });
};

export const useRemoveCooperativeMember = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ cooperativeId, userId }: { cooperativeId: string; userId: string }) => {
      return runMutation<void>("/api/v1/apex/cooperatives/{group_id}/members/{user_id}", "DELETE", {
        pathParams: { group_id: cooperativeId, user_id: userId },
        online: async () => {
          const { error } = await apiClient.DELETE(
            "/api/v1/apex/cooperatives/{group_id}/members/{user_id}",
            {
              params: { path: { group_id: cooperativeId, user_id: userId } },
            },
          );
          if (error) throw new Error(extractErrorMessage(error));
        },
      });
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: [COOPERATIVES_KEY, variables.cooperativeId, "members"],
      });
    },
  });
};

export const useResendCooperativeMemberVerification = () =>
  useMutation({
    mutationFn: async ({ cooperativeId, userId }: { cooperativeId: string; userId: string }) => {
      return runMutation<void>(
        "/api/v1/apex/cooperatives/{group_id}/members/{user_id}/resend-verification",
        "POST",
        {
          pathParams: { group_id: cooperativeId, user_id: userId },
          online: async () => {
            const { error } = await apiClient.POST(
              "/api/v1/apex/cooperatives/{group_id}/members/{user_id}/resend-verification",
              {
                params: { path: { group_id: cooperativeId, user_id: userId } },
              },
            );
            if (error) throw new Error(extractErrorMessage(error));
          },
        },
      );
    },
  });

// ─── Cooperative self-service (cooperative role, read-only) ──────────────────
// These use raw fetch because they are not (yet) in the generated OpenAPI spec.
// They go through getAccessToken() which reads the Keycloak token the same way
// the apiClient interceptor does.

export const useMyCooperativeProfile = ({ enabled = true }: { enabled?: boolean } = {}) =>
  useOfflineQuery({
    queryKey: [COOPERATIVE_SELF_KEY, "profile"],
    ...offlineCacheKeys.cooperativeSelfProfile(),
    enabled,
    queryFn: async () => {
      const token = await getAccessToken();
      const res = await fetch(`${API_BASE}/api/v1/cooperative/profile`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(extractErrorMessage(json));
      return json as CooperativeResponse;
    },
  });

export const useMyCooperativeMembers = () =>
  useOfflineQuery({
    queryKey: [COOPERATIVE_SELF_KEY, "members"],
    ...offlineCacheKeys.cooperativeSelfMembers(),
    queryFn: async () => {
      const token = await getAccessToken();
      const res = await fetch(`${API_BASE}/api/v1/cooperative/members`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => []);
      if (!res.ok) throw new Error(extractErrorMessage(json));
      return json as MemberResponse[];
    },
  });

export const useMyAssignedDimensions = () =>
  useOfflineQuery({
    queryKey: [COOPERATIVE_SELF_KEY, "dimensions"],
    ...offlineCacheKeys.cooperativeSelfDimensions(),
    queryFn: async () => {
      const token = await getAccessToken();
      const res = await fetch(`${API_BASE}/api/v1/cooperative/dimensions`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(extractErrorMessage(json));
      return json as { cooperative_id?: string; assigned_dimensions: string[]; user_id: string };
    },
  });
