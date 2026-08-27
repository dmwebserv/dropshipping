import express from "express";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { getById, query } from "./src/db.js";
import { generateProductPageHTML } from "./src/productPage.js";
import productsRouter from "./src/routes/products.js";
import variantsRouter from "./src/routes/variants.js";
import ordersRouter from "./src/routes/orders.js";
import adSpendRouter from "./src/routes/adspend.js";
import dashboardRouter from "./src/routes/dashboard.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(express.json());
app.use(express.static(join(__dirname, "public")));

app.use("/api/products", productsRouter);
app.use("/api", variantsRouter);
app.use("/api/orders", ordersRouter);
app.use("/api/adspend", adSpendRouter);
app.use("/api/dashboard", dashboardRouter);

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

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Dropship starter kit running at http://localhost:${PORT}`);
  console.log(`  Storefront: http://localhost:${PORT}/storefront.html`);
  console.log(`  Admin:      http://localhost:${PORT}/admin.html`);
});
