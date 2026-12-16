import type { FullApplicationData } from './types'

export const REGISTRATIONS_SHEET_NAME = 'Registrations'
export const REGISTRATIONS_SHEET_LAST_COLUMN = 'O'
export const REGISTRATIONS_SHEET_HEADERS = [
  'Registration ID', 'Register Number', 'Full Name', 'Department', 'Year of Study', 'Email',
  'Technical Knowledge Level', 'Technical Experience', 'Areas of Interest', 'Technical Skills',
  'Project Experience', 'Learning Objectives', 'Membership Status', 'Submitted At', 'Last Synced At',
] as const

export function validateSheetHeaders(actual: string[]): { valid: boolean; error?: string } {
  if (actual.length !== REGISTRATIONS_SHEET_HEADERS.length) {
    return { valid: false, error: `Expected exactly ${REGISTRATIONS_SHEET_HEADERS.length} headers, found ${actual.length}.` }
  }
  const mismatch = REGISTRATIONS_SHEET_HEADERS.findIndex((header, index) => header !== actual[index])
  if (mismatch !== -1) {
    return { valid: false, error: `Expected "${REGISTRATIONS_SHEET_HEADERS[mismatch]}" in column ${String.fromCharCode(65 + mismatch)}.` }
  }
  return { valid: true }
}

function formatLegacyChoices(values: string[]): string {
  return [...new Set(values.map((value) => value.trim()).filter(Boolean))].sort().join(', ')
}

const legacyKnowledge: Record<string, string> = {
  BEGINNER: 'Beginner (legacy)',
  INTERMEDIATE: 'Intermediate',
  ADVANCED: 'Advanced',
}

const notProvided = 'Not provided'

export function mapApplicationToSheetRow(data: FullApplicationData, syncTimestamp = new Date().toISOString()): string[] {
  const { application, profile, studentProfile, interests, skills } = data
  const assessment = application.self_assessment

  return [
    application.registration_id || studentProfile.registration_id || '',
    studentProfile.register_number || '',
    profile.full_name || '',
    studentProfile.department || '',
    studentProfile.year_of_study == null ? '' : String(studentProfile.year_of_study),
    profile.email?.trim() || studentProfile.college_email?.trim() || studentProfile.personal_email?.trim() || '',
    assessment?.knowledge ?? (legacyKnowledge[application.skill_level] || application.skill_level?.trim() || notProvided),
    assessment?.experience ?? (application.previous_iot_experience === true
      ? 'Previous IoT experience (legacy)'
      : application.previous_iot_experience === false ? 'No previous IoT experience (legacy)' : notProvided),
    assessment?.interests.join(', ') ?? (formatLegacyChoices(interests.map(({ interest }) => interest)) || notProvided),
    assessment?.skills.join(', ') ?? (formatLegacyChoices(skills.map(({ skill }) => skill)) || notProvided),
    assessment?.projects ?? notProvided,
    assessment?.objectives.join(', ') ?? notProvided,
    application.status || '',
    application.submitted_at ? new Date(application.submitted_at).toISOString() : '',
    syncTimestamp,
  ]
}
