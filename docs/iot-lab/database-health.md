# Supabase database health

The `20261215071225_add_database_health_check.sql` migration is applied on the IoT Lab project. For a new environment apply it through the normal Supabase release process. Add the project HTTPS origin and its publishable key to GitHub Actions secrets `SUPABASE_HEALTH_URL` and `SUPABASE_HEALTH_PUBLISHABLE_KEY`. The RPC returns a boolean without reading member tables or writing to the database.

Run **Supabase database health** manually from the Actions tab once the workflow is on the default branch. A successful check logs HTTP 200 and exits successfully. Review failed runs for missing configuration, the deployed RPC and permissions, or transient project/network failures. If the project is paused, restore it in Supabase, then rerun the job.

The workflow requests a run every six hours at minute 17 UTC. GitHub can delay or drop scheduled runs during high load and can disable public-repository schedules after 60 days without repository activity. Supabase may pause Free projects after a week of insufficient database activity. Successful probes provide monitoring signals without an uptime guarantee. [GitHub scheduling](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule) · [Supabase project pausing](https://supabase.com/docs/guides/platform/free-project-pausing)
