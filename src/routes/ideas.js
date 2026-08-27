import { Router } from "express";
import { getAll, insert, remove } from "../db.js";
import { requireAdminAuth } from "../adminAuth.js";

const router = Router();

// Trend ideas — qualitative leads (from web research, TikTok Creative
// Center, wherever) with no hard numbers yet. Deliberately separate from
// "candidates" (src/routes/candidates.js), which need real cost/price/sold
// count/rating from an actual supplier listing to be scored. This is just
// a shortlist of things worth going and finding that listing for.
router.get("/", requireAdminAuth, (req, res) => {
  const ideas = getAll("ideas").sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json(ideas);
});

router.post("/", requireAdminAuth, (req, res) => {
  const { name, category, note, sourceUrl } = req.body;
  if (!name) return res.status(400).json({ error: "name is required" });
  const idea = insert("ideas", {
    name,
    category: category || "",
    note: note || "",
    sourceUrl: sourceUrl || "",
  });
  res.status(201).json(idea);
});

router.delete("/:id", requireAdminAuth, (req, res) => {
  const ok = remove("ideas", req.params.id);
  if (!ok) return res.status(404).json({ error: "Idea not found" });
  res.status(204).end();
});

export default router;
