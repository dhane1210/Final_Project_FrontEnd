# Mindful frontend

Mindful is a university portfolio project for mental wellbeing and community support.

The design system includes a community-focused public shell, reusable community and professional layouts, and light, dark, and system themes. The theme selector saves your choice in this browser and defaults to your system preference. Inter and Plus Jakarta Sans are served with the app.

- `/preview/community` shows a fictional discussion feed and group discovery.
- `/preview/professional` shows a fictional practice overview, schedule, and follow-ups.
- `/preview` and `/preview/dashboard` redirect to the corresponding new previews.

## Run locally

```sh
nvm use
npm ci
npm run dev
```

Copy `.env.example` to `.env.local` to override the Spring API URL. It defaults to `http://localhost:8080/api`. The shell runs without a backend. Vite exposes `VITE_` variables to the browser.

Use `npm run lint` and `npm run build` for verification, then `npm run preview` to serve the production build locally. Configure SPA fallback to `index.html` when deploying.

The original university frontend is available at the `university-original` Git tag.
