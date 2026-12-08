# Mindful — Frontend

![React](https://img.shields.io/badge/React-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-2496ED?style=flat-square&logo=docker&logoColor=white)
![Nginx](https://img.shields.io/badge/Nginx-009639?style=flat-square&logo=nginx&logoColor=white)

## Overview

Mindful is a full-stack mental wellbeing and community platform that connects users with professional communities through digital communication, appointment management, and AI-assisted text analysis.

The frontend is built using React and TypeScript, providing dedicated workspaces for patients, doctors, and administrators. It integrates with a Spring Boot backend, Socket.IO messaging services, WebRTC signaling, and a MentalBERT inference service through authenticated application workflows.

## Core Features

### Patient Workspace

- Personalized dashboard
- Community discovery and membership
- Community posts, blogs, comments, and reactions
- Anonymous content publishing
- Doctor discovery and appointment booking
- Appointment history
- Real-time community messaging
- Community video meetings
- AI-assisted analysis of eligible personal content

### Doctor Workspace

- Professional dashboard
- Doctor profile and ranking
- Community creation and management
- Community membership management
- Hospital affiliations
- Availability scheduling
- Appointment management
- Real-time messaging and video meetings

### Administrator Workspace

- Administrator authentication
- Doctor registration approval
- Account directory
- Community directory
- Administrator dashboard

### User Experience

- Responsive layouts
- Light, dark, and system theme support
- Role-specific navigation
- Form validation
- Loading, empty, and error states
- Route-based lazy loading
- Accessible reusable interface components

## Technology Stack

| Category | Technology |
|---|---|
| UI framework | React |
| Language | TypeScript |
| Build tool | Vite |
| Styling | Tailwind CSS |
| UI components | shadcn/ui |
| Routing | React Router |
| Server state | TanStack Query |
| HTTP client | Axios |
| Form management | React Hook Form |
| Validation | Zod |
| Icons | Lucide |
| Authentication state | React Context |
| Real-time communication | Socket.IO Client |
| Video communication | Native WebRTC APIs |
| Testing | Vitest, React Testing Library |
| Web server | Nginx |
| Containerization | Docker, Docker Compose |
| Task automation | Go Task |

## Application Architecture

```mermaid
flowchart TD
    User["Browser"]
    React["React + TypeScript"]
    Proxy["Nginx Reverse Proxy"]

    User --> React

    React --> Auth["Authentication"]
    React --> Patient["Patient Workspace"]
    React --> Doctor["Doctor Workspace"]
    React --> Admin["Administrator Workspace"]

    Auth --> Proxy
    Patient --> Proxy
    Doctor --> Proxy
    Admin --> Proxy

    Proxy --> Backend["Spring Boot REST API"]
    Proxy --> Chat["Socket.IO Chat"]
    Proxy --> Signaling["WebRTC Signaling"]

    Backend --> NLP["MentalBERT Service"]
```

The frontend uses feature-oriented organization, reusable UI components, typed API contracts, and centralized authentication state.

Nginx serves the production frontend build and proxies API, upload, and Socket.IO traffic to the relevant application services.

## Engineering Highlights

- **Feature-oriented architecture:** Application functionality is organized into independently maintained feature areas.
- **Typed API integration:** TypeScript models and validation support predictable data exchange.
- **Server state management:** TanStack Query handles API queries, caching, and invalidation.
- **Role-based navigation:** Separate patient, doctor, and administrator workspaces.
- **Session management:** JWT-based authentication with session restoration and account-specific state cleanup.
- **Performance optimization:** Lazy-loaded application routes and meeting components.
- **Real-time communication:** Authenticated community messaging and native WebRTC integration.
- **Reverse proxy configuration:** Same-origin application routing through Nginx.
- **Automated testing:** Component and application workflow verification.

## Project Structure

```text
mindful-frontend/
├── src/
│   ├── app/
│   │   ├── layouts/
│   │   └── App.tsx
│   ├── components/
│   └── features/
│       ├── auth/
│       ├── home/
│       ├── patient/
│       ├── doctor/
│       └── admin/
├── scripts/
├── Dockerfile
├── Taskfile.yml
├── package.json
├── package-lock.json
├── vite.config.ts
└── README.md
```

## Getting Started

### Prerequisites

- Git
- Node.js 22
- npm
- Docker Engine
- Docker Compose
- Go Task

### Clone the Repository

```bash
git clone https://github.com/dhane1210/mindful-frontend.git

cd mindful-frontend
```

### Install Dependencies

```bash
npm ci
```

### Environment Configuration

Use the provided environment template to configure the backend API address and application service connections.

For standalone frontend development, the default backend API address is:

```text
http://localhost:8080/api
```

The backend and applicable supporting services must be running for authenticated application workflows.

### Development Server

```bash
npm run dev
```

Default development address:

```text
http://localhost:5173
```

### Production Build

```bash
npm run build
```

## Running with Docker

```bash
task build
task up
task status
```

The containerized frontend uses Nginx for static asset delivery, client-side routing, and reverse proxy integration with the application services.

The default local frontend address is:

```text
http://localhost:5173
```

Start the backend, NLP, and real-time services using their respective repositories.

## Task Commands

| Command | Description |
|---|---|
| `task build` | Build the frontend image |
| `task up` | Start the frontend service |
| `task down` | Stop the frontend service |
| `task restart` | Restart the frontend service |
| `task logs` | Display container logs |
| `task status` | Display container status |
| `task test` | Run frontend verification |

## Testing

Run the automated frontend tests:

```bash
npm test -- --run
```

Run static analysis:

```bash
npm run lint
```

Verify the production build:

```bash
npm run build
```

Tests cover authentication, role-specific navigation, community interactions, appointment workflows, NLP integration, real-time communication, and application state management.

## Privacy and Wellbeing

Mindful's text classifications are informational and are not intended to provide clinical diagnoses.

Authorization and access to private application records are enforced by the backend.

## Related Repositories

| Repository | Description |
|---|---|
| [Mindful Backend](https://github.com/dhane1210/mindful-backend) | Spring Boot REST API and business logic |
| [Mindful Realtime](https://github.com/dhane1210/mindful-realtime) | Socket.IO messaging and WebRTC signaling |
| [Mindful NLP Service](https://github.com/dhane1210/mindful-nlp-service) | MentalBERT text classification |

## Author

**Dhanesha Manorathne**

[GitHub](https://github.com/dhane1210)

Mindful originated as a university final-year development project, combining modern frontend engineering, backend architecture, real-time communication, and machine learning integration.
