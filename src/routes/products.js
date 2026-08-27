import { Router } from "express";
import { getAll, getById, insert, update, remove, query } from "../db.js";
import { requireAdminAuth } from "../adminAuth.js";

const router = Router();

router.get("/", (req, res) => {
  const products = getAll("products").map((p) => ({
    ...p,
    variants: query("variants", (v) => v.productId === p.id),
  }));
  res.json(products);
});

router.get("/:id", (req, res) => {
  const product = getById("products", req.params.id);
  if (!product) return res.status(404).json({ error: "Product not found" });
  const variants = query("variants", (v) => v.productId === product.id);
  res.json({ ...product, variants });
});

router.post("/", requireAdminAuth, (req, res) => {
  const { name, cost, price, compareAtPrice, adBudgetCap, description, imageUrl, supplierUrl, reviews } = req.body;
  if (!name || cost == null || price == null) {
    return res.status(400).json({ error: "name, cost and price are required" });
  }
  if (Number(cost) < 0 || Number(price) < 0 || Number.isNaN(Number(cost)) || Number.isNaN(Number(price))) {
    return res.status(400).json({ error: "cost and price must be non-negative numbers" });
  }
  const product = insert("products", {
    name,
    cost: Number(cost),
    price: Number(price),
    compareAtPrice: compareAtPrice != null && compareAtPrice !== "" ? Number(compareAtPrice) : null,
    adBudgetCap: adBudgetCap != null && adBudgetCap !== "" ? Number(adBudgetCap) : null,
    description: description || "",
    imageUrl: imageUrl || "",
    supplierUrl: supplierUrl || "",
    reviews: reviews || [],
  });

  // Every product starts with an implicit "Control" variant using its own defaults,
  // so you always have a baseline to A/B test challenger variants against.
  const control = insert("variants", {
    productId: product.id,
    name: "Control",
    headline: product.name,
    imageUrl: product.imageUrl,
    visits: 0,
    conversions: 0,
  });

  res.status(201).json({ ...product, variants: [control] });
});

router.put("/:id", requireAdminAuth, (req, res) => {
  const product = getById("products", req.params.id);
  if (!product) return res.status(404).json({ error: "Product not found" });
  const patch = { ...req.body };
  ["cost", "price", "compareAtPrice", "adBudgetCap"].forEach((k) => {
    if (patch[k] === "") patch[k] = null;
    else if (patch[k] != null) patch[k] = Number(patch[k]);
  });
  if (patch.cost < 0 || patch.price < 0) {
    return res.status(400).json({ error: "cost and price must be non-negative numbers" });
  }
  const updated = update("products", req.params.id, patch);
  res.json(updated);
});

router.delete("/:id", requireAdminAuth, (req, res) => {
  const ok = remove("products", req.params.id);
  if (!ok) return res.status(404).json({ error: "Product not found" });
  query("variants", (v) => v.productId === req.params.id).forEach((v) => remove("variants", v.id));
  res.status(204).end();
});

export default router;
