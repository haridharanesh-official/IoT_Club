import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const base = process.env.IOT_LAB_TEST_URL ?? 'http://localhost:3000'
const executablePath = process.env.CHROME_PATH ?? (process.platform === 'win32'
  ? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
  : '/usr/bin/google-chrome')
const publicRoutes = ['/', '/about', '/achievements', '/challenges', '/events', '/verify', '/auth/recover', '/lab/live']

async function run() {
  const browser = await chromium.launch({ executablePath, headless: true })
  try {
    const page = await browser.newPage()
    const pageErrors: string[] = []
    page.on('pageerror', (error) => pageErrors.push(`${new URL(page.url()).pathname}: ${error.message}`))

    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      const response = await page.goto(new URL('/login', base).href)
      assert.equal(response?.status(), 200)
      assert.equal(await page.getByRole('button', { name: 'Continue with Google' }).count(), 1)
      assert.equal(await page.locator('input[type="password"]').count(), 0)
      assert.ok(await page.getByRole('link', { name: 'Recover an existing membership' }).isVisible())
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)
      assert.equal(overflow, false, `Login overflows at ${width}px`)
      for (const route of publicRoutes) {
        const response = await page.goto(new URL(route, base).href)
        assert.equal(response?.status(), 200, `Expected ${route} to be available`)
        assert.ok(await page.getByRole('heading', { level: 1 }).first().isVisible(), `Heading missing on ${route}`)
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1), false,
          `${route} overflows at ${width}px`)
      }
      console.log(`Login and ${publicRoutes.length} public pages responsive at ${width}px`)
    }

    for (const route of ['/register', '/dashboard', '/dashboard/assessment', '/admin', '/admin/membership',
      '/teacher', '/teacher/hardware', '/projects', '/projects/teams', '/lab/inventory', '/lab/access',
      '/learn', '/learn/skills', '/opportunities', '/announcements', '/membership/status']) {
      await page.goto(new URL(route, base).href)
      assert.equal(new URL(page.url()).pathname, '/login', `Signed-out access should redirect from ${route}`)
    }
    await page.goto(new URL('/auth/link-google', base).href)
    assert.equal(new URL(page.url()).pathname, '/auth/recover')
    console.log('Signed-out member and staff routes redirect to login.')
    await page.goto(new URL('/lab/live', base).href)
    assert.ok(await page.getByRole('heading', { name: 'IoT Lab Telemetry Simulator' }).isVisible())
    assert.deepEqual(pageErrors, [], 'Application pages should have no uncaught browser errors')
    console.log('Telemetry is labelled as simulated. No uncaught browser errors.')

    if (process.env.IOT_LAB_CHECK_GOOGLE_HANDOFF === '1') {
      await page.goto(new URL('/login', base).href)
      await Promise.all([
        page.waitForURL((url) => url.hostname === 'accounts.google.com', { timeout: 20_000 }),
        page.getByRole('button', { name: 'Continue with Google' }).click(),
      ])
      console.log('Google OAuth reached the account picker.')
    }
  } finally {
    await browser.close()
  }
}

run().catch((error) => {
  console.error(error instanceof Error ? error.message : 'Browser smoke test failed.')
  process.exitCode = 1
})
