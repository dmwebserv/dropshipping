# Dropship Starter Kit

A minimal, self-hosted MVP for starting an AliExpress/Temu-style dropshipping
store: a product-page generator, a storefront + checkout with real Stripe
payments, and a dashboard that tracks margin, ad spend, fulfillment, and A/B
tests between page variants.

Plain Express + a JSON file as the database, so there's no infra to stand up
besides hosting. Good enough to actually take live orders at small scale; not
enterprise infrastructure.

## What's here

- **Product-page generator** (`src/productPage.js`) — give it a product
  (name, cost, price, description, image, reviews) and it renders a real
  product page: price/discount badge, star rating, benefit bullets pulled
  from your description, real customer reviews, and an honest "N sold so
  far" count pulled from actual order data. No fabricated urgency timers or
  invented social proof — if you want scarcity messaging, make it true.
- **Storefront + checkout** (`public/storefront.html`, `public/checkout.html`) —
  a product grid, a client-side cart (localStorage), and checkout via
  **Stripe Checkout** (real card payments, collects shipping address and
  email for you). Requires a Stripe account — see below.
- **Order fulfillment view** (in `/admin.html`) — every paid order shows up
  with the customer's shipping address so you know what to buy from your
  supplier and where to send it, plus a checkbox to mark it fulfilled.
- **Dashboard** (`public/admin.html`) — add products, log ad spend per
  variant, and see revenue, COGS, spend, ROAS and profit per product and
  per variant. Includes a two-proportion z-test (`src/stats.js`) that tells
  you when a challenger variant has actually beaten your control, instead
  of eyeballing small numbers.
- **Admin auth** — the whole `/admin.html` dashboard and every
  sales/product-management API route is locked behind HTTP Basic Auth
  (`ADMIN_USER` / `ADMIN_PASSWORD`). The storefront, product pages, and
  checkout stay public, as they need to.

## Setting up tonight

### 1. Install and set env vars

```bash
npm install
cp .env.example .env
```

Fill in `.env`:
- `ADMIN_USER` / `ADMIN_PASSWORD` — pick anything. Without these the admin
  dashboard refuses to load at all (fails closed, not open).
- `STRIPE_SECRET_KEY` — from https://dashboard.stripe.com/apikeys. If you
  don't have a Stripe account yet, sign up — it's normally a 10-minute
  form. You can start testing with the `sk_test_...` key immediately, even
  before Stripe finishes verifying your business for live payouts.
- `STRIPE_WEBHOOK_SECRET` — see step 3.

### 2. Add your first product and run it locally

```bash
npm start
```

Open `http://localhost:3000/admin.html`, log in with your `ADMIN_USER`/
`ADMIN_PASSWORD`, and add a product: name, your cost, your selling price,
a description, and an image URL (the image straight from the AliExpress/
Temu listing works fine to start). It generates a real product page
immediately at `/p/<id>`.

### 3. Wire up the Stripe webhook

Real orders are recorded when Stripe confirms payment, via a webhook — not
when the customer clicks "buy," so a browser closing mid-checkout can't
create a fake order.

- **Local testing:** install the [Stripe CLI](https://stripe.com/docs/stripe-cli),
  then run `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
  It prints a `whsec_...` value — put that in `STRIPE_WEBHOOK_SECRET`.
- **Once deployed:** in the Stripe dashboard, Developers → Webhooks → Add
  endpoint, URL = `https://<your-deployed-url>/api/stripe/webhook`, event =
  `checkout.session.completed`. Copy its signing secret into
  `STRIPE_WEBHOOK_SECRET` on your host.

Test the whole loop with a [Stripe test card](https://stripe.com/docs/testing)
(`4242 4242 4242 4242`, any future date/CVC) before you switch to your live
key.

### 4. Deploy so you have a public URL to advertise

This needs a host that runs a persistent Node process (not a static host) and
ideally persists `data/db.json` across deploys — **Railway** or **Fly.io**
are the easiest fits (both support attaching a small persistent volume);
Render works too but its free tier's disk is wiped on every redeploy, so
you'd lose orders if you push a code change.

Quick path with Railway:
1. New Project → Deploy from GitHub repo → this repo.
2. Add a Volume, mount it at `/app/data` (this is where `db.json` lives).
3. Add the same environment variables from your `.env` (`ADMIN_USER`,
   `ADMIN_PASSWORD`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`).
4. Deploy. Railway gives you a public URL like
   `https://your-app.up.railway.app`.
5. Go back to Stripe's webhook settings and point it at that URL (step 3).

Once that's live, `https://your-app.up.railway.app/p/<productId>?v=<variantId>`
is the link you put in your TikTok/Meta ad.

### 5. Add products and start advertising

- Find a product on AliExpress/CJdropshipping/Zendrop/Temu with real margin
  room, add it via `/admin.html`.
- Add a challenger variant (different headline/image) if you want to A/B
  test ad angles — see below.
- Run ads pointing at the specific variant URL, log what you spend on each
  variant in the "Log ad spend" form so the dashboard can compute real ROAS
  and profit, not just revenue.
- Check `/admin.html` each day for unfulfilled orders — that's your to-buy
  and to-ship list.

## How the A/B test works

Every product gets an implicit **Control** variant on creation. Add a
**challenger** variant from the admin dashboard with a different headline
and/or image, then split traffic between the two page URLs
(`/p/:id?v=<controlId>` vs `/p/:id?v=<challengerId>`) in your ads. Each page
view records a visit; each completed checkout records a conversion. Once
both variants have 30+ visits, the dashboard runs a two-proportion z-test
and tells you whether one variant is a statistically significant winner —
not just "which number is bigger today."

## What this doesn't do (on purpose)

- **No supplier integration.** You still pick the product yourself and
  handle fulfillment by hand (buy it from the supplier, ship to the address
  shown in the orders table) — or wire up a supplier API later.
- **No ad platform integration.** Ad spend here is something *you* log
  manually — this doesn't launch or manage TikTok/Meta campaigns.
- **No business/legal setup.** Sales tax, a business entity, and a returns
  policy are on you — Stripe will ask for identity/business details before
  it lets you receive live payouts.
- **Thin margins are still thin margins.** This tooling makes iteration
  faster; it doesn't change the underlying economics of dropshipping
  (supplier cost + ad spend + returns/chargebacks vs. sale price).
