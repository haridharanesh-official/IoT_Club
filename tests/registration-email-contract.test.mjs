import assert from 'node:assert/strict'
import test from 'node:test'
import createJiti from 'jiti'
import { mapApplicationToSheetRow, REGISTRATIONS_SHEET_HEADERS } from '../lib/integrations/google-sheets/mapper.ts'
import { isAssessment } from '../lib/self-assessment.ts'
import { departmentSuggestions, normalizeDepartment } from '../lib/departments.ts'

const jiti = createJiti(import.meta.url)
const { FakeGoogleSheetsAdapter, HttpGoogleSheetsAdapter } = jiti('../lib/integrations/google-sheets/client.ts')
const { upsertRegistrationRow } = jiti('../lib/integrations/google-sheets/registrations.ts')

test('registration accepts all programmes, aliases and custom department names', () => {
  assert.equal(departmentSuggestions.length, 14)
  for (const [name, ...aliases] of departmentSuggestions) {
    assert.equal(normalizeDepartment(name), name)
    for (const alias of aliases) assert.equal(normalizeDepartment(alias.toLowerCase()), name)
  }
  const department = normalizeDepartment('  Applied   Computing  ')
  assert.equal(department, 'Applied Computing')
  const record = applicationFor('student@gmail.com')
  record.studentProfile.department = department
  assert.equal(mapApplicationToSheetRow(record)[3], department)
  assert.equal(normalizeDepartment(' \t '), null)
  assert.equal(normalizeDepartment('a'.repeat(121)), null)
})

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
  test(`15-column sheet preserves one supplied email: ${email}`, () => {
    const row = mapApplicationToSheetRow(applicationFor(email), '2026-09-29T00:00:00Z')
    assert.equal(REGISTRATIONS_SHEET_HEADERS.length, 15)
    assert.equal(row.length, 15)
    assert.equal(row[5], email)
    assert.equal(row.filter((value) => value === email).length, 1)
  })
}

test('legacy missing personal email uses the authenticated profile email', () => {
  const data = applicationFor('student@gmail.com')
  data.studentProfile.personal_email = ''
  assert.equal(mapApplicationToSheetRow(data)[5], 'student@gmail.com')
})

test('null register number maps to empty string and preserves 15 string columns', () => {
  const data = applicationFor('student@gmail.com')
  data.studentProfile.register_number = null
  const row = mapApplicationToSheetRow(data)
  assert.equal(row.length, 15)
  assert.equal(row[1], '')
  for (let i = 0; i < row.length; i++) {
    assert.equal(typeof row[i], 'string', `Column index ${i} must be a string`)
  }
})

test('legacy data uses the account email and combines skill categories into one cell', () => {
  const data = applicationFor('account@example.com')
  data.studentProfile.college_email = 'old@example.com'
  data.application.skill_level = 'INTERMEDIATE'
  data.application.previous_iot_experience = true
  data.interests = [{ interest: 'IoT' }]
  data.skills = [{ skill: 'Python' }, { skill: 'ESP32' }, { skill: 'Python' }]
  assert.deepEqual(mapApplicationToSheetRow(data, 'SYNCED').slice(4), [
    '2', 'account@example.com', 'Intermediate', 'Previous IoT experience (legacy)', 'IoT', 'ESP32, Python', 'Not provided', 'Not provided',
    'PENDING', '2026-09-29T00:00:00.000Z', 'SYNCED',
  ])
})

test('missing legacy answers use the live placeholder without implying no experience', () => {
  const data = applicationFor('account@example.com')
  data.application.skill_level = null
  data.application.previous_iot_experience = null
  assert.deepEqual(mapApplicationToSheetRow(data).slice(6, 12), Array(6).fill('Not provided'))
  data.application.skill_level = 'BEGINNER'
  data.application.previous_iot_experience = false
  assert.deepEqual(mapApplicationToSheetRow(data).slice(6, 8), ['Beginner (legacy)', 'No previous IoT experience (legacy)'])
})

test('upsert updates one matching ID and fails closed on wrong headers, missing sheets, and duplicate IDs', async () => {
  const config = { spreadsheetId: 'test', sheetName: 'Registrations' }
  const row = mapApplicationToSheetRow(applicationFor('account@example.com'))
  const headers = [...REGISTRATIONS_SHEET_HEADERS]
  const adapter = new FakeGoogleSheetsAdapter({ Registrations: [headers], 'Legacy backup': [['archive']] })
  assert.equal((await upsertRegistrationRow(adapter, config, row)).operation, 'APPEND')
  row[12] = 'APPROVED'
  assert.equal((await upsertRegistrationRow(adapter, config, row)).operation, 'UPDATE')
  assert.deepEqual(await adapter.getAllRows('test', 'Registrations'), [headers, row])
  assert.deepEqual(await adapter.getAllRows('test', 'Legacy backup'), [['archive']])
  assert.equal((await upsertRegistrationRow(adapter, { ...config, sheetName: 'Missing' }, row)).success, false)
  assert.deepEqual(await adapter.getAllRows('test', 'Missing'), [])
  const invalid = new FakeGoogleSheetsAdapter({ Registrations: [[...headers, 'Legacy Column'], row] })
  assert.match((await upsertRegistrationRow(invalid, config, row)).error, /header validation/)
  const duplicate = new FakeGoogleSheetsAdapter({ Registrations: [headers, row, row] })
  assert.match((await upsertRegistrationRow(duplicate, config, row)).error, /Duplicate registration IDs/)
  assert.deepEqual(await duplicate.getAllRows('test', 'Registrations'), [headers, row, row])
})

test('HTTP adapter reads and writes only the configured registration data ranges', async (t) => {
  const calls = []
  t.mock.method(globalThis, 'fetch', async (input, options) => {
    const url = new URL(input)
    calls.push([options.method ?? 'GET', decodeURIComponent(url.pathname.split('/values/')[1]), url.search])
    return Response.json({ values: [], updates: { updatedRange: 'Registrations!A2:O2' } })
  })
  const adapter = new HttpGoogleSheetsAdapter(async () => 'test-token')
  const row = mapApplicationToSheetRow(applicationFor('account@example.com'))
  await adapter.getHeaders('test', 'Registrations')
  await adapter.findRowIndexByRegistrationId('test', 'Registrations', row[0])
  await adapter.getAllRows('test', 'Registrations')
  assert.equal((await adapter.appendRow('test', 'Registrations', row)).rowNumber, 2)
  await adapter.updateRow('test', 'Registrations', 2, row)
  assert.deepEqual(calls, [
    ['GET', "'Registrations'!1:1", ''],
    ['GET', "'Registrations'!A:A", ''],
    ['GET', "'Registrations'!A:O", ''],
    ['POST', "'Registrations'!A:O:append", '?valueInputOption=RAW'],
    ['PUT', "'Registrations'!A2:O2", '?valueInputOption=RAW'],
  ])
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
  assert.equal(row[8], 'IoT, PCB Design')
  assert.deepEqual(row.slice(6, 12), [
    'Complete beginner', 'No experience', 'IoT, PCB Design', 'None yet', 'No previous projects',
    'Learn new technologies, Team collaboration',
  ])
  data.application.self_assessment = { ...assessment, skills: ['C', 'Python'] }
  const updated = mapApplicationToSheetRow(data)
  assert.equal(updated[0], row[0])
  assert.equal(updated[9], 'C, Python')
})

