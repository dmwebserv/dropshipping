import { Router } from "express";
import Stripe from "stripe";
import { getById, insert, update } from "../db.js";

const router = Router();

function getStripe() {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  return new Stripe(process.env.STRIPE_SECRET_KEY);
}

// items: [{ productId, variantId, qty }]
// Prices are always looked up server-side from the DB — never trust a price from the client.
router.post("/create-session", async (req, res) => {
  const stripe = getStripe();
  if (!stripe) {
    return res.status(500).json({
      error: "Payments aren't configured yet. Add STRIPE_SECRET_KEY to your environment and restart the server.",
    });
  }

  const { items } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "items array is required" });
  }

  const line_items = [];
  const metaItems = [];
  for (const item of items) {
    const product = getById("products", item.productId);
    const variant = getById("variants", item.variantId);
    if (!product || !variant) {
      return res.status(400).json({ error: `Unknown product/variant: ${item.productId}/${item.variantId}` });
    }
    const qty = Math.max(1, Number(item.qty) || 1);
    line_items.push({
      quantity: qty,
      price_data: {
        currency: "usd",
        unit_amount: Math.round(product.price * 100),
        product_data: {
          name: product.name,
          images: product.imageUrl ? [product.imageUrl] : undefined,
        },
      },
    });
    metaItems.push(`${product.id}:${variant.id}:${qty}`);
  }

  const baseUrl = `${req.protocol}://${req.get("host")}`;

  try {
    const session = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items,
      shipping_address_collection: { allowed_countries: ["US", "CA"] },
      success_url: `${baseUrl}/order-confirmed.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/checkout.html`,
      metadata: { items: metaItems.join(",") },
    });
    res.json({ url: session.url });
  } catch (err) {
    res.status(502).json({ error: `Stripe error: ${err.message}` });
  }
});

// Stripe calls this after a successful payment. Mounted with express.raw() in
// server.js (before the global JSON body parser) so the signature can be
// verified against the exact bytes Stripe sent.
export function stripeWebhookHandler(req, res) {
  const stripe = getStripe();
  if (!stripe || !process.env.STRIPE_WEBHOOK_SECRET) {
    return res.status(503).send("Webhook not configured");
  }

  const sig = req.headers["stripe-signature"];
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    return res.status(400).send(`Webhook signature verification failed: ${err.message}`);
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data.object;
    const items = (session.metadata?.items || "")
      .split(",")
      .filter(Boolean)
      .map((s) => {
        const [productId, variantId, qty] = s.split(":");
        return { productId, variantId, qty: Number(qty) };
      });

    const address = session.shipping_details?.address;

    for (const item of items) {
      const product = getById("products", item.productId);
      const variant = getById("variants", item.variantId);
      if (!product || !variant) continue;

      insert("orders", {
        productId: product.id,
        variantId: variant.id,
        qty: item.qty,
        revenue: product.price * item.qty,
        cost: product.cost * item.qty,
        customerEmail: session.customer_details?.email || null,
        shippingAddress: address
          ? {
              name: session.shipping_details?.name || session.customer_details?.name || "",
              line1: address.line1,
              line2: address.line2,
              city: address.city,
              state: address.state,
              postalCode: address.postal_code,
              country: address.country,
            }
          : null,
        stripeSessionId: session.id,
        fulfilled: false,
      });
      update("variants", variant.id, { conversions: variant.conversions + 1 });
    }
  }

  res.json({ received: true });
}

export default router;
