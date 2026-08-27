import { Router } from "express";
import { getAll, getById, insert, update } from "../db.js";
import { requireAdminAuth } from "../adminAuth.js";

const router = Router();

router.get("/", requireAdminAuth, (req, res) => {
  const orders = getAll("orders")
    .map((o) => {
      const product = getById("products", o.productId);
      const variant = getById("variants", o.variantId);
      return { ...o, productName: product?.name || "Unknown", variantName: variant?.name || "" };
    })
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(orders);
});

// Bookkeeping export — every order with its shipping/customer details, as CSV.
router.get("/export.csv", requireAdminAuth, (req, res) => {
  const orders = getAll("orders")
    .map((o) => {
      const product = getById("products", o.productId);
      const variant = getById("variants", o.variantId);
      return { ...o, productName: product?.name || "Unknown", variantName: variant?.name || "" };
    })
    .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));

  const headers = [
    "Date", "Product", "Variant", "Qty", "Revenue", "Cost", "CustomerEmail",
    "ShipName", "ShipLine1", "ShipLine2", "ShipCity", "ShipState", "ShipPostalCode", "ShipCountry",
    "Fulfilled", "StripeSessionId",
  ];
  const rows = orders.map((o) => [
    o.createdAt,
    o.productName,
    o.variantName,
    o.qty,
    o.revenue,
    o.cost,
    o.customerEmail || "",
    o.shippingAddress?.name || "",
    o.shippingAddress?.line1 || "",
    o.shippingAddress?.line2 || "",
    o.shippingAddress?.city || "",
    o.shippingAddress?.state || "",
    o.shippingAddress?.postalCode || "",
    o.shippingAddress?.country || "",
    o.fulfilled ? "yes" : "no",
    o.stripeSessionId || "",
  ]);

  const csvEscape = (v) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [headers, ...rows].map((r) => r.map(csvEscape).join(",")).join("\n");

  const date = new Date().toISOString().slice(0, 10);
  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", `attachment; filename="orders-${date}.csv"`);
  res.send(csv);
});

// Manual/test order entry for the admin — real customer orders are created by
// the Stripe webhook (see src/routes/checkout.js) once a payment succeeds.
router.post("/", requireAdminAuth, (req, res) => {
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
      shippingAddress: null,
      fulfilled: false,
    });
    update("variants", variant.id, { conversions: variant.conversions + 1 });
    createdOrders.push(order);
  }

  res.status(201).json({ orders: createdOrders });
});

router.patch("/:id", requireAdminAuth, (req, res) => {
  const order = getById("orders", req.params.id);
  if (!order) return res.status(404).json({ error: "Order not found" });
  const patch = {};
  if (typeof req.body.fulfilled === "boolean") patch.fulfilled = req.body.fulfilled;
  res.json(update("orders", req.params.id, patch));
});

export default router;
