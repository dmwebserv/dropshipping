import { Router } from "express";
import { getAll, getById, insert, update } from "../db.js";

const router = Router();

router.get("/", (req, res) => {
  res.json(getAll("orders"));
});

// items: [{ productId, variantId, qty }]
// This is a checkout STUB: it records the order for analytics but does not
// move real money. Wire in Stripe/PayPal here before taking live orders.
router.post("/", (req, res) => {
  const { items, customerEmail } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "items array is required" });
  }

  const createdOrders = [];
  for (const item of items) {
    const product = getById("products", item.productId);
    const variant = getById("variants", item.variantId);
    if (!product || !variant) {
      return res.status(400).json({ error: `Unknown product/variant: ${item.productId}/${item.variantId}` });
    }
    const qty = Number(item.qty) || 1;
    const order = insert("orders", {
      productId: product.id,
      variantId: variant.id,
      qty,
      revenue: product.price * qty,
      cost: product.cost * qty,
      customerEmail: customerEmail || null,
    });
    update("variants", variant.id, { conversions: variant.conversions + 1 });
    createdOrders.push(order);
  }

  res.status(201).json({ orders: createdOrders });
});

export default router;
