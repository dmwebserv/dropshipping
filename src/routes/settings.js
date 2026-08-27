import { Router } from "express";
import { getSettings, updateSettings } from "../db.js";
import { requireAdminAuth } from "../adminAuth.js";

const router = Router();

router.get("/", requireAdminAuth, (req, res) => {
  res.json(getSettings());
});

router.put("/", requireAdminAuth, (req, res) => {
  const patch = {};
  if (req.body.dailyAdBudget === null || req.body.dailyAdBudget === "") {
    patch.dailyAdBudget = null;
  } else if (req.body.dailyAdBudget != null) {
    const n = Number(req.body.dailyAdBudget);
    if (Number.isNaN(n) || n < 0) {
      return res.status(400).json({ error: "dailyAdBudget must be a non-negative number" });
    }
    patch.dailyAdBudget = n;
  }
  res.json(updateSettings(patch));
});

export default router;
