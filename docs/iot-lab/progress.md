# IoT Lab transformation progress

## Current phase

Platform transformation · Continuous implementation. Institutional assessment remains open alongside the software work.

## Completed tasks

- 15 December 2026 · Reviewed the repository and documented the ten transformation gaps, evidence needs, strategic priorities, risks, and phase exit criteria. [Phase 1 gap analysis](../iot-lab-gap-analysis.md)
- 15 December 2026 · Established this tracker for task status, decisions, and dependencies.
- Updated IoT Lab branding across the website, dashboards, authentication and registration screens, and tracked email templates.
- Added the read-only database health RPC, probe script, and scheduled/manual GitHub Actions workflow. [Configuration and recovery](database-health.md)
- Resolved JSX lint warnings in lab telemetry, learning, and faculty screens.
- Replaced the registration wizard with four basic fields and a choice-based self assessment. Added assessment editing, faculty review, administrator filters, and Sheets row mapping.
- Applied the read-only health RPC to the linked Supabase project and verified that it returns true.
- Applied the structured self-assessment migration after verifying registration, consent, authorized updates, and outbox enqueueing in a rolled-back transaction.
- Marked existing lab telemetry as a simulation throughout its navigation and screens and replaced the inaccurate announcement about equipment checkout.

## Pending tasks

- Validate Google sign-in and existing account linking in the browser. Expand profile settings beyond the existing profile editor and self-assessment editor.
- Verify and extend Supabase workflows, Sheets integration, health monitoring, and deployment.
- Replace prototype portal workflows where production operation requires persistent records.

- Validate the current club baseline and institutional approval route with club and faculty leads.
- Compare pilot candidates and agree the recommended scope, resource needs, and success criteria.
- Draft the institutional approval brief and update the Master Plan with confirmed decisions.

## Decisions and approvals

- The user authorized verified incremental commits and non-force pushes to the configured upstream, currently `origin/main`. Update this tracker in each completed transformation task's commit and verify the push before starting the next task.
- Major organizational decisions, destructive changes, and production-impacting operations require approval. Pilot scope, budget, staffing, naming, and launch remain pending.

## Blockers and dependencies

- GitHub Actions health dispatch requires `SUPABASE_HEALTH_URL` and `SUPABASE_HEALTH_PUBLISHABLE_KEY`.
- Four existing applicants lack linked Google identities. Preserve legacy account recovery until they can link verified Google accounts.
- Existing registration worksheets need the five headers in AC1:AG1 in this order: Technical Knowledge Level, Technical Experience, Technical Skills, Project Experience, Learning Objectives. The existing Areas of Interest column is reused. Preserve any occupied columns while upgrading the sheet.

- Confirm the faculty sponsor, approval authority, and any submission deadline.
- Obtain the active member and mentor capacity, available space, usable equipment, and funding ranges.
- Obtain evidence of current projects and workflows to select a feasible pilot and establish the baseline.

## Next task

Verify live registration and profile synchronization, then expand profile settings and replace operational demo workflows.
