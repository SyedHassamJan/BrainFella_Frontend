import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '@/lib/api'
import type {
  ActivityEntryRecord,
  ErpPlan,
  ErpStep,
  ExerciseSuggestionRecord,
  JournalEntry,
  RecommendationRule,
  PathwayAssessmentItem,
  PathwaySummary,
  GuardianObservation,
  MoodLogEntry,
  PaginatedResponse,
  QuestionnaireResult,
  RiskAssessmentResult,
  TherapistPatient,
  WeeklyReportSummary,
} from '@/types'

export const patientKeys = {
  all: ['therapist-patients'] as const,
  list: () => [...patientKeys.all, 'list'] as const,
  record: (patientId: string, kind: string) => [...patientKeys.all, 'record', patientId, kind] as const,
}

/** Patients linked to the signed-in therapist, plus those who only contacted them (no records). */
export function useTherapistPatients() {
  return useQuery({
    queryKey: patientKeys.list(),
    queryFn: async (): Promise<TherapistPatient[]> => (await api.get<TherapistPatient[]>('/user/patients')).data,
    refetchInterval: 60_000,
  })
}

// Each record endpoint returns 403 unless the patient is linked (appointment or sharing).
const get = <T,>(url: string, params?: object) => async (): Promise<T> => (await api.get<T>(url, { params })).data

export const usePatientJournal = (patientId: string) =>
  useQuery({ queryKey: patientKeys.record(patientId, 'journal'), queryFn: get<PaginatedResponse<JournalEntry>>(`/journal/patient/${patientId}`, { limit: 50 }) })

export const usePatientMoods = (patientId: string) =>
  useQuery({ queryKey: patientKeys.record(patientId, 'moods'), queryFn: get<MoodLogEntry[]>(`/mood/patient/${patientId}`) })

export const usePatientScreening = (patientId: string) =>
  useQuery({ queryKey: patientKeys.record(patientId, 'screening'), queryFn: get<RiskAssessmentResult[]>(`/screening/history/${patientId}`) })

export const usePatientQuestionnaires = (patientId: string) =>
  useQuery({ queryKey: patientKeys.record(patientId, 'questionnaires'), queryFn: get<QuestionnaireResult[]>(`/questionnaire/history/${patientId}`) })

export const usePatientReports = (patientId: string) =>
  useQuery({ queryKey: patientKeys.record(patientId, 'reports'), queryFn: get<WeeklyReportSummary[]>(`/report/patient/${patientId}`) })

export function useCommentOnJournal(patientId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ entryId, comment }: { entryId: string; comment: string }) =>
      (await api.patch<JournalEntry>(`/journal/${entryId}/comment`, { therapistComment: comment })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: patientKeys.record(patientId, 'journal') }),
  })
}

export const usePatientPathways = (patientId: string) =>
  useQuery({ queryKey: patientKeys.record(patientId, 'pathways'), queryFn: get<PathwayAssessmentItem[]>(`/pathway/patient/${patientId}/assessments`) })

export const usePatientPathwaySummary = (patientId: string, id: string | null) =>
  useQuery({
    queryKey: patientKeys.record(patientId, `pathway-summary-${id}`),
    queryFn: get<PathwaySummary>(`/pathway/patient/${patientId}/assessments/${id}/summary`),
    enabled: !!id,
  })

/** Mark a pathway summary as reviewed (optional note). The patient is told. */
export function useReviewPathwaySummary(patientId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, note }: { id: string; note?: string }) =>
      (await api.patch<PathwaySummary>(`/pathway/patient/${patientId}/assessments/${id}/review`, { note: note || undefined })).data,
    onSuccess: (data) => {
      queryClient.setQueryData(patientKeys.record(patientId, `pathway-summary-${data.id}`), data)
      queryClient.invalidateQueries({ queryKey: patientKeys.record(patientId, 'pathways') })
    },
  })
}

export const usePatientGuardianObservations = (patientId: string) =>
  useQuery({ queryKey: patientKeys.record(patientId, 'guardian'), queryFn: get<GuardianObservation[]>(`/guardian/patient/${patientId}/observations`) })

export const usePatientActivities = (patientId: string) =>
  useQuery({ queryKey: patientKeys.record(patientId, 'activities'), queryFn: get<ActivityEntryRecord[]>(`/cbt/entries/patient/${patientId}`) })

/** Exercises the rules suggested to this patient, with the evidence, for clinician review. */
export const usePatientSuggestions = (patientId: string) =>
  useQuery({ queryKey: patientKeys.record(patientId, 'suggestions'), queryFn: get<ExerciseSuggestionRecord[]>(`/cbt/recommendations/patient/${patientId}`) })

/** The rule table itself (the same for every patient). */
export const useRecommendationRules = () =>
  useQuery({ queryKey: ['recommendation-rules'], queryFn: get<RecommendationRule[]>('/cbt/recommendations/rules'), staleTime: Infinity })

/** Agree or disagree with a suggestion. "Not appropriate" hides it from the patient. */
export function useReviewSuggestion(patientId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ id, decision, note }: { id: string; decision: 'APPROPRIATE' | 'NOT_APPROPRIATE'; note?: string }) =>
      (await api.patch(`/cbt/recommendations/patient/${patientId}/${id}/review`, { decision, note: note || undefined })).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: patientKeys.record(patientId, 'suggestions') }),
  })
}

export const usePatientErpPlans = (patientId: string) =>
  useQuery({ queryKey: patientKeys.record(patientId, 'erp'), queryFn: get<ErpPlan[]>(`/erp/patient/${patientId}`) })

export interface ErpPlanInput {
  title: string
  steps: ErpStep[]
  instructions?: string
  isActive?: boolean
}

/** Create (no planId) or update an ERP plan. Written by the therapist only. */
export function useSaveErpPlan(patientId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ planId, input }: { planId?: string; input: ErpPlanInput }) =>
      planId
        ? (await api.put<ErpPlan>(`/erp/${planId}`, input)).data
        : (await api.post<ErpPlan>(`/erp/patient/${patientId}`, input)).data,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: patientKeys.record(patientId, 'erp') }),
  })
}
