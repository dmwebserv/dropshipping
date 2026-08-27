import "./src/env.js";

import express from "express";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { getById, query } from "./src/db.js";
import { generateProductPageHTML } from "./src/productPage.js";
import { requireAdminAuth } from "./src/adminAuth.js";
import productsRouter from "./src/routes/products.js";
import variantsRouter from "./src/routes/variants.js";
import ordersRouter from "./src/routes/orders.js";
import adSpendRouter from "./src/routes/adspend.js";
import dashboardRouter from "./src/routes/dashboard.js";
import checkoutRouter, { stripeWebhookHandler } from "./src/routes/checkout.js";
import backupRouter from "./src/routes/backup.js";
import candidatesRouter from "./src/routes/candidates.js";
import settingsRouter from "./src/routes/settings.js";
import ideasRouter from "./src/routes/ideas.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();

// Stripe needs the raw request body to verify its signature, so this is
// registered before the global JSON body parser below.
app.post("/api/stripe/webhook", express.raw({ type: "application/json" }), stripeWebhookHandler);

app.use(express.json());

// The admin dashboard is static, but it's also where all the sensitive stuff
// lives (sales data, product management) — gate it before express.static serves it.
app.use(["/admin.html", "/admin.js"], requireAdminAuth);
app.use(express.static(join(__dirname, "public")));

app.use("/api/products", productsRouter);
app.use("/api", variantsRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/adspend", adSpendRouter);
app.use("/api/dashboard", dashboardRouter);
app.use("/api/checkout", checkoutRouter);
app.use("/api/backup", backupRouter);
app.use("/api/candidates", candidatesRouter);
app.use("/api/settings", settingsRouter);
app.use("/api/ideas", ideasRouter);

// Health check for hosting platforms (Railway/Fly/Render all probe something).
app.get("/health", (req, res) => res.status(200).send("ok"));

app.get("/", (req, res) => res.redirect("/storefront.html"));

// The product-page generator in action: GET /p/:productId?v=<variantId>
app.get("/p/:productId", (req, res) => {
  const product = getById("products", req.params.productId);
  if (!product) return res.status(404).send("Product not found");

  const variants = query("variants", (v) => v.productId === product.id);
  const variant = (req.query.v && variants.find((v) => v.id === req.query.v)) ||
    variants.find((v) => v.name === "Control") ||
    variants[0];

  if (!variant) return res.status(404).send("No variant configured for this product yet");

  res.send(generateProductPageHTML(product, variant));
});

app.use((req, res) => res.status(404).send("Not found"));

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Dropship starter kit running at http://localhost:${PORT}`);
  console.log(`  Storefront: http://localhost:${PORT}/storefront.html`);
  console.log(`  Admin:      http://localhost:${PORT}/admin.html`);
  if (!process.env.ADMIN_USER || !process.env.ADMIN_PASSWORD) {
    console.warn("  WARNING: ADMIN_USER/ADMIN_PASSWORD not set — admin dashboard is locked until you set them.");
  }
  if (!process.env.STRIPE_SECRET_KEY) {
    console.warn("  WARNING: STRIPE_SECRET_KEY not set — checkout will not work until you add it.");
  }
});
