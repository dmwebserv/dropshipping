import { Router } from "express";
import { getById, insert, update } from "../db.js";
import { requireAdminAuth } from "../adminAuth.js";

const router = Router();

// Create a challenger variant to A/B test against a product's Control.
router.post("/products/:productId/variants", requireAdminAuth, (req, res) => {
  const product = getById("products", req.params.productId);
  if (!product) return res.status(404).json({ error: "Product not found" });
  const { name, headline, imageUrl } = req.body;
  if (!name) return res.status(400).json({ error: "name is required" });
  const variant = insert("variants", {
    productId: product.id,
    name,
    headline: headline || product.name,
    imageUrl: imageUrl || product.imageUrl,
    visits: 0,
    conversions: 0,
  });
  res.status(201).json(variant);
});

router.get("/variants/:id", (req, res) => {
  const variant = getById("variants", req.params.id);
  if (!variant) return res.status(404).json({ error: "Variant not found" });
  res.json(variant);
});

// Called by the generated product page on load. Real traffic only — no fabricated numbers.
router.post("/variants/:id/visit", (req, res) => {
  const variant = getById("variants", req.params.id);
  if (!variant) return res.status(404).json({ error: "Variant not found" });
  update("variants", variant.id, { visits: variant.visits + 1 });
  res.status(204).end();
});

export default router;
