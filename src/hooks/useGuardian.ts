import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'
import type { AuditLogEntry, GuardianObservation, GuardianOverview, GuardianPatient } from '@/types'

export const guardianKeys = {
  all: ['guardian'] as const,
  patients: () => [...guardianKeys.all, 'patients'] as const,
  overview: (patientId: string) => [...guardianKeys.all, 'overview', patientId] as const,
  observations: (patientId: string) => [...guardianKeys.all, 'observations', patientId] as const,
}

/** People who invited the signed-in guardian. */
export function useGuardianPatients() {
  return useQuery({
    queryKey: guardianKeys.patients(),
    queryFn: async () => (await api.get<GuardianPatient[]>('/guardian/patients')).data,
  })
}

/** Only the summaries the patient chose to share (403 if access was removed). */
export function useGuardianOverview(patientId: string | null) {
  return useQuery({
    queryKey: guardianKeys.overview(patientId ?? ''),
    queryFn: async () => (await api.get<GuardianOverview>(`/guardian/patients/${patientId}`)).data,
    enabled: !!patientId,
  })
}

export function useGuardianObservations(patientId: string | null) {
  return useQuery({
    queryKey: guardianKeys.observations(patientId ?? ''),
    queryFn: async () => (await api.get<GuardianObservation[]>(`/guardian/patients/${patientId}/observations`)).data,
    enabled: !!patientId,
  })
}

export function useAddObservation(patientId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (input: { category: string; description: string; observedOn?: string }) =>
      (await api.post<GuardianObservation>(`/guardian/patients/${patientId}/observations`, input)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: guardianKeys.observations(patientId) }),
  })
}

/** An existing guardian accepts another invite code. */
export function useAcceptInvite() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (code: string) => (await api.post<{ patientId: string }>('/guardian/accept', { code })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: guardianKeys.patients() }),
  })
}

/** Admin: the access log (who opened whose records). */
export function useAuditLogs(patientId?: string) {
  return useQuery({
    queryKey: ['admin', 'audit', patientId ?? 'all'],
    queryFn: async () => (await api.get<AuditLogEntry[]>('/admin/audit-logs', { params: { patientId: patientId || undefined, limit: 300 } })).data,
    refetchInterval: 30_000,
  })
}
