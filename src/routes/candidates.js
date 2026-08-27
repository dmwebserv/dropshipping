import { Router } from "express";
import { getAll, insert, remove } from "../db.js";
import { requireAdminAuth } from "../adminAuth.js";
import { scoreCandidate } from "../scoring.js";

const router = Router();

// Product-research candidates: things you found manually (AliExpress, an
// ad-spy tool, TikTok Creative Center) that you're deciding between —
// scored so comparing several takes seconds instead of gut-feel.
router.get("/", requireAdminAuth, (req, res) => {
  const candidates = getAll("candidates")
    .map((c) => ({ ...c, ...scoreCandidate(c) }))
    .sort((a, b) => b.score - a.score);
  res.json(candidates);
});

router.post("/", requireAdminAuth, (req, res) => {
  const { name, cost, price, supplierSoldCount, supplierRating, supplierUrl, imageUrl } = req.body;
  if (!name || cost == null || price == null) {
    return res.status(400).json({ error: "name, cost and price are required" });
  }
  if (Number(cost) < 0 || Number(price) < 0 || Number.isNaN(Number(cost)) || Number.isNaN(Number(price))) {
    return res.status(400).json({ error: "cost and price must be non-negative numbers" });
  }
  const candidate = insert("candidates", {
    name,
    cost: Number(cost),
    price: Number(price),
    supplierSoldCount: supplierSoldCount != null && supplierSoldCount !== "" ? Number(supplierSoldCount) : 0,
    supplierRating: supplierRating != null && supplierRating !== "" ? Number(supplierRating) : 0,
    supplierUrl: supplierUrl || "",
    imageUrl: imageUrl || "",
  });
  res.status(201).json({ ...candidate, ...scoreCandidate(candidate) });
});

router.delete("/:id", requireAdminAuth, (req, res) => {
  const ok = remove("candidates", req.params.id);
  if (!ok) return res.status(404).json({ error: "Candidate not found" });
  res.status(204).end();
});

export default router;
