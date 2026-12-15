import assert from 'node:assert/strict'
import test from 'node:test'
import { mapApplicationToSheetRow, REGISTRATIONS_SHEET_HEADERS } from '../lib/integrations/google-sheets/mapper.ts'
import { isAssessment } from '../lib/self-assessment.ts'

function applicationFor(email) {
  return {
    application: {
      registration_id: 'IOT-2026-00001', skill_level: 'BEGINNER',
      previous_iot_experience: false, status: 'PENDING',
      submitted_at: '2026-09-29T00:00:00Z', reviewed_at: null, review_notes: null,
    },
    profile: { full_name: 'Test Student', email },
    studentProfile: {
      registration_id: 'IOT-2026-00001', register_number: 'TEST-001',
      department: 'CSE', degree_programme: 'B.E.', year_of_study: 2,
      semester: 4, section: null, batch: '2024-2028', mobile_number: '9876543210',
      college_email: email, personal_email: email, gender: null,
      github_url: null, linkedin_url: null, portfolio_url: null,
    },
    interests: [], skills: [],
  }
}

for (const email of ['student@siet.ac.in', 'student@gmail.com', 'student@outlook.com']) {
  test(`28-column sheet preserves one supplied email: ${email}`, () => {
    const row = mapApplicationToSheetRow(applicationFor(email), '2026-09-29T00:00:00Z')
    assert.equal(REGISTRATIONS_SHEET_HEADERS.length, 28)
    assert.equal(row.length, 28)
    assert.equal(row[10], email)
    assert.equal(row[11], email)
  })
}

test('legacy missing personal email uses the authenticated profile email', () => {
  const data = applicationFor('student@gmail.com')
  data.studentProfile.personal_email = ''
  assert.equal(mapApplicationToSheetRow(data)[11], 'student@gmail.com')
})

test('null register number maps to empty string and preserves 28 string columns', () => {
  const data = applicationFor('student@gmail.com')
  data.studentProfile.register_number = null
  const row = mapApplicationToSheetRow(data)
  assert.equal(row.length, 28)
  assert.equal(row[1], '')
  for (let i = 0; i < row.length; i++) {
    assert.equal(typeof row[i], 'string', `Column index ${i} must be a string`)
  }
})

test('beginner assessment maps readable cells and preserves the registration ID and leading zeros', () => {
  const data = applicationFor('student@gmail.com')
  const assessment = {
    knowledge: 'Complete beginner',
    experience: 'No experience',
    interests: ['IoT', 'PCB Design'],
    skills: ['None yet'],
    projects: 'No previous projects',
    objectives: ['Learn new technologies', 'Team collaboration'],
  }
  assert.equal(isAssessment(assessment), true)
  assert.equal(isAssessment({ ...assessment, skills: ['None yet', 'Python'] }), false)
  assert.equal(isAssessment({ ...assessment, skills: ['C', 'C'] }), false)
  assert.equal(isAssessment({ ...assessment, interests: [] }), false)
  data.studentProfile.register_number = '00017'
  data.application.self_assessment = assessment
  const row = mapApplicationToSheetRow(data)
  assert.equal(row[0], data.application.registration_id)
  assert.equal(row[1], '00017')
  assert.equal(row[13], 'IoT, PCB Design')
  assert.deepEqual(row.slice(28), [
    'Complete beginner', 'No experience', 'None yet', 'No previous projects',
    'Learn new technologies, Team collaboration',
  ])
  data.application.self_assessment = { ...assessment, skills: ['C', 'Python'] }
  const updated = mapApplicationToSheetRow(data)
  assert.equal(updated[0], row[0])
  assert.equal(updated[30], 'C, Python')
})

