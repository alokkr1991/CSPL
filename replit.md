# CSAT Leaderboard & Management Dashboard

## Overview
A full-stack CSAT (Customer Satisfaction) leaderboard and management dashboard for Customer Support & Training teams. Tracks survey CSATs, email CSATs, DSATs/escalations, calculates ₹100 rewards per valid CSAT, and displays agent rankings.

## Architecture
- **Frontend**: React + Vite + TailwindCSS + Shadcn/ui + Recharts
- **Backend**: Express.js + Node.js
- **Database**: PostgreSQL with Drizzle ORM
- **Routing**: wouter (client-side)

## Key Pages
- `/` — Admin dashboard with KPI cards, chart, table, upload/quick-add/agent management
- `/leaderboard` — Read-only mobile-friendly leaderboard for reps (auto-refreshes every 30s)
- `/display` — TV display mode with auto-scroll for office monitors
- `/viewer` — Password-protected read-only dashboard for stakeholders
- `/ipl` — IPL cricket-themed leaderboard (April campaign): teams as IPL franchises, CSATs as runs, DSATs as wickets, Orange Cap award, match progress as overs, fireworks + player celebration cards on new CSATs

## Data Model
- `agents` table: id, name, photo, team (PHLY, SMB, ETS)
- `scores` table: id, agentId, type (survey/email/escalation), value (0-10 or null), count, date, caseNumber, comment

## Business Rules
- CSAT score 9-10 = valid CSAT (₹100 reward)
- CSAT score 7-8 = Neutral (no reward/deduction)
- CSAT score 0-6 = DSAT (deducts 1 CSAT from the bucket)
- Escalations count as DSATs
- Email CSATs added manually (no score value, just count)

## Key Dependencies
- papaparse (CSV parsing for Salesforce report uploads)
- date-fns (date filtering)
- recharts (charts)
- drizzle-orm + drizzle-zod (database ORM + validation)
- @tanstack/react-query (data fetching)

## API Routes
- `GET /api/agents` — All agents with their scores
- `POST /api/agents` — Create agent
- `PATCH /api/agents/:id` — Update agent
- `DELETE /api/agents/:id` — Delete agent
- `POST /api/scores` — Add single score
- `POST /api/scores/bulk` — Add multiple scores
- `POST /api/upload` — Bulk upload from CSV parse results
- `GET /api/leaderboard` — Pre-calculated leaderboard (used by read-only view)
- `GET /api/recent-csats?since=60000` — Recent CSAT scores with agent info and customer comments (used by IPL celebration cards)

## PWA
- Configured with manifest.json for "Add to Home Screen" on mobile
- Leaderboard page designed as standalone mobile view
