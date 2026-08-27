import { Router } from "express";
import { dumpAll } from "../db.js";
import { requireAdminAuth } from "../adminAuth.js";

const router = Router();

// The JSON file in data/db.json is the only copy of your data on most hosts
// (no automatic backups) — this lets you pull a full snapshot any time.
router.get("/", requireAdminAuth, (req, res) => {
  const date = new Date().toISOString().slice(0, 10);
  res.setHeader("Content-Disposition", `attachment; filename="dropshipping-backup-${date}.json"`);
  res.json(dumpAll());
});

export default router;
