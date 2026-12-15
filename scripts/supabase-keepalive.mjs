import { setTimeout as sleep } from 'node:timers/promises'

async function main() {
  const projectUrl = process.env.SUPABASE_HEALTH_URL
  const publicKey = process.env.SUPABASE_HEALTH_PUBLISHABLE_KEY
  if (!projectUrl || !publicKey) {
    throw new Error('Set SUPABASE_HEALTH_URL and SUPABASE_HEALTH_PUBLISHABLE_KEY.')
  }

  const endpoint = new URL('/rest/v1/rpc/lab_database_health', projectUrl)
  if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password) {
    throw new Error('Use an HTTPS Supabase project URL without credentials.')
  }

  for (let attempt = 1; attempt <= 3; attempt += 1) {
    let retry = true
    try {
      const response = await fetch(endpoint, {
        headers: { apikey: publicKey },
        redirect: 'error',
        signal: AbortSignal.timeout(8_000),
      })
      console.log(`${new Date().toISOString()} attempt ${attempt}: HTTP ${response.status}`)
      if (response.ok && (await response.json()) === true) return
      retry = response.status === 408 || response.status === 429 || response.status >= 500
    } catch {
      console.error(`${new Date().toISOString()} attempt ${attempt}: invalid or unavailable health response`)
    }

    if (!retry || attempt === 3) break
    await sleep(1_000 * 2 ** (attempt - 1))
  }
  throw new Error('Database health check failed.')
}

main().catch((error) => {
  console.error(error instanceof TypeError ? 'Invalid Supabase health URL.' : error.message)
  process.exitCode = 1
})
