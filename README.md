# Mindful frontend

Mindful is a university portfolio project for mental wellbeing and community support.

The design system includes a community-focused public shell, reusable community and professional layouts, and light, dark, and system themes. The theme selector saves your choice in this browser and defaults to your system preference. Inter and Plus Jakarta Sans are served with the app.

## Architecture

| Component | Stack and responsibility |
| --- | --- |
| Frontend | Node.js 22.22.1 builds the React 19 and TypeScript app with Vite. React Router and TanStack Query handle navigation and server state. Axios, Zod, Tailwind, and shadcn/ui support the API boundary and interface. Nginx serves the build in Docker. |
| Spring Boot | Java 17 and Spring Modulith organize Accounts, Community, Scheduling, Doctor Portal, Assessments, and Analysis. Spring validates sessions and access. MySQL stores application data, Flyway owns migrations, and Redis optionally caches hospital listings. |
| Real-time services | Separate Node.js and Socket.IO processes handle chat and meeting signaling. They verify access through Spring. Spring persists chat messages and meeting attendance. Browsers exchange meeting media peer to peer with WebRTC. |
| MentalBERT | Python 3.12, Flask, Gunicorn, CPU PyTorch, and Transformers serve the pinned model from a read-only cache. Spring submits content for inference and stores private results. |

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

Workspace code loads when its routes open. The meeting directory loads without the WebRTC room or Socket.IO. Those assets load when an eligible meeting room opens. The following bundle comparison was recorded in Task 8.11.1.

| JavaScript size | Before | After |
| --- | ---: | ---: |
| Initial entry, minified | 505.40 kB | 493.83 kB |
| Initial entry, gzip | 159.05 kB | 156.13 kB |
| Total emitted JavaScript, minified | 739.69 kB | 743.12 kB |

The build is below Vite’s existing 500 kB chunk warning threshold. Rollup still reports two misplaced annotation markers in comments from the pinned Zod dependency. It drops those markers and completes the build. The dependency versions are unchanged.

## Full stack with Docker

Use Docker Compose v2 with `!reset` support. The four repositories keep separate Compose projects and share the external `mindful-network`. The full-stack overrides hide the host ports for Spring, MySQL, Redis, and MentalBERT. Vite and the standalone service commands still use their existing local settings.

### Start with Go Task on Kubuntu

Install Go Task with the Node version in `.nvmrc`. This global install leaves the project lockfile untouched. [Go Task installation](https://taskfile.dev/docs/installation)

```sh
nvm use
npm install -g @go-task/cli
task --version
```

Full-stack startup requires Docker and Python 3. Before the first run, set `MINDFUL_HF_MODEL_CACHE` in the NLP checkout’s local `.env` or export it in your shell. Point it to the existing model repository cache directory containing both `snapshots/` and `blobs/`. Set `MINDFUL_UID` and `MINDFUL_GID` to your local numeric user and group IDs so the worker can read the mounted snapshot. The existing Compose configuration mounts that cache read-only and selects the pinned revision.

Set `MYSQL_USER`, `MYSQL_PASSWORD`, `MYSQL_ROOT_PASSWORD`, and a 64-character hexadecimal `JWT_SECRET` in the backend repository’s private `.env`. Set `NLP_SERVICE_ALLOWED_PREDICTIONS` to the exact label list in the NLP README. Set `MINDFUL_HOSPITAL_CACHE_ENABLED=true` to use Redis. The backend development guide covers administrator bootstrap and doctor approval. Keep runtime credentials in private configuration and the model cache outside the build contexts.

From the frontend repository, run the full stack with Go Task.

```sh
task stack:up
task stack:status
task stack:down
```

`stack:up` checks the configuration and pinned cache, creates `mindful-network` if needed, and waits for MentalBERT, the backend project, the real-time project, and Nginx in that order. It prints the local URL, which defaults to **`http://localhost:5173`**. Set `MINDFUL_WEB_PORT` in the frontend’s local `.env` or shell to change the port. Go Task sets the matching real-time browser origin during startup.

Run `task` to list commands, including `stack:build`, `stack:restart`, `stack:logs`, and `stack:test`. Startup builds missing application images and reuses existing ones. After source changes, run `task stack:build` followed by `task stack:up`. The test tasks use each checkout’s existing local toolchain and installed dependencies.

The default checkout paths are the sibling `Final_Project_backend/mindful`, `Mindful-ML/mindful-nlp-service`, and `WebRTC`. Set `MINDFUL_BACKEND_DIR`, `MINDFUL_NLP_DIR`, or `MINDFUL_WEBRTC_DIR` in the shell if yours differ. `MINDFUL_STACK_PROJECT` defaults to `mindful` and prefixes all four Compose project names. Keep that prefix and the same local Compose settings for the stack’s lifecycle. Compose scopes the database and upload volumes to the project name, so the Task stack and a default manual launch use separate data. Stop other copies of the services before starting a stack on the shared network.

### Run a project independently

Each Taskfile supports `task build`, `task up`, `task down`, `task restart`, `task logs`, `task status`, `task test`, and `task config`. Run backend tasks from `Final_Project_backend/mindful`. To use the full-stack port overrides with an individual backend or NLP task, set `MINDFUL_FULL_STACK=1` and reuse the same Compose project name and environment for subsequent commands. The existing manual Compose commands remain available.

| Repository | Manual full-stack command |
| --- | --- |
| MentalBERT | `docker compose -f compose.yaml -f compose.full-stack.yaml up -d --build --wait --wait-timeout 150` |
| Spring Boot | `docker compose -f compose.yaml -f compose.full-stack.yaml --profile backend --profile redis up -d --build --wait` |
| WebRTC | `docker compose build chat` followed by `docker compose up -d --no-build --wait` |
| Frontend | `docker compose up -d --build --wait` |

For manual startup, create the network once with `docker network inspect mindful-network >/dev/null 2>&1 || docker network create mindful-network`. Run the commands in order from the respective Compose directories. For a custom frontend port, set `MINDFUL_BROWSER_ORIGIN` in the WebRTC environment to the matching `http://localhost:<port>`.

The frontend container build sets `VITE_API_BASE_URL=/api`, `VITE_CHAT_PATH=/chat/socket.io`, and `VITE_SIGNALING_PATH=/signaling/socket.io`. These are same-origin browser paths. The service names below resolve on Docker networks.

| Browser path | Docker destination |
| --- | --- |
| `/api/`, `/uploads/` | `backend:8080` |
| `/chat/socket.io/` | `mindful-chat:8001/socket.io/` |
| `/signaling/socket.io/` | `mindful-signaling:8000/socket.io/` |
| Spring inference calls | `nlp:5001/predict`, reachable by Spring |

Only Nginx publishes a host port. The database and Redis stay on the backend project’s private network. Health checks cover each listener and the existing Spring, MySQL, Redis, and NLP readiness probes. Nginx refreshes upstream addresses using Docker DNS. Keep one active service per alias on the shared network.

`task stack:down` stops all four projects in reverse order. For an independently started project, use `task down` or `docker compose down` with the same files, profiles, and project name as startup. These commands preserve the shared network, named volumes, and host model cache.

This configuration is for a loopback deployment. A non-local deployment needs HTTPS/WSS and matching allowed origins. WebRTC media travels between browsers, and some networks require TURN. The Docker setup supplies no TURN relay.

### Reviewer walkthrough

Start the stack with a disposable database and synthetic accounts. Provision an administrator, add a hospital under **Hospitals**, and approve a registered doctor under **Doctor approvals**. Sign in as the doctor, create a community, associate the hospital, and add an availability slot. In a separate patient browser session, join the community, publish a post, run its private analysis, and book the slot. Confirm the appointment as the doctor, exchange a chat message, and join and leave a scheduled community meeting from both sessions.

### Restoration status

The local patient and doctor workflows include authentication, community discovery and discussions, blogs, appointment scheduling and booking, private MentalBERT analysis, chat, and meetings. Wellbeing questionnaires, scoring, and the experimental questionnaire ML services remain deferred. Patient self-service appointment cancellation and meeting editing or cancellation have no supported Spring workflow.

Local verification covers the loopback Docker stack. HTTPS/WSS deployment, TURN and cross-network media, and public-release readiness remain outside that verification. The backend’s historical credential exposure and the real-time dependency advisories are tracked separately in their respective repositories.

## Authentication

Visit `/register` to create a patient or doctor account, then use `/login`. New doctor accounts require administrator approval. Patients land at `/patient`, approved doctors at `/doctor`, and administrators at `/admin`.

The JWT lives in tab-scoped session storage for reloads. Spring validates it through `/api/users/me` before protected content opens. Signing out clears the token and query cache. An expired or rejected session requires another sign-in.

Run `npm test` for the focused auth suite. For live checks, use the backend development guide's isolated synthetic demo setup and run Vite at `http://localhost:5173` with the API URL pointing to Spring. Use fresh synthetic accounts for registration and the approved demo doctor for the professional route.

## Administrator workspace

Use **Doctor approvals** at `/admin/approvals` to approve or reject a pending registration. A submitted decision cannot be repeated. The dashboard and account directory reflect Spring's patient, doctor, and community records. The community directory is read-only, and the profile shows the signed-in administrator's own account.

Use **Hospitals** at `/admin/hospitals` to search, add, or edit hospitals. Doctors can associate new hospitals from their scheduling workspace and then add available slots. Hospital deletion is unavailable in the workspace because the existing endpoint does not handle linked records explicitly.

Normal startup leaves a fresh database free of demo records. Existing hospital and profile records are preserved. The backend's separate opt-in demo profile remains available for testing.

### Rebuild and provision a local administrator once

Run these commands from the frontend checkout in Bash with your usual Compose configuration loaded. They target the existing projects created by `task stack:up`. Set `prefix` to the same value used at startup and adjust `backend_dir` if the backend checkout is elsewhere.

```bash
prefix=${MINDFUL_STACK_PROJECT:-mindful}
backend_dir=../Final_Project_backend/mindful

MINDFUL_FULL_STACK=1 COMPOSE_PROJECT_NAME="$prefix-backend" task -d "$backend_dir" build
COMPOSE_PROJECT_NAME="$prefix-frontend" task build
```

If an active administrator already exists, run regular `up` for those two projects with the same settings and skip provisioning. Otherwise, use a fresh username and email and a unique password with at least 16 characters after trimming and no more than 72 UTF-8 bytes. Enter the password at the hidden prompt.

```bash
read -r -p 'New administrator email: ' admin_email
read -r -p 'New administrator username: ' admin_username
read -r -s -p 'New administrator password: ' admin_password
printf '\n'

MINDFUL_FULL_STACK=1 COMPOSE_PROJECT_NAME="$prefix-backend" \
  MINDFUL_ADMIN_ENABLED=true MINDFUL_ADMIN_EMAIL="$admin_email" \
  MINDFUL_ADMIN_USERNAME="$admin_username" MINDFUL_ADMIN_PASSWORD="$admin_password" \
  task -d "$backend_dir" up
```

After Spring becomes healthy, disable provisioning and clear the runtime settings. Remove any provisioning values from the backend's private `.env` as well. Compose replaces the backend container with the new settings and preserves the database and upload volumes.

```bash
unset admin_email admin_username admin_password
unset MINDFUL_ADMIN_ENABLED MINDFUL_ADMIN_EMAIL MINDFUL_ADMIN_USERNAME MINDFUL_ADMIN_PASSWORD
MINDFUL_FULL_STACK=1 COMPOSE_PROJECT_NAME="$prefix-backend" \
  MINDFUL_ADMIN_ENABLED=false MINDFUL_ADMIN_EMAIL= MINDFUL_ADMIN_USERNAME= MINDFUL_ADMIN_PASSWORD= \
  task -d "$backend_dir" up
COMPOSE_PROJECT_NAME="$prefix-frontend" task up
```

Open **`http://localhost:5173/admin`** using your configured frontend port and sign in with the provisioned account. Keep provisioning disabled on subsequent starts.

If you started the projects independently with their default `task up` commands, rebuild from the frontend checkout with:

```bash
task -d ../Final_Project_backend/mindful build
task -d ../Final_Project_backend/mindful up
task build
task up
```

For one-time provisioning in that mode, use the same prompt and runtime variables shown above and omit the `MINDFUL_FULL_STACK` and `COMPOSE_PROJECT_NAME` assignments. If you originally set either variable, keep its original value when rebuilding and provisioning.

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
