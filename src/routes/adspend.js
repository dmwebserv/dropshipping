import { Router } from "express";
import { getAll, getById, insert } from "../db.js";
import { requireAdminAuth } from "../adminAuth.js";

const router = Router();

router.get("/", requireAdminAuth, (req, res) => {
  res.json(getAll("adSpend"));
});

router.post("/", requireAdminAuth, (req, res) => {
  const { variantId, date, amount, source } = req.body;
  const variant = getById("variants", variantId);
  if (!variant) return res.status(400).json({ error: "Unknown variantId" });
  if (amount == null || Number.isNaN(Number(amount))) {
    return res.status(400).json({ error: "amount is required" });
  }
  const entry = insert("adSpend", {
    variantId,
    date: date || new Date().toISOString().slice(0, 10),
    amount: Number(amount),
    source: source || "other",
  });
  res.status(201).json(entry);
});

export default router;
