# Mindful frontend

- Use Node from `.nvmrc` and npm with the checked-in lockfile.
- Keep routing and providers in `src/app`, feature code in `src/features`, and reused code in `src/shared`.
- Use the shared Axios client for Spring requests and TanStack Query for server state.
- Run `npm run build` and `npm run lint` before review.
- Use semantic Tailwind tokens for color, typography, and radius. Keep shared UI primitives small and reuse the existing button variants.
- Use the community layout for patient and social workflows and the professional layout for doctor workflows. Keep navigation caller-configurable, use the same theme tokens in both layouts, and keep preview content synthetic.
- Use the auth context for session changes and the shared Axios client for Spring requests. Keep passwords, bearer tokens, and account payloads out of logs and test artifacts.
