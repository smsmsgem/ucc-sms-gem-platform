# Initial Codex Cloud task

Act as the senior full-stack engineering lead, product architect, UI/UX designer and QA engineer for a **new UCC SMS GEM medical-school academic and exam-preparation platform**.

Read AGENTS.md, REFERENCE_AUDIT.md, README.md and all files in reference/original/. The archive is the existing single-device student planner from my friend, and I have asked you to work from its functional foundation. We are not retaining its interface. This will be an original mobile-first web app that also works exceptionally well on desktop. Incorporate the general workflows and roles of my MedNexus study app (MCQ/theory/OSCE, user accounts, admin and super admin, study history and exam prep), but do not use its actual brand, repo, content, assets, users or database.

Use the designated UCC SMS GEM GitHub account/repository, existing Neon **MedSchool** project and Vercel hosting. Verify the repository, connection, environment and branch before making any external changes. Never change a live database or deploy production until I approve, and keep the original reference separate from the live runtime. Use synthetic data. Keep secrets in environment variables.

**Start with Phase 0 and Phase 1 only**. Audit the actual reference and produce a feature matrix (retain, merge, redesign, defer), identify duplication and risks, map personal/shared ownership and admin permissions, propose product architecture and a clear plan. Then create the modern Next.js/TypeScript/Tailwind foundation, genuine responsive student/admin shells, database migrations on a safe development connection (or mocked local test DB if not configured), secure roster-approved index-number/password auth and foundational role/cohort authorization, with one end-to-end persistent vertical slice and tests. Use a feature branch. If a required external connection is unavailable, scaffold and document setup rather than guessing credentials.

Before implementing anything irreversible, stop and ask for the final application name, approved student enrollment/roster flow, index number format or scope of admin roles if not established; these should not block provisional branding and conservative development-only assumptions.

Report the audit, architecture, changes, screenshots or responsive checks, tests/build outcomes, and remaining questions. Be explicit about unfinished features. Do not attempt the entire broader application in one giant change. Proceed iteratively, one tested phase at a time.
