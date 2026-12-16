# Registrations worksheet

The existing `Registrations` worksheet mirrors Supabase. Headers must match exactly. The worker updates only columns A through O and never creates or renames worksheets. The hidden legacy tab is outside the sync.

| Column | Header | Source |
| --- | --- | --- |
| A | Registration ID | Membership application ID displayed to the student |
| B | Register Number | Student profile, written as text |
| C | Full Name | Account profile |
| D | Department | Student profile |
| E | Year of Study | Student profile |
| F | Email | Account email, with legacy college and personal email fallbacks |
| G | Technical Knowledge Level | Self Assessment or legacy skill level |
| H | Technical Experience | Self Assessment or the legacy experience flag |
| I | Areas of Interest | Self Assessment or legacy interests |
| J | Technical Skills | Self Assessment or a combined list of legacy programming, hardware and technology skills |
| K | Project Experience | Self Assessment |
| L | Learning Objectives | Self Assessment |
| M | Membership Status | Membership application |
| N | Submitted At | Membership submission timestamp in UTC |
| O | Last Synced At | Timestamp of this export in UTC |

Multiple selections are joined with a comma and space. Legacy assessment fields without recorded answers use `Not provided`, including project experience and learning objectives. An explicit negative legacy experience response keeps its own label. Contact details beyond the account email, review notes, and reviewer identity stay in Supabase.

The outbox claims each application exclusively. On every retry, the worker looks up the registration ID in column A, updates its existing row, or appends one row if the ID is absent. If the worksheet is missing, headers differ, or an ID is duplicated, the operation fails without modifying the worksheet.
