# Mindful frontend

Mindful is a university portfolio project for mental wellbeing and community support. The frontend currently provides the application shell and routing.

## Run locally

```sh
nvm use
npm ci
npm run dev
```

Copy `.env.example` to `.env.local` to override the Spring API URL. It defaults to `http://localhost:8080/api`. The shell runs without a backend. Vite exposes `VITE_` variables to the browser.

Use `npm run lint` and `npm run build` for verification, then `npm run preview` to serve the production build locally. Configure SPA fallback to `index.html` when deploying.

The original university frontend is available at the `university-original` Git tag.
