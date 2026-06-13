# 🏟️ Court Booking System

A full-featured court booking platform where customers can browse courts, book
time slots, and pay online — with a complete admin dashboard for managing the
whole venue. Built with **Next.js 14 (App Router)**, **TypeScript**,
**Prisma + SQLite**, **Tailwind CSS**, and **Stripe**.

---

## ✨ Features

### For customers
- **Browse & filter courts** by sport with photos, pricing, ratings & reviews.
- **Real-time availability** calendar — pick a date and see open slots instantly.
- **Multi-slot booking** — book one continuous block of time.
- **Add-ons** — racket rental, coaching, towels, etc. selectable at checkout.
- **Discount codes** — percentage or fixed-amount, with usage limits & expiry.
- **Online card payments** via Stripe Checkout (cards saved for next time).
- **Booking management** — view upcoming & past bookings, cancel (with refund),
  and leave a **star rating + review** after playing.
- **Accounts & auth** — secure sign-up/login with hashed passwords + JWT sessions.

### For admins (`/admin`)
- **Dashboard** — revenue (30-day chart), bookings, upcoming, members at a glance.
- **Courts** — fully configurable: name, sport, photo, hourly price, operating
  hours, slot length, capacity, active/inactive, sort order.
- **Pricing rules** — peak/off-peak/weekend multipliers per court.
- **Bookings** — view, filter by status, and cancel/refund any booking.
- **Blocks** — close a court for maintenance, tournaments, or private events.
- **Add-ons** — create and price extras.
- **Discount codes** — create, toggle, and track usage.
- **Members** — view customers and promote/demote admins.
- **Settings** — venue name, tagline, currency, cancellation & booking windows.

---

## 🚀 Getting started

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env        # then edit values (see below)

# 3. Create the database + seed demo data
npm run db:setup

# 4. Run it
npm run dev                 # http://localhost:3000
```

### Demo accounts (created by the seed)
| Role  | Email                | Password    |
|-------|----------------------|-------------|
| Admin | `admin@courts.test`  | `admin1234` |
| User  | `player@courts.test` | `user1234`  |

---

## 💳 Payments (Stripe)

The app works in two modes:

- **Mock mode (default):** if no Stripe keys are set, checkout is simulated and
  bookings are confirmed instantly — great for demos and local development.
- **Live Stripe mode:** set the keys below in `.env` and the app creates real
  Stripe Checkout sessions, saves cards, and processes refunds on cancellation.

```env
STRIPE_SECRET_KEY="sk_test_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."
```

To receive payment confirmations locally, forward webhooks:

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

> Even without the webhook, the confirmation page reconciles payment status by
> retrieving the Checkout Session directly (handy in local dev).

---

## 🧱 Tech & architecture

```
src/
├─ app/
│  ├─ (public)        Home, courts list, court detail (booking widget)
│  ├─ bookings/       Customer booking list + detail (pay/cancel/review)
│  ├─ admin/          Guarded admin dashboard + management pages
│  └─ api/            REST route handlers (auth, courts, bookings, checkout,
│                     webhooks, admin, discounts, blocks, add-ons, reviews…)
├─ components/        UI + admin components
└─ lib/               prisma, auth (JWT), stripe, pricing, availability, settings
prisma/
├─ schema.prisma      Data model
└─ seed.ts            Demo data
```

Key design choices:
- **Money in cents** everywhere at the payment layer to avoid float errors.
- **Booking creation is transactional** and re-checks for slot conflicts and
  admin blocks to prevent double-booking.
- **Availability** is computed from operating hours, slot length, existing
  bookings, and blocks — with peak pricing applied per slot.
- **SQLite** for zero-config local dev (swap the Prisma datasource for Postgres
  in production by changing `provider` + `DATABASE_URL`).

---

## 📜 Scripts

| Command            | What it does                                  |
|--------------------|-----------------------------------------------|
| `npm run dev`      | Start the dev server                          |
| `npm run build`    | Production build (runs `prisma generate`)     |
| `npm start`        | Start the production server                   |
| `npm run db:setup` | Push schema + seed demo data                  |
| `npm run db:seed`  | Re-seed demo data                             |
| `npm run db:studio`| Open Prisma Studio to inspect the database    |

---

## 🔭 Ideas for next iterations

Memberships/season passes, recurring bookings, waitlists for full slots,
email/SMS confirmations, calendar (.ics) export, team invites & split payments,
loyalty points, and an availability heatmap in the admin dashboard.
