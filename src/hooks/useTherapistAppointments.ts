import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'
import type { TherapistAppointment } from '@/types'

const key = ['therapist-appointments'] as const

export function useTherapistAppointments() {
  return useQuery({
    queryKey: key,
    queryFn: async (): Promise<TherapistAppointment[]> => (await api.get<TherapistAppointment[]>('/appointment/my')).data,
    refetchInterval: 60_000,
  })
}

type Action =
  | { id: string; action: 'confirm' }
  | { id: string; action: 'cancel' }
  | { id: string; action: 'complete'; therapistNotes?: string; meetingLink?: string }

/** Confirm, cancel or complete. The server only allows PENDING→CONFIRMED→COMPLETED (or cancel before completion). */
export function useAppointmentAction() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (a: Action) => {
      const body = a.action === 'complete' ? { therapistNotes: a.therapistNotes || undefined, meetingLink: a.meetingLink || undefined } : undefined
      return (await api.patch<TherapistAppointment>(`/appointment/${a.id}/${a.action}`, body)).data
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: key })
      // A confirmed appointment changes which patients the therapist can see.
      queryClient.invalidateQueries({ queryKey: ['therapist-patients'] })
    },
  })
}
