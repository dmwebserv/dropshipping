import { Router } from "express";
import { getAll, getSettings } from "../db.js";
import { compareVariants } from "../stats.js";
import { requireAdminAuth } from "../adminAuth.js";

const router = Router();

// A variant gets flagged once it's burned real spend with nothing to show
// for it — cutting these fast is the single biggest lever on whether this
// pays off, more than any individual product pick.
const MIN_VISITS_FOR_ZERO_CONVERSION_FLAG = 150;
const MIN_SPEND_FOR_LOSS_FLAG = 15;

router.get("/", requireAdminAuth, (req, res) => {
  const products = getAll("products");
  const variants = getAll("variants");
  const orders = getAll("orders");
  const adSpend = getAll("adSpend");
  const settings = getSettings();

  const spendByVariant = {};
  for (const s of adSpend) {
    spendByVariant[s.variantId] = (spendByVariant[s.variantId] || 0) + s.amount;
  }

  const today = new Date().toISOString().slice(0, 10);
  const todaysSpend = adSpend.filter((s) => s.date === today).reduce((sum, s) => sum + s.amount, 0);

  const productRows = products.map((product) => {
    const productVariants = variants.filter((v) => v.productId === product.id);
    const variantRows = productVariants.map((v) => {
      const vOrders = orders.filter((o) => o.variantId === v.id);
      const revenue = vOrders.reduce((s, o) => s + o.revenue, 0);
      const cost = vOrders.reduce((s, o) => s + o.cost, 0);
      const spend = spendByVariant[v.id] || 0;
      const conversionRate = v.visits > 0 ? v.conversions / v.visits : 0;

      const flags = [];
      if (v.visits >= MIN_VISITS_FOR_ZERO_CONVERSION_FLAG && v.conversions === 0) {
        flags.push({ level: "kill", message: `No conversions after ${v.visits} visits` });
      }
      if (spend >= MIN_SPEND_FOR_LOSS_FLAG && spend > revenue) {
        flags.push({ level: "kill", message: "Ad spend has exceeded revenue" });
      }

      return {
        id: v.id,
        name: v.name,
        visits: v.visits,
        conversions: v.conversions,
        conversionRate,
        revenue,
        cost,
        spend,
        profit: revenue - cost - spend,
        roas: spend > 0 ? revenue / spend : null,
        flags,
      };
    });

    const control = productVariants.find((v) => v.name === "Control") || productVariants[0];
    const challengers = productVariants.filter((v) => v.id !== control?.id);
    const tests = control
      ? challengers.map((ch) => ({
          challengerId: ch.id,
          challengerName: ch.name,
          ...compareVariants(
            { visits: control.visits, conversions: control.conversions },
            { visits: ch.visits, conversions: ch.conversions }
          ),
        }))
      : [];

    const totals = variantRows.reduce(
      (acc, v) => ({
        revenue: acc.revenue + v.revenue,
        cost: acc.cost + v.cost,
        spend: acc.spend + v.spend,
        profit: acc.profit + v.profit,
      }),
      { revenue: 0, cost: 0, spend: 0, profit: 0 }
    );

    let budget = null;
    if (product.adBudgetCap != null) {
      const pct = product.adBudgetCap > 0 ? totals.spend / product.adBudgetCap : totals.spend > 0 ? 1 : 0;
      budget = {
        cap: product.adBudgetCap,
        spent: totals.spend,
        pct,
        status: pct >= 1 ? "over" : pct >= 0.8 ? "warning" : "ok",
      };
    }

    return {
      id: product.id,
      name: product.name,
      price: product.price,
      cost: product.cost,
      adBudgetCap: product.adBudgetCap ?? null,
      marginPct: product.price > 0 ? (product.price - product.cost) / product.price : 0,
      variants: variantRows,
      tests,
      totals,
      budget,
    };
  });

  const grand = productRows.reduce(
    (acc, p) => ({
      revenue: acc.revenue + p.totals.revenue,
      cost: acc.cost + p.totals.cost,
      spend: acc.spend + p.totals.spend,
      profit: acc.profit + p.totals.profit,
    }),
    { revenue: 0, cost: 0, spend: 0, profit: 0 }
  );

  res.json({
    products: productRows,
    totals: grand,
    spending: {
      today: todaysSpend,
      dailyBudget: settings.dailyAdBudget,
      overDailyBudget: settings.dailyAdBudget != null && todaysSpend > settings.dailyAdBudget,
    },
    config: {
      stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
      webhookConfigured: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
    },
  });
});

export default router;
