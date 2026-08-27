# Dropship Starter Kit

A minimal, self-hosted MVP for starting an AliExpress/Temu-style dropshipping
store: a product-page generator, a storefront + checkout, and a dashboard
that tracks margin, ad spend, and A/B tests between page variants.

No external services, no API keys, no build step — plain Express + a JSON
file as the database. Good enough to validate an idea; not production
infrastructure.

## What's here

- **Product-page generator** (`src/productPage.js`) — give it a product
  (name, cost, price, description, image, reviews) and it renders a real
  product page: price/discount badge, star rating, benefit bullets pulled
  from your description, real customer reviews, and an honest "N sold so
  far" count pulled from actual order data. No fabricated urgency timers or
  invented social proof — if you want scarcity messaging, make it true.
- **Storefront + checkout** (`public/storefront.html`, `public/checkout.html`) —
  a product grid, a client-side cart (localStorage), and a checkout flow
  that records orders. **Checkout is a stub**: it logs the order for
  analytics but does not charge a card. Wire in Stripe/PayPal inside
  `src/routes/orders.js` before taking real payments.
- **Dashboard** (`public/admin.html`) — add products, log ad spend per
  variant, and see revenue, COGS, spend, ROAS and profit per product and
  per variant. Includes a two-proportion z-test (`src/stats.js`) that tells
  you when a challenger variant has actually beaten your control, instead
  of eyeballing small numbers.

## Running it

```bash
npm install
npm run seed   # optional: adds one demo product with sample traffic/orders
npm start
```

Then open:
- `http://localhost:3000/storefront.html` — the customer-facing store
- `http://localhost:3000/admin.html` — add products, log spend, see the dashboard
- `http://localhost:3000/p/<productId>?v=<variantId>` — a generated product page directly

Data lives in `data/db.json` (gitignored). Delete it to reset.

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

This is the scaffolding, not a business:

- **No real payment processing.** You need a Stripe/PayPal account and to
  actually integrate it before you can take money.
- **No supplier integration.** You still have to pick a product on
  AliExpress/CJdropshipping/Zendrop/etc., manually enter it here, and
  handle order fulfillment yourself (or wire up a supplier API).
- **No ad platform integration.** Ad spend here is something *you* log
  manually — this doesn't launch or manage TikTok/Meta campaigns.
- **No business/legal setup.** Sales tax, a business entity, returns
  policy, and payment-processor compliance are on you before you take real
  customers' money.
- **Thin margins are still thin margins.** This tooling makes iteration
  faster; it doesn't change the underlying economics of dropshipping
  (supplier cost + ad spend + returns/chargebacks vs. sale price).
