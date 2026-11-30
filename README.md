# WorkPulse — Role-Based HR, Leave & Payroll System

Full-stack B2B HRIS built with **Django 5 + DRF + SimpleJWT + Django Channels + Celery + Redis + PostgreSQL + ReportLab** and **React 18 + TypeScript + Tailwind CSS + TanStack Query + Framer Motion**.

## Quick Start (Single Command)

```bash
docker compose up --build
```

- **Frontend UI**: http://localhost:3000
- **Backend API**: http://localhost:8000/api/health/
- **WebSocket**: `ws://localhost:3000/ws/notifications/?token=<jwt>`

### Seeded Demo Accounts (Password: `password123`)

| Role     | Email                   | Capabilities |
| -------- | ----------------------- | ------------ |
| Admin    | `admin@workpulse.io`    | Full org KPIs, Employee onboarding, Payroll Celery batch runs, PDF downloads |
| Manager  | `manager@workpulse.io`  | Team attendance logs, Direct-report leave approvals (atomic deduction) |
| Employee | `employee@workpulse.io` | Live shift Check-In/Out, Leave submission, Personal PDF payslip downloads |

## Running Backend Pytest Suite

```bash
docker compose exec backend pytest
```
