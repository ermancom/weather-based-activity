# Weather Activity Planner

A full-stack web application that accepts a city name and ranks the desirability of four activities — **Skiing**, **Surfing**, **Outdoor Sightseeing**, and **Indoor Sightseeing** — over the next 7 days, based on live weather data from the [Open-Meteo API](https://open-meteo.com/).

Built with **React**, **Node.js**, **TypeScript**, and **GraphQL** as part of a Lead Developer interview assignment.

---

![App Screenshot](docs/screenshot.png)

---

## Getting Started

### Prerequisites

- Node.js >= 18
- npm >= 9

### Installation

```bash
# Install all workspace dependencies from the root
npm install
```

### Environment Setup

```bash
# Backend
cp backend/.env-example backend/.env

# Frontend
cp frontend/.env.example frontend/.env
```

> The default values in both `.env.example` files work out of the box for local development. No API keys are required — Open-Meteo is a free, open API.

### Running the App

```bash
# Start both backend and frontend concurrently
npm run all
```

| Service  | URL                           |
|----------|-------------------------------|
| Backend  | http://localhost:4000/graphql |
| Frontend | http://localhost:5173         |

---

## Architecture Overview

The project is a **monorepo** with three workspaces:

```
weather-based-activity/
├── backend/     # Apollo Server + Express (GraphQL API)
├── frontend/    # React + Vite (UI)
└── shared/      # Shared TypeScript types (consumed by both)
```

### Why a monorepo with a shared package?

The `shared` package is the single source of truth for domain types (`ScoreResult`, `CityForecast`, `RankTier`). This eliminates type drift between client and server — a common source of bugs in full-stack TypeScript projects — without requiring a code generation step.

---

### Backend

```
backend/src/
├── modules/
│   └── activity/
│       ├── schema/          # GraphQL type definitions
│       ├── resolvers/       # GraphQL resolvers (thin layer, no business logic)
│       └── services/
│           ├── weather/     # Weather data fetching & caching
│           └── scores/      # Scoring algorithms (one file per activity)
├── core/
│   ├── cache/               # ICacheProvider interface + MemoryCacheProvider
│   ├── error/               # Custom AppError hierarchy + GraphQL error formatter
│   ├── plugins/             # Apollo logging plugin
│   └── utils/               # ILogger interface + factory
└── types/                   # Backend-specific type re-exports
```

#### Feature-Domain Structure

The `modules/activity` folder is intentionally scoped to a domain, not a technical layer. This means that when a new scoring domain is needed in the future (e.g. `accommodation`, `dining`), it can be added as a parallel module without touching existing code.

#### Weather Provider — Open for Extension

```
IWeatherProvider (interface)
    └── OpenMeteoWeatherProvider   ← current implementation
    └── CachedWeatherProvider      ← decorator: adds caching transparently
```

`WeatherService` depends on `IWeatherProvider`, not on a concrete class. If the data source changes (e.g. a paid weather API), a new provider is plugged in without modifying any consumer. `CachedWeatherProvider` uses the **Decorator pattern** — it wraps any provider and adds caching, keeping caching concerns out of the core fetching logic.

#### Cache — Ready for Redis

```
ICacheProvider (interface)
    └── MemoryCacheProvider   ← current implementation (in-process, TTL-based)
```

The cache layer is abstracted behind `ICacheProvider`. The current in-memory implementation is suitable for a single instance. When the application scales horizontally (multiple containers in a cluster), swapping to a `RedisCacheProvider` requires implementing the same two-method interface (`get` / `set`) — no changes anywhere else in the codebase.

#### Logger — Ready for Any Log Provider

```
ILogger (interface)
    └── Logger (internal class)   ← returned by createLogger() factory
```

`createLogger(namespace)` returns an `ILogger`, hiding the concrete implementation. Switching to a structured logging library (Pino, Winston) or a cloud log sink (Datadog, CloudWatch) means writing a new class that implements `ILogger` — the rest of the system is unaffected.

#### Global Exception Handling

`AppError` is a custom error hierarchy (`NotFoundError`, `ValidationError`, `ExternalServiceError`) built on top of `GraphQLError`. The `formatError` hook in Apollo Server ensures:
- Expected errors (validation, not found) are surfaced to the client with their original message.
- Unexpected internal errors are masked with a generic `INTERNAL_SERVER_ERROR` message to prevent leaking stack traces, while the full error is logged server-side.

#### GraphQL Performance Logging

An Apollo Server plugin logs every operation name and execution duration in milliseconds. This makes it straightforward to identify slow queries without adding an external APM tool at this stage.

---

### Frontend

```
frontend/src/
├── api/                  # Apollo Client setup
├── components/           # Shared UI components (ErrorBoundary)
└── features/
    └── dashboard/
        ├── api/          # GraphQL query definitions
        ├── components/   # ActivityCard
        └── hooks/        # useActivityDashboard (business logic decoupled from UI)
```

**CSS Modules** were chosen over a utility-first framework (e.g. Tailwind) to keep style encapsulation strict and avoid leaking class names across component boundaries.

**`useActivityDashboard`** is a custom hook that owns all data-fetching and state logic, keeping `Dashboard.tsx` a pure presentation component. This makes the hook independently testable without rendering any UI.

---

## Scoring Algorithms

All scores are in the range **0–100** and resolve to one of five tiers:

| Score  | Tier                 | Color       |
|--------|----------------------|-------------|
| 81–100 | Strongly Recommended | Green       |
| 61–80  | Recommended          | Light Green |
| 41–60  | Inconsistent         | Yellow      |
| 21–40  | Risky                | Orange      |
| 0–20   | Unrecommended        | Gray        |

Each activity score is accompanied by a human-readable `summary` generated server-side to explain the reasoning behind the score.

### Skiing

| Condition | Effect |
|-----------|--------|
| maxTemp > 5°C | Hard blocker → score 0 |
| Fog (WMO 45, 48) or Storm (95, 96, 99) | Hard blocker → score 0 |
| No snowfall while maxTemp > 0°C | Hard blocker → score 0 |
| Base | 50 |
| Ideal temp (−6°C to 0°C) | +20 |
| Snowfall ≥ 5cm | +20 (≥ 0cm → +10) |
| Clear sky (WMO 0, 1) | +10 |

### Surfing

| Condition | Effect |
|-----------|--------|
| maxTemp < 5°C | Hard blocker → score 0 |
| windSpeed > 50 km/h | Hard blocker → score 0 |
| Base | 30 |
| Ideal wind (15–30 km/h) | +50 |
| Strong wind (30–50 km/h) | +30 |
| Calm wind (0–15 km/h) | +10 |

### Outdoor Sightseeing

| Condition | Effect |
|-----------|--------|
| precipitation > 5mm | Hard blocker → score 0 |
| maxTemp > 38°C or < 0°C | Hard blocker → score 0 |
| Base | 40 |
| No precipitation | +30 |
| Ideal temp (18–26°C) | +30 |
| Acceptable temp (10–17°C or 27–35°C) | +15 |

### Indoor Sightseeing

Indoor activities are mostly weather-immune — the algorithm inverts the logic:

| Condition | Effect |
|-----------|--------|
| Base | 70 |
| Bad weather (rain > 2mm, temp < 5°C, or temp > 30°C) | +30 |
| Perfect outdoor weather (18–25°C, no rain) | −20 |

---

## AI Usage

This project was built using **Claude** (Anthropic) as the primary AI assistant throughout the development process.

> For a detailed breakdown of how I directed AI at each step — including the reasoning behind each prompt — see [docs/ai-prompts.md](docs/ai-prompts.md).

### What AI did

- Generated boilerplate: Apollo Server setup, Express integration, tsconfig, monorepo workspace configuration
- Implemented the scoring functions based on the threshold rules and algorithm logic I designed
- Wrote the Vitest unit test suite for the four scoring algorithms
- Implemented the cache infrastructure (`ICacheProvider`, `MemoryCacheProvider`)
- Generated the initial Dashboard component and CSS Module styling
- Assisted with the `ILogger` interface refactor and the Decorator pattern for `CachedWeatherProvider`

### What I directed

Every architectural decision was mine. Specifically:

- The feature-domain folder structure (`modules/activity/...`) — chosen for long-term extensibility, not convention
- The `IWeatherProvider` abstraction and the Decorator pattern for caching — to ensure provider swappability
- The `ICacheProvider` interface — anticipating future Redis migration for horizontal scaling
- The `ILogger` interface + factory — to avoid coupling consumers to a concrete logging library
- All scoring rules, thresholds, hard blockers, and tier definitions
- The decision to use a `shared` workspace for type safety across client/server without codegen
- Prioritisation of what to build vs. omit given the time constraint

AI was used as an implementation accelerator. I reviewed and often revised the output — for example, requesting that scoring functions be refactored to use named constants (removing magic numbers) and arrow functions for consistency.

---

## Omissions & Trade-offs

### What was omitted and why

| Omission | Reason |
|----------|--------|
| Frontend unit tests | `useActivityDashboard` is the logical candidate; however, mocking Apollo Client adds significant boilerplate for limited signal in this context. The backend scoring tests already demonstrate testability of the core business logic. |
| Rate limiting (backend) | Not needed for a single-client demo. In production, `express-rate-limit` would be added at the Express layer. In a horizontally scaled environment (multiple containers), a Redis-backed rate limiter (e.g. `rate-limit-redis`) would be used instead to share state across instances — which pairs naturally with the `RedisCacheProvider` already anticipated in the cache architecture. |
| Input validation (city name) | Basic empty-string validation exists on the frontend. Server-side, Open-Meteo returns a clear error for unrecognised city names, which is caught by the `ExternalServiceError` handler and surfaced to the client. |
| Country code disambiguation | The GraphQL schema accepts only `city` to match the brief. In production, adding `countryCode` would resolve ambiguity (e.g. Paris, France vs. Paris, Texas) with no structural changes required. |
| Persistent caching (Redis) | The current `MemoryCacheProvider` does not survive restarts and is not shared across instances. `ICacheProvider` is ready — a `RedisCacheProvider` implementation is the only addition needed. |
| Production build / Docker | Out of scope for the assignment, but the separation of `dev` / `build` / `start` scripts in both workspaces means a Dockerfile per service is straightforward. |

### Shortcuts taken and how they would be fixed

**Apollo Client URL is build-time only** — `VITE_API_URL` is injected at build time by Vite, meaning a URL change requires a rebuild. In a production setup, a runtime config endpoint (`/config.json` served by the backend) or a reverse proxy (Nginx routing `/graphql` to the API) would eliminate this constraint.

**In-memory cache is per-process** — running multiple backend instances means each has its own cache. As noted above, `RedisCacheProvider` resolves this.

**No authentication** — the API is open. In production, an authentication layer (JWT middleware on Express, propagated through Apollo context) would be added before exposing this publicly.
