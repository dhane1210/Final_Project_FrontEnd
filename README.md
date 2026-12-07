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

The original university frontend is available at the `university-original` Git tag. The checked-in `my-app.zip` is the original recovery archive.

### Production bundle

The workspace shell and portfolio previews load when their routes open. The meeting directory loads without the WebRTC room or Socket.IO. Those assets load when an eligible meeting room opens.

| JavaScript size | Before | After |
| --- | ---: | ---: |
| Initial entry, minified | 505.40 kB | 493.83 kB |
| Initial entry, gzip | 159.05 kB | 156.13 kB |
| Total emitted JavaScript, minified | 739.69 kB | 743.12 kB |

The build is below Vite’s existing 500 kB chunk warning threshold. Rollup still reports two misplaced annotation markers in comments from the pinned Zod dependency. It drops those markers and completes the build. The dependency versions are unchanged.

## Full stack with Docker

Use Docker Compose v2 with `!reset` support. The four repositories keep separate Compose projects and share the external `mindful-network`. The full-stack overrides hide the host ports for Spring, MySQL, Redis, and MentalBERT. Vite and the standalone service commands still use their existing local settings.

Create the network once with `docker network inspect mindful-network >/dev/null 2>&1 || docker network create mindful-network`. Then run these commands in order, from each repository root:

| Repository | Command |
| --- | --- |
| MentalBERT | `docker compose -f compose.yaml -f compose.full-stack.yaml up -d --build --wait --wait-timeout 150` |
| Spring Boot | `docker compose -f compose.yaml -f compose.full-stack.yaml --profile backend --profile redis up -d --build --wait` |
| WebRTC | `docker compose build chat` followed by `docker compose up -d --no-build --wait` |
| Frontend | `docker compose up -d --build --wait` |

Before starting MentalBERT, set `MINDFUL_HF_MODEL_CACHE` to the existing model repository cache directory containing both `snapshots/` and `blobs/`. Set `MINDFUL_UID` and `MINDFUL_GID` to your local numeric user and group IDs so the worker can read the mounted snapshot. The existing Compose configuration mounts that cache read-only and selects the pinned revision.

Before starting Spring, set `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`, and `JWT_SECRET` in the backend repository’s private `.env`. Set `NLP_SERVICE_ALLOWED_PREDICTIONS` to the exact label list in the NLP README. Set `MINDFUL_HOSPITAL_CACHE_ENABLED=true` to use Redis. The backend development guide covers administrator bootstrap and doctor approval. Keep runtime credentials in private configuration and the model cache outside the build contexts.

Open **`http://localhost:5173`**. If that port is occupied, set `MINDFUL_WEB_PORT` for the frontend Compose project and set `MINDFUL_BROWSER_ORIGIN` in the WebRTC project to the matching `http://localhost:<port>`. The container build sets `VITE_API_BASE_URL=/api` and uses same-origin Socket.IO with `VITE_CHAT_PATH=/chat/socket.io` and `VITE_SIGNALING_PATH=/signaling/socket.io`. These are browser paths. The following service names resolve only on Docker networks:

| Browser path | Docker destination |
| --- | --- |
| `/api/`, `/uploads/` | `backend:8080` |
| `/chat/socket.io/` | `mindful-chat:8001/socket.io/` |
| `/signaling/socket.io/` | `mindful-signaling:8000/socket.io/` |
| Spring inference calls | `nlp:5001/predict`, reachable by Spring |

Only Nginx publishes a host port. The database and Redis stay on the backend project’s private network. Health checks cover each listener and the existing Spring, MySQL, Redis, and NLP readiness probes. Nginx refreshes upstream addresses using Docker DNS. Keep one active service per alias on the shared network.

Stop each project independently with `docker compose down`, using the same files and profiles as startup. This preserves the shared network, named volumes, and host model cache. Stopping one upstream temporarily affects only the workflows that need it.

This configuration is for a loopback deployment. A non-local deployment needs HTTPS/WSS and matching allowed origins. WebRTC media travels between browsers, and some networks require TURN. The Docker setup supplies no TURN relay.

## Authentication

Visit `/register` to create a patient or doctor account, then use `/login`. New doctor accounts require backend administrator approval. Patients land at `/patient` and approved doctors at `/doctor`.

The JWT lives in tab-scoped session storage for reloads. Spring validates it through `/api/users/me` before protected content opens. Signing out clears the token and query cache. An expired or rejected session requires another sign-in.

Run `npm test` for the focused auth suite. For live checks, use the backend development guide's isolated synthetic demo setup and run Vite at `http://localhost:5173` with the API URL pointing to Spring. Use fresh synthetic accounts for registration and the approved demo doctor for the professional route.

## Patient workspace

`/patient` shows joined communities, upcoming pending or confirmed appointments, and upcoming meetings from joined groups. `/patient/profile` reads your account details from Spring and is read-only.

Spring sends appointment times as timezone-free wall-clock values. The dashboard assumes the browser and scheduling timezone agree when deciding whether an appointment is upcoming. Meeting timestamps include a time reference and are displayed in the browser's local timezone.

## Community discovery

Patients can browse and filter groups at `/patient/communities` and open a group at `/patient/communities/:communityId`. Joining uses the signed-in account and updates the dashboard's joined list. The backend does not expose self-service leave. Community metadata comes from the public catalog, while roster access remains governed by Spring.

## Community discussion

Open a community to read its posts. Joined members and the creator can post, expand comment threads, reply, and react. Text bodies are limited to 255 UTF-8 bytes. The composer shows the byte count as you type.

Anonymous posts display as **Anonymous**. The frontend remembers only the IDs of anonymous posts created in the current session so their creator can edit or delete them before reload or sign-out. Spring still verifies ownership on every write.

Post images accept JPEG and PNG up to the backend's default 5 MiB limit. Existing images can be replaced. Leaving the file field blank preserves the image on edit. Protected images are fetched with the active session from the configured backend origin. Spring may reject post deletion when comments or reactions reference it.

## Community chat

Open **Chat** from a joined community or a community you manage. Patient chat uses `/patient/communities/:communityId/chat` and doctor chat uses `/doctor/communities/:communityId/chat`. Spring authorizes room access and saves messages. The standalone Socket.IO service handles live delivery. The frontend reloads Spring history on reconnect and reconciles it with live messages by persisted ID.

With Spring running, start the service from the separate `WebRTC` checkout with `npm --prefix webrtc-group/server run start:chat`. The frontend defaults to `VITE_CHAT_SERVER=http://127.0.0.1:8001`. Use `http://localhost:5173` for the frontend or configure the chat service’s `CHAT_ALLOWED_ORIGIN` to match the exact frontend origin. For deployed frontends, configure an HTTPS chat URL. See the WebRTC repository’s `PLANS.md` for service configuration.

Messages support up to 1,000 Unicode code points. Drafts stay in memory while the room is open and survive reconnects and ordinary send failures. If delivery is uncertain, check the refreshed history before manually sending again. The frontend clears chat data when leaving the room or signing out. Spring and the chat service stop further delivery and writes after membership is revoked. The chat view clears prior messages when it learns access was denied.

Spring can return HTTP 401 for a denied room even when the account session is still valid. Mindful checks `/api/users/me` before ending the login in that case.

## Community meetings

Open **Meetings** inside a joined or managed community. Members and creators can schedule a meeting and prepare their camera and microphone before joining. You can join with audio only or receive media without granting either permission. The schedule uses browser-local times converted to instants. Spring exposes creation, attendance, and departure. The schedule does not provide editing, cancellation, or a host-wide end action.

Start signaling in the separate WebRTC checkout with `npm --prefix webrtc-group/server start`. The frontend defaults to `VITE_SIGNALING_SERVER=http://127.0.0.1:8000`, independently of chat on port 8001. Use the exact frontend origin for `SIGNALING_ALLOWED_ORIGIN`. Outside localhost, serve the frontend over HTTPS and signaling over HTTPS/WSS. Camera and microphone access depends on browser permissions and device availability. A browser may require an explicit click to play remote audio.

The four-person mesh sends media directly between browser peers. The default STUN server helps discover direct routes. Restrictive NATs or firewalls may require a TURN relay and deployment-managed credentials. The local test uses fake devices and does not verify TURN or cross-network connectivity.

The browser registers attendance by numeric meeting ID and joins signaling by meeting UUID. Failed admissions roll back attendance activated by that attempt while protecting an existing session. An abrupt tab or device shutdown, expired token, lost backend connection, or concurrent sessions on different devices can prevent guaranteed cleanup. Spring stores account-level attendance independently of socket subscriptions.

Signaling rechecks community access periodically and disconnects a revoked participant when it confirms denial. Mindful closes the affected peer connections and releases the evicted browser's devices on that notification. Revocation can take until the next successful check. Signaling cannot directly interrupt established peer-to-peer media on a client that ignores the notification.

## Community blogs

Open **Blogs** from a community to browse at `/patient/communities/:communityId/blogs`. Individual articles open at `/patient/communities/:communityId/blogs/:blogId`. Spring allows joined members and the community creator to publish. Article titles are limited to 200 characters and article content to 255 UTF-8 bytes. The composer shows the byte count and preserves drafts after failed submissions.

Anonymous articles display as **Anonymous**. To show deletion controls after a reload, the frontend reads the authenticated ownership endpoint and caches only the returned article IDs. Spring verifies ownership on deletion. The current blog API has no editing, attachments, comments, or reactions.

## Doctor workspace

`/doctor` shows managed communities, community activity, the next three pending or confirmed appointments, and overall appointment counts. `/doctor/profile` shows read-only professional details and the doctor’s own badge and ranking metrics.

**Memberships** counts all memberships across managed communities. **Unique community members** counts distinct member accounts across those communities, regardless of role. Overall appointment counts come from Spring and are separate from the upcoming schedule. The schedule omits patient details and uses the same timezone-free, browser-local wall-clock assumption as the patient dashboard.

### Managed communities

Open **Communities** in the doctor workspace at `/doctor/communities` to create a community or open its management page. Only the creator can open management routes, view the management roster, or confirm member removal and deletion. The roster displays account names and roles. The discussion and blog views reuse the same author permissions and privacy handling as the patient workspace.

Spring exposes community creation and deletion. Community editing has no API, and deletion may be blocked while memberships or content still reference the community. Deletion leaves those related records intact.

### Scheduling and appointments

`/doctor/scheduling` manages hospital associations and lists future unbooked slots. Spring supports creating and removing slots. To change an unbooked slot’s time, remove it and create a replacement. Spring checks overlaps and refuses to remove booked slots or hospital associations that still have scheduling records.

Slot inputs and appointment times use timezone-free local wall-clock values. The browser and the scheduling timezone are assumed to agree. Times are sent as entered, without a UTC conversion.

`/doctor/appointments` filters by status and offers only supported transitions. Completion or no-show requires a confirmed appointment whose slot has ended. Spring makes that timing decision because the appointment response has no slot end time. The directory displays patient names and keeps existing notes intact during status updates.

### Patient appointments

`/patient/appointments` shows appointment history and current statuses from Spring. From there, **Book an appointment** opens a search for approved doctors with future availability. Choose a hospital and time, then review and submit. New requests are pending until the assigned doctor confirms them. Spring does not expose patient self-service cancellation. The history shows cancellations made by the doctor.

Slot and appointment times are timezone-free wall-clock values, and the browser and scheduling timezone are assumed to agree. Booking sends the selected slot ID so Spring can determine the scheduled time and reject stale or concurrently booked slots. Failed submissions retain the reason draft.

## Wellbeing assessments

The patient **Wellbeing assessments** page at `/patient/assessments` reports that assessments are currently unavailable. The original frontend history contains a teaser and mock summary, with no recoverable questionnaire or scoring key. Questionnaire delivery, scoring, result display, and history are deferred.

Spring's authenticated `POST /api/quiz/submit` requires the caller's own `userId`, stores the supplied score and server-generated timestamp, and returns a submission acknowledgement. It exposes no questionnaire or history endpoint.

## Private MentalBERT analysis

Open **Private analysis** on an eligible community post or article you authored. Community access is required, and Spring verifies authorship, community access, and result ownership. Anonymous articles use the existing ownership lookup. Anonymous posts can surface the panel from session-local ownership or a saved analysis owned by the signed-in account. After a reload, an anonymous post without a saved analysis may no longer show the action.

React sends only content and community identifiers to Spring. Spring sends the stored text to its configured MentalBERT service and saves each successful result. The panel shows the latest saved category, model confidence, and analysis time as a snapshot that may predate edits. Predictions are experimental and informational. Model confidence is neither clinical probability nor condition severity, and the classification cannot provide a medical diagnosis.

Saved snapshots remain available during an NLP service outage. Once the service recovers, use **Try analysis again** to rerun the request. Doctor accounts have the same author-only controls for their eligible content. Individual patient analysis remains private.
