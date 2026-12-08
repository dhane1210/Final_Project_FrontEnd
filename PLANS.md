# Frontend tasks

- **8.1 Discovery** — reviewed the recovered frontend and Spring API contracts.
- **8.2 Foundation** — root-level Vite app, shared API client, query provider, and minimal routing.
- **8.3 Design system** — community-focused public and patient experiences and a structured professional layout, sharing indigo tokens, typography, and theme preferences.
  Production build, lint, browser routing, theme behavior, keyboard disclosure, and token contrast verified.
- **8.4 Authentication** — patient and doctor registration, Spring-validated sessions, and role-protected landing pages.
  Focused auth tests and isolated Spring browser verification cover session restoration, approval feedback, role routing, and logout.
- **8.5 Patient workspace** — community dashboard, read-only profile, appointment and meeting summaries.
  All 14 frontend tests, build, and lint passed. Browser checks against isolated Spring and MySQL verified seeded and fresh patients, the read-only profile, and the doctor route guard.
- **8.6.1 Community discovery and membership** — searchable directory, community details, and patient self-join.
  All 18 frontend tests, build, and lint passed. Isolated Spring and browser checks verified filtering, joining, persistence, dashboard updates, and membership isolation.
- **8.6.2 Community discussion** — posts, nested comments, reactions, anonymous posting, and protected attachments.
  All 24 frontend tests, build, and lint passed. Browser checks against isolated Spring and MySQL covered anonymous ownership, protected image replacement, comments, reactions, deletion, and nonmember access.
- **8.6.3 Community blogs** — article directory, reader, publishing, and author-only deletion. Spring now requires membership or creator access for community blog publication.
  All 30 frontend tests, build, lint, and the backend publishing regression passed. Production browser checks against Spring verified named and anonymous publication, ownership after reload, deletion, and outsider restrictions.
- **8.7.1 Doctor workspace** — read-only professional dashboard and profile, managed communities, and appointment summaries.
  All 35 frontend tests, build, and lint passed. Production browser checks against isolated Spring verified populated and empty doctor workspaces, profile navigation, appointment privacy, and role and account isolation.
- **8.7.2 Doctor community management** — creator-only directory and detail, community creation and deletion, roster removal, and shared discussions and blogs.
  All 42 frontend tests, build, and lint passed. The production browser verified creation, roster removal, blocked and successful deletion, shared posts and blogs, and creator isolation against Spring.
- **8.8.1 Doctor scheduling** — hospital associations, availability creation and removal, and appointment status management.
  All 48 frontend tests, build, and lint passed. Production browser checks against Spring covered hospital changes, slot conflicts, status changes with notes preserved, and access isolation.
- **8.8.2 Patient appointments** — doctor discovery, hospital and slot selection, booking review, and status history.
  All 54 frontend tests, build, and lint passed. Production browser checks against Spring verified pending booking, history, doctor cancellation, released availability, and competing-booking draft retention.
- **8.9.1 Wellbeing assessments** — patient availability page. Questionnaire, scoring, results, and history are deferred.
  All 57 frontend tests, build, and lint passed. The existing Spring integration test verified caller ownership and stored results in disposable MySQL.
- **8.9.2 MentalBERT analysis** — private, author-only analysis for eligible community posts and articles, with saved snapshots and manual retry.
  All 63 frontend tests, build, and lint passed. Production browser checks against isolated Spring, MySQL, and the pinned model verified real predictions, saved results after reload, access isolation, and recovery after an NLP outage.
- **8.10.1 Community chat** — shared patient and doctor chat using the restored standalone Socket.IO service and Spring history.
  All 70 frontend tests, build, and lint passed. Two separate production browser sessions against Spring and disposable MySQL verified bidirectional delivery, history after reload, deduplication, catch-up after a service restart, and revocation while connected.
- **8.10.2 Community meetings** — scheduling, pre-join media preparation, and native WebRTC meetings with Spring attendance and standalone signaling.
  All 79 frontend tests, build, lint, the Spring creation regression, and all 14 real-time service tests passed. Separate production browser sessions using fake devices verified attendance, audio and video reception, peer reconstruction after a signaling restart, departure, membership eviction, device cleanup, and chat delivery alongside signaling.
- **8.11.1 Repository cleanup and bundle optimization** — deferred workspace, preview, and meeting-room code. Untracked the WebRTC dependency tree and local environment file while preserving local copies and the project recovery references.
  Clean Node 22.22.1 installs passed for all three packages. All 79 frontend tests and 14 real-time service tests, frontend build and lint, and the legacy demo build passed. Browser checks verified protected deep links, session restoration, previews, live chat, and on-demand meeting assets. The initial bundle fell below Vite’s 500 kB warning threshold.
- **8.11.2 Docker system integration** — four independent Compose projects share `mindful-network`, with Nginx serving the SPA and proxying REST, protected uploads, and both Socket.IO services.
  All 79 frontend tests, 14 real-time service tests, production build, and lint passed. Seven containers reached healthy status with only Nginx published. Synthetic browser checks covered deep links, authentication, community interactions, protected multipart uploads, appointment confirmation, persisted MentalBERT inference, chat, WebSocket upgrades, and media reception and recovery after signaling recreation. A separate probe verified that Nginx resumed polling after the signaling container received a different Docker IP.
- **8.11.3 Local restoration closure** — all 79 frontend tests passed after a clean install. Production build and lint passed. The initial bundle was 493.83 kB minified with no chunk-size warning.
  The final seven-container walkthrough passed protected deep links, session restoration, community membership and posting, appointment booking and confirmation, saved MentalBERT inference, chat delivery, and authorized meeting attendance and departure. Earlier checks cover protected images, actual WebRTC media, eviction, and proxy recovery.
  Local portfolio restoration is verified. Deferred features and public-release conditions are recorded separately in the frontend README and the backend and real-time security notes.
  Go Task provides standalone commands for each repository and full-stack lifecycle commands from the frontend. Disposable startup and status checks verified all seven services, repeat startup reused the running containers, and startup rejected a missing pinned model cache.
- **8.12 Administrator workspace** — administrator sign-in, doctor approval and rejection, registered account and community directories, profile, and one-time Docker provisioning. Account management is limited to pending doctor decisions.
  All 85 frontend tests, production build, and lint passed. Isolated Docker browser checks verified pending doctor sign-in denial, approval through the admin workspace, approved doctor sign-in, patient and doctor route isolation, and administrator sign-in after bootstrap was disabled.
- **8.13 Static and mock data cleanup** — removed fictional landing content and public previews. Administrators can search, add, and edit hospitals through Spring, and doctors can schedule with the resulting records.
  All 93 frontend tests, production build, and lint passed. An isolated Docker walkthrough verified an empty catalog at startup, hospital creation and editing, doctor availability, patient booking, persisted records after reload, and a real error state when the hospital API was blocked.
