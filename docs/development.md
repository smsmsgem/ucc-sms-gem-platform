# Local development

Use Node.js 24 and npm. Run `npm ci`, copy `.env.example` to `.env.local`, then run `npm run db:migrate`, `npm run db:seed` and `npm run dev`. Local PGlite is single-process. Stop the server before running migrations or seed scripts against the same directory.

The fictional pending student is DEMO-STUDENT with code `fictional-activation-code`. Choose a password of at least 12 characters. The fictional account DEMO-ADMIN signs in with `Fictional classroom only!`. These values are local fixtures. Use a separate local DB directory to replay first activation.

Run `npm run lint`, `npm run typecheck`, `npm run build` and `npm test`. For browser tests, install Playwright Chromium with `npx playwright install chromium` or pass `PLAYWRIGHT_CHROMIUM_EXECUTABLE` for a compatible system Chromium. The test runner provisions its own temporary local database.

The existing Vercel project configuration serves the static prototype. An approved future deployment change will need to switch the project to a Next.js build, configure isolated development/preview credentials, and provision the initial admin through a verified process. No live roster or existing student data is required for local work.
