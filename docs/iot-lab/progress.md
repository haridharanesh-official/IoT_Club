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
- Verified the production mobile login and redirect to Google. Vercel reported the registration and telemetry commits ready in production.
- Added and verified the five assessment headers on the live registration worksheet. All 12 existing registration IDs remained distinct and matched Supabase before the header change.
- Verified that the health workflow is active and both required GitHub secrets are configured. The [first manual run on main](https://github.com/haridharanesh-official/IoT_Club/actions/runs/49486193717) completed in 23 seconds. Its job log shows HTTP 200 on the first attempt and a successful probe step.
- Added persistent personal and academic settings, a profile picture link, and dashboard notification preferences. Verified the approved-student write, protected fields, and Sheets outbox enqueue in a rolled-back database test. Applied the migration to production.
- Added existing-account recovery by email without user creation. The Google linking callback checks that the linked identity belongs to the recovered account.
- Replaced the project and team demonstration routes with persisted project proposals and team rosters. Verified duplicate prevention and denied non-member actions in a rolled-back database test.
- Added exclusive Sheets worker claims, delayed retries, and revision checks that requeue changes made during a write. Verified stale claims, retry recovery, and worker-only access in a rolled-back database test.
- Replaced prototype inventory and hardware routes with real equipment records, booking requests, staff checkout, and returns. Verified conflict detection, idempotent requests, and permission checks, and applied the production migration. Real assets are added by an administrator.
- Replaced the primary admin and faculty demo dashboards with live membership metrics, audit activity, mentoring assignments, attendance session summaries, and assessment counts.
- Replaced demo learning routes with published courses, modules, and stored student progress and skills. Removed the fabricated student profile fallback and scripted mentor from the student dashboard.
- Enabled administrator mentor assignments and faculty attendance recording for their own sessions and assigned students.
- Added persistent project task assignments and status updates. Assigning a task creates a notification for the approved project member.
- Added administrator publishing and an audience-filtered announcement feed for members.
- Updated the browser smoke-test entry point for the Google-only login, mobile/tablet/desktop viewport checks, signed-out route protections, and public simulation labeling.
- Fixed a production hydration error caused by the simulated telemetry timestamp being generated separately by the browser and server.
- Added each student's own attendance history and open project tasks to the student dashboard.
- Replaced demo events and registrations with published event records, administrator publishing, and capacity-safe member registration.
- Replaced fabricated public certificate results with lookups of completed, verified issuance records. Public results omit contact information and student profile data.
- Replaced sample challenge, opportunity, and achievement cards with administrator-published listings and empty states. Removed unverified inventory and project counts from the public homepage.
- Added persistent lab visit requests, faculty approval, and student and staff cancellation. These records support supervised access coordination.
- Restored production portfolio-view browser access restrictions and stopped the public route from returning private registration identifiers or internal projects.
- 16 December 2026 · Updated synchronization for the 15-column Registrations layout. Live inspection confirmed all 13 IDs are unique and match Supabase, and the legacy backup remains hidden. The sync worker no longer creates worksheets.
- Skipped outbox entries for deleted applications while preserving their history, and corrected the administrator sync count and error messages.
- Confirmed the configured [Google Sheets outbox run #3](https://github.com/haridharanesh-official/IoT_Club/actions/runs/49717514206) succeeded with zero queued records and zero failures. Preserved the live `Not provided` placeholder when exporting missing legacy assessment answers.
- Verified a real production write with [outbox run #4](https://github.com/haridharanesh-official/IoT_Club/actions/runs/49718396289). One existing legacy registration synced successfully. The same worksheet row advanced its Last Synced At timestamp, retained its missing-value placeholders, and appeared exactly once. The 15 headers, other 12 rows, and hidden backup were unchanged. The production browser smoke suite passed.

## Pending tasks

- Validate Google sign-in, ownership-based account linking, and profile persistence in the browser.
- Verify a new registration followed by a signed-in profile edit to Sheets. The existing-record production worker write is verified.
- Confirm the supervised lab access policy and assigned staff before relying on visit approvals for physical access.
- An administrator must add the institution's verified inventory and publish approved learning materials. The production tables currently have no registered equipment or published courses.

- Validate the current club baseline and institutional approval route with club and faculty leads.
- Compare pilot candidates and agree the recommended scope, resource needs, and success criteria.
- Draft the institutional approval brief and update the Master Plan with confirmed decisions.

## Decisions and approvals

- The user authorized verified incremental commits and non-force pushes to the configured upstream, currently `origin/main`. Update this tracker in each completed transformation task's commit and verify the push before starting the next task.
- Major organizational decisions, destructive changes, and production-impacting operations require approval. Pilot scope, budget, staffing, naming, and launch remain pending.

## Blockers and dependencies

- Four existing applicants lack linked Google identities. Enable manual identity linking in hosted Supabase Auth and verify the recovery email callback, then have each applicant recover their own membership and link Google. Preserve legacy account recovery until completion.
- End-to-end registration and profile edit verification requires a signed-in test Google account and an approved test membership. The database tests rolled back their temporary records, so they could not dispatch a live Sheets write.

- Confirm the faculty sponsor, approval authority, and any submission deadline.
- Obtain the active member and mentor capacity, available space, usable equipment, and funding ranges.
- Obtain evidence of current projects and workflows to select a feasible pilot and establish the baseline.

## Next task

Provide a verified account recovery and linking path, verify live registration and profile synchronization, and replace operational demo workflows.
