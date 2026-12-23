# Deployment

- Vercel project: ucc-sms-gem-platform
- Live prototype: https://ucc-sms-gem-platform.vercel.app/
- Repository: https://github.com/smsmsgem/ucc-sms-gem-platform
- The current deployment is a static demo, not an authenticated student application.
- Vercel must serve only the `preview/` output directory until the Next.js application replaces it; do not expose the old app as runtime.
- Keep preview/production deployments separate. Review tests and migrations before production release, and use environment secrets.
- Neon MedSchool is the designated project. Keep production data untouched until an authorized migration plan is approved; use a development branch and fictional data.
- The GitHub/Codex integration is installed under smsmsgem with repository access. Select this repository in Codex Cloud to begin the development task.
