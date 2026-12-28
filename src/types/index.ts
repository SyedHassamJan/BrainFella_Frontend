// User and Auth
export interface GuardianLink {
  id: string
  patientId: string
  guardianEmail: string
  guardianName?: string
  guardianPhone?: string
  relationship?: string
  isConfirmed: boolean
}

export interface User {
  id: string
  email: string
  name: string
  role: 'PATIENT' | 'THERAPIST' | 'ADMIN' | 'GUARDIAN'
  profileImage?: string
  phone?: string
  guardianLink?: GuardianLink
  isActive: boolean
  createdAt: string
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

export interface AuthResponse {
  id: string
  name: string
  role: 'PATIENT' | 'THERAPIST' | 'ADMIN' | 'GUARDIAN'
  accessToken: string
  refreshToken: string
}

// Journal
export type EmotionLabel =
  | 'joy' | 'sadness' | 'anger'
  | 'fear' | 'disgust' | 'surprise' | 'neutral'

export interface JournalEntry {
  id: string
  userId: string
  title?: string
  content: string
  detectedEmotion?: EmotionLabel
  emotionScore?: number
  isCrisis: boolean
  therapistComment?: string
  isReviewed: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateJournalDTO {
  title?: string
  content: string
}

export interface JournalResponse {
  entry: JournalEntry
  emotionResult?: {
    emotion: EmotionLabel
    score: number
    isCrisis: boolean
  }
}

// API wrapper
export interface ApiResponse<T> {
  data: T
  message?: string
  statusCode: number
}

export interface PaginatedResponse<T> {
  entries: T[]
  total: number
  page: number
  totalPages: number
}

// API error shape from NestJS
export interface ApiError {
  message: string
  /** Stable reason when the API gives one, e.g. EMAIL_NOT_VERIFIED. */
  code?: string
  statusCode: number
  timestamp: string
  path: string
}

// Notifications (GET /notification/my)
export interface AppNotification {
  id: string
  userId: string
  title: string
  message: string
  /** e.g. CRISIS_DETECTED (to a patient), CRISIS_ALERT (to a linked therapist), APPOINTMENT_*, REPORT_SENT */
  type: string
  isRead: boolean
  /** CRISIS_ALERT only: the patient the alert is about */
  relatedUserId?: string | null
  createdAt: string
}

// Therapist applications (therapist uploads a CV + photo; an admin reviews)
export type VerificationStatus = 'NOT_SUBMITTED' | 'PENDING' | 'APPROVED' | 'REJECTED'

export interface TherapistDocumentMeta {
  id: string
  kind: 'CV' | 'PHOTO'
  fileName: string
  mimeType: string
  size: number
  createdAt: string
}

export interface TherapistApplication {
  id: string
  userId: string
  bio?: string | null
  specializations: string[]
  qualifications: string[]
  experienceYears: number
  consultationFee?: number | null
  /** International digits only, e.g. 923001234567 */
  whatsappNumber?: string | null
  isVerified: boolean
  verificationStatus: VerificationStatus
  submittedAt?: string | null
  reviewedAt?: string | null
  /** The admin's reason when an application is rejected */
  reviewNote?: string | null
  createdAt: string
  documents: TherapistDocumentMeta[]
  /** Present on admin responses */
  user?: { id: string; name: string; email: string; phone?: string | null; isActive: boolean; createdAt: string }
}

export interface UploadedFile {
  fileName: string
  /** base64 data URL */
  data: string
}

export interface SubmitTherapistApplication {
  bio: string
  specializations: string[]
  qualifications: string[]
  experienceYears: number
  consultationFee?: number
  whatsappNumber: string
  cv?: UploadedFile
  photo?: UploadedFile
}

// Therapist's patients (GET /user/patients). access=false: contacted on WhatsApp only, name only, no records.
export interface TherapistPatient {
  id: string
  name: string
  email?: string
  access: boolean
  viaAppointment: boolean
  sharedAt?: string | null
  contactedAt?: string | null
  lastSessionAt?: string | null
  /** Latest crisis flag in the past 7 days; only ever set when access is true. */
  needsSupportAt?: string | null
}

export interface MoodLogEntry {
  id: string
  mood: EmotionLabel
  intensity: number
  note?: string | null
  isCrisis: boolean
  /** Tone of the note from the emotion model; null if no note or the model was unavailable */
  detectedEmotion?: EmotionLabel | null
  emotionScore?: number | null
  /** Optional bipolar-pathway tracking: energy 1-10 and hours slept */
  energy?: number | null
  sleepHours?: number | null
  loggedAt: string
}

/** What a score means, computed by the API (backend/src/questionnaire/interpretation.ts). */
export interface ScoreInterpretation {
  score: number
  unit: string
  rating: string
  ratingKind: 'SEVERITY' | 'IMPACT' | 'NONE'
  screenPositive: boolean
  screenText: string
  parts: { label: string; score: number; max: number }[]
  facts: { label: string; value: string }[]
  source: string
}

export interface QuestionnaireResult {
  id: string
  type: 'OCIR' | 'MDQ' | 'HCL32'
  score: number
  severityLabel: string
  interpretation?: ScoreInterpretation | null
  createdAt: string
}

export interface RiskAssessmentResult {
  id: string
  depressionRisk: number | null
  anxietyRisk: number | null
  stressRisk: number | null
  ocdRisk: number | null
  crisisFlag: boolean
  confidence: 'high' | 'low'
  inputsUsed: string[]
  computedAt: string
}

export interface WeeklyReportSummary {
  id: string
  weekStartDate: string
  weekEndDate: string
  dominantEmotion?: EmotionLabel | null
  averageMoodScore?: number | null
  totalMoodLogs: number
  totalJournalEntries: number
  crisisEventsCount: number
  totalChatSessions: number
  exercisesCompleted: number
  appointmentsHeld: number
}

// ---- Support pathways (OCD, bipolar-related, psychosis-related): screening support, never a diagnosis
export type Pathway = 'OCD' | 'BIPOLAR' | 'PSYCHOSIS'
export type NextStepCode = 'information' | 'routine_assessment' | 'prompt_assessment' | 'urgent_support'

export interface PathwayAssessmentItem {
  id: string
  pathway: Pathway
  safetyFlag: boolean
  nextStep: NextStepCode
  entryMode?: 'PATIENT_REPORTED' | 'PATIENT_ASSISTED_ENTRY'
  createdAt: string
  reviewStatus?: 'PENDING' | 'REVIEWED'
  reviewedAt?: string | null
}

export interface GuardianObservation {
  id: string
  source: 'GUARDIAN_OBSERVED'
  category: string
  categoryLabel: string
  description: string
  observedOn: string
  isCrisis: boolean
  createdAt: string
  guardianName: string
  relationship: string | null
  crisisSupport?: string
}

export interface PathwaySummary {
  id: string
  pathway: Pathway
  pathwayName: string
  createdAt: string
  disclaimer: string
  patientReport: { source: string; note?: string | null; answers: { questionId: string; question: string; choice: string | null; text: string | null; inputMode?: 'typed' | 'voice' | null; skipped: boolean }[] }
  questionnaire: { source: string; instrument: string | null; type: string | null; missing?: boolean; notIncluded?: boolean; note?: string | null; takenAt?: string; score?: number; result?: string }
  otherQuestionnaires?: { source: string; instrument: string; type: string; takenAt: string; score: number; result: string }[]
  tracking:
    | { kind: 'activities'; days: number; activities: { exerciseId: string; title: string; entries: number }[] }
    | { kind: 'mood_energy_sleep'; days: number; checkIns: number; averageEnergy: number | null; averageSleepHours: number | null; shortestSleepHours: number | null; nightsUnder5Hours: number }
  safety: { flagged: boolean; message: string }
  nextStep: { code: NextStepCode; text: string }
  guardianObservations?: { source: string; collected: boolean; note: string; days?: number; items?: GuardianObservation[] }
  clinicianReview?: { source: string; status: 'PENDING' | 'REVIEWED'; reviewerName: string | null; reviewedAt: string | null; note: string | null }
  limitations: string[]
  contentStatus: string
}

// ---- Guardian module (website only for guardians; patients manage it in the app)
export interface GuardianPatient {
  patientId: string
  name: string
  relationship: string | null
  acceptedAt: string | null
  permissions: { key: string; label: string }[]
}
export interface GuardianOverview {
  patient: { id: string; name: string } | null
  relationship: string | null
  shared: { key: string; label: string }[]
  notShared: { key: string; label: string }[]
  checkIns: { id: string; loggedAt: string; mood: string; intensity: number; energy: number | null; sleepHours: number | null }[] | null
  pathways: { id: string; pathwayName: string; createdAt: string; nextStep: { code: NextStepCode; text: string }; reviewed: boolean; reviewedAt: string | null }[] | null
  activities: { title: string; entries: number }[] | null
  appointments: { id: string; scheduledAt: string; status: string; sessionType: string; therapistName: string }[] | null
  note: string
}

export interface AuditLogEntry {
  id: string
  actorId: string | null
  actorRole: string | null
  actorName: string | null
  action: string
  resourceType: string
  subjectUserId: string | null
  subjectName: string | null
  outcome: string
  statusCode: number | null
  createdAt: string
}

export interface ActivityField {
  key: string
  label: string
  kind: 'text' | 'longtext' | 'scale' | 'number' | 'choice' | 'list'
  max?: number
}

export interface ActivityEntryRecord {
  id: string
  exerciseId: string
  answers: Record<string, string | number | string[]>
  isCrisis: boolean
  createdAt: string
  exercise: { id: string; title: string; pathway: Pathway | null; fields: ActivityField[] | null }
}

export interface ErpStep {
  description: string
  expectedDistress: number
}

export interface ErpPlan {
  id: string
  patientId: string
  therapistId: string
  title: string
  steps: ErpStep[]
  instructions?: string | null
  isActive: boolean
  createdAt: string
  updatedAt: string
  therapist: { id: string; name: string }
  progress: { id: string; stepIndex: number; distressBefore: number; distressAfter: number; note?: string | null; isCrisis: boolean; createdAt: string }[]
}

export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'
export interface TherapistAppointment {
  id: string
  patientId: string
  therapistId: string
  scheduledAt: string
  duration: number
  sessionType: 'ONLINE' | 'IN_PERSON'
  status: AppointmentStatus
  notes?: string | null
  therapistNotes?: string | null
  meetingLink?: string | null
  patient: { id: string; name: string; email: string; profileImage?: string | null }
}

/** A CBT exercise the fixed rules suggested to a patient, as a linked therapist sees it. */
export interface ExerciseSuggestionRecord {
  id: string
  exercise: { id: string; slug: string | null; title: string; category: string; pathway: string | null; duration: number | null; reviewStatus: string }
  ruleIds: string[]
  reasons: string[]
  basedOn: { kind: 'QUESTIONNAIRE' | 'PATHWAY' | 'MOOD'; id: string | null; label: string }[]
  reviewStatus: 'PENDING' | 'APPROPRIATE' | 'NOT_APPROPRIATE'
  reviewNote: string | null
  reviewedAt: string | null
  reviewerName: string | null
  updatedAt: string
}

export interface RecommendationRule {
  id: string
  when: string
  suggests: string[]
}
