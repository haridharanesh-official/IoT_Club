# IoT Club to IoT Lab

## Phase 1 · Gap analysis and planning brief

Prepared 15 December 2026. Status: draft for club and faculty review. This assessment uses the repository at `d319687`. Deployment, actual usage, club achievements, physical resources, and institutional authority still require confirmation. All proposed priorities, owners, milestones, and pilot choices are recommendations awaiting approval.

### What the club can carry forward

Preserve membership and student leadership pipelines, learning activities, project histories, and achievements as they are verified. Before changing public branding or migrating data, inventory the existing records and URLs, identify their owners, and agree which content can be republished. Keep foundational workshops as a route into project teams.

The repository has a workable starting point for digital continuity. [Membership administration](../lib/admin/membership.ts), [database migrations](../supabase/migrations), and the [registration integration](registration-sheets-mapping.md) show implemented membership review and a registration mirror in Google Sheets. [Student dashboard queries](../lib/student/dashboard.ts) already read profile, project, learning, and event data. The [shared demo store](../lib/store.tsx) powers parts of the [lab](../components/lab/LabPortal.tsx), [projects](../components/projects/ProjectHub.tsx), and [faculty tools](../components/teacher/TeacherPortal.tsx). Verify which workflows are live and persistent before relying on them for custody, approvals, attendance, or project records.

### Gap register

| Area | Current baseline or evidence needed | Proposed first move |
| --- | --- | --- |
| Governance | Confirm current charter, faculty sponsor, decision rights, and sign-off route. | Draft a short charter with a learning-to-project mission, faculty accountability, student-led delivery, and clear ownership of spending, access, and escalation. Start with lightweight SOPs for access, assets, incidents, and project reviews. |
| Infrastructure | Verify the room or shared-room arrangement, supervised hours, asset count and condition, tools, connectivity, storage, and maintenance support. | Walk through the space with facilities and the faculty sponsor. Use existing approved benches and kits where feasible. Prioritize secure storage, shared tools, consumables, maintenance, and campus IT clearance for networked devices. |
| Membership and teams | The code supports membership review. The active roster, cohort skills, mentor capacity, selection practices, and succession process are unverified. | Preserve existing memberships subject to the approved transition policy. Start with one or two project teams. Assign technical delivery, documentation, equipment, and outreach responsibilities within the cohort and record deputies and handover dates. |
| Research and development | Project features exist in code. Real project maturity, source files, ownership, partner access, and research support need evidence. | Choose one bounded problem with a named problem owner, mentor, test criterion, and handover. Consider a low-voltage environmental monitoring bench prototype using existing kits. Sequence robotics, edge AI, industrial IoT, and field pilots according to mentor and test capacity. Confirm the institutional publication and IP review route when applicable. |
| Digital operations | Membership and selected dashboard features have database implementations. Lab booking, inventory, project tracking, and faculty screens need workflow-by-workflow verification. | Keep membership on the existing platform if live use is confirmed. Pilot a faculty-owned asset register and project log using an approved shared tool. Prioritize persistent inventory and project milestones when actual use justifies development. Start with session attendance and links to versioned project artifacts. Add booking, integrations, or telemetry when usage warrants them. |
| Branding and communications | Public website routes exist. Recognition, logo rights, audience, and control of channels require confirmation. | Archive current achievements and communication assets. Prepare lab identity and tagline concepts after naming clearance. Use approved channels for launch announcements and showcase documented project results. |
| Institutional approval | The approving body, proposal format, decision dates, and authority over space and institutional identity are unknown. | Identify the decision-maker and submit a pilot request backed by demand, current assets, staff commitment, itemized funding, and acceptance criteria. Obtain the approvals required by the institution before operational launch or public announcements. |
| Finance | Cash, donated assets, recurring costs, and purchasing lead times are unknown. | Cost a shared-space option and a dedicated-space option using verified quantities and quotes. Separate setup from recurring consumables, repairs, software, and replacement. Explore industry support, grants, and fee-based activities once the institution confirms eligibility and financial ownership. |
| Implementation | Readiness depends on approvals, accountable staff, space, and team availability. | Release a supervised pilot before formal launch. Sequence purchases, software changes, and communications against the gates below. |
| Impact | Baselines for active participation, demonstrated skills, delivery, and external uptake are unknown. | Define the numerator, denominator, and data owner for each KPI. Use the pilot to establish baselines and set first-year targets with faculty. |

### Evidence needed to close Phase 1

Use current records where available. Estimates with an as-of date are enough to start. Use counts and roles in the planning brief.

| Priority | Evidence to collect | Suggested source |
| --- | --- | --- |
| P0 | Faculty sponsor, approving body, proposal deadline, space and purchasing authority, and permitted student access | Faculty adviser and department office |
| P0 | Active members and mentors, weekly hours they can commit, current leads and upcoming departures | Club leads and faculty |
| P0 | Room or shared-space availability, secure storage, verified usable equipment, immediate repair needs, and campus IT contact | Asset custodian, facilities, and IT |
| P0 | Available one-time and recurring funding ranges, restrictions, purchasing lead time, and existing commitments | Faculty sponsor and finance |
| P1 | Current projects and past achievements with links or evidence, stage, owner, outstanding commitments, and candidate pilot problems | Project leads and club archives |
| P1 | Live site and workflows in regular use, authoritative registers, system owners, institutional accounts, and existing collaboration tools | Platform maintainer and administrators |
| P1 | Current records of sessions, learner assessments, completed projects, and campus or industry engagement | Faculty and club reporting leads |

### Priorities and trade-offs

1. **Secure an institutional home.** A faculty sponsor, an equipment custodian, and agreed access hours let students keep building between leadership transitions. If dedicated space is delayed, request scheduled access to an approved shared space with secure storage.
2. **Prove the operating model with one project.** Select the problem after the asset and mentor review. Agree on a test, consumables limit, weekly mentor check-in, and documentation handover. An on-campus deployment adds an owning department and IT or facilities clearance where applicable. A bench prototype fits a narrower approval.
3. **Use working records from the first session.** Track each asset's ID, location, condition, custodian, checkout, return, and repair history. Track each project's owner, mentor, milestone, test result, and documentation. If a manual register becomes hard to reconcile or scheduling collisions appear, use that evidence to scope the next software release.
4. **Expand after the pilot review.** Base additional equipment, research themes, partnerships, and launch commitments on utilization, project evidence, faculty capacity, and recurring funding.

| Risk or institutional constraint | Proposed response |
| --- | --- |
| Approval or procurement runs past the academic calendar | Plan around the department's decision dates and use existing approved assets for the pilot. |
| Custody or supervision depends on one person | Confirm a named backup, assign an escalation contact, and record the handover. |
| Schedules compete with classes and examinations | Size the cohort and weekly access around confirmed mentor and student hours. |
| Demo or spreadsheet records diverge from actual operations | Give each record type one accountable owner and reconcile pilot records before digitizing them. |
| Campus data, networking, sponsorship, or IP decisions delay a project | Use a bench or synthetic-data pilot while the relevant institutional owners review access, publication, and external terms. |

### Phases and exit criteria

| Phase | Exit criteria |
| --- | --- |
| 1. Assessment and strategy | Faculty and club leads review the verified baseline, name pilot candidates, and agree the scope and approval route. |
| 2. Institutional approval | The authorized body records the pilot scope, faculty lead, space and access terms, and spending ceiling. |
| 3. Organizational restructuring | Responsibilities, deputies, member transition, escalation, and project review process are agreed and communicated. |
| 4. Infrastructure and digital transformation | The approved workspace is available, assets are counted, and the team can complete and reconcile a checkout and a project review using the agreed records. |
| 5. Official launch | Faculty review a supervised pilot, confirm launch readiness, and approve public materials and the intake plan. |
| 6. Research and continuous improvement | Term reviews guide investment, mentoring, and research expansion. An annual report records outcomes, spending, partnerships, and improvement priorities. |

For the first reporting cycle, track active members (unique students with recorded participation), demonstrated skill gains (students improving on a paired practical assessment divided by students with both assessments), project delivery (projects meeting agreed acceptance criteria divided by projects due), and asset returns (loans returned on time divided by loans due). Record research outputs and industry collaborations with an artifact, owning person, and documented contribution. Record institutional impact through prototypes accepted by a campus owner and measured outcomes where available. Project leads and the asset custodian can supply monthly records for faculty review each term.

### Next working session

Start with the faculty sponsor and approval route, existing room and equipment, active team capacity, available funding range, and one or two current project candidates. Record each answer with an owner and date. Use that baseline to choose the pilot scope and draft the institutional approval brief, including the proposed charter, reuse-first budget, responsibilities, and measurable acceptance criteria. Record major decisions with status, approver, date, and rationale in the evolving Master Plan.
