import { getAll } from "./db.js";

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Turn a plain-text description into scannable bullet points.
// Naive but honest: it splits on sentences/newlines rather than inventing claims.
function toBullets(description = "") {
  return description
    .split(/\n|(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 5);
}

function starRow(rating = 0) {
  const full = Math.round(rating);
  return "★".repeat(full) + "☆".repeat(5 - full);
}

export function generateProductPageHTML(product, variant) {
  const bullets = toBullets(product.description);
  const orders = getAll("orders").filter((o) => o.productId === product.id);
  const unitsSold = orders.reduce((sum, o) => sum + o.qty, 0);
  const reviews = product.reviews || [];
  const avgRating = reviews.length
    ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
    : null;

  const headline = variant?.headline || product.name;
  const heroImage = variant?.imageUrl || product.imageUrl;
  const discountPct =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round((1 - product.price / product.compareAtPrice) * 100)
      : null;

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${escapeHtml(headline)}</title>
<link rel="stylesheet" href="/styles.css" />
</head>
<body class="product-page">
<script>
  // Count each visitor once per browser session, not once per page load —
  // otherwise refreshing/navigating back and forth inflates visit counts and
  // silently deflates the conversion rate the A/B test relies on.
  (function () {
    const key = "visited_${variant.id}";
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch {}
    fetch("/api/variants/${variant.id}/visit", { method: "POST" }).catch(() => {});
  })();
</script>

<header class="site-header">
  <a href="/storefront.html" class="logo">Store</a>
  <a href="/checkout.html" class="cart-link">Cart (<span id="cart-count">0</span>)</a>
</header>

<main class="product-layout">
  <div class="product-media">
    <img src="${escapeHtml(heroImage || "")}" alt="${escapeHtml(product.name)}" />
  </div>

  <div class="product-info">
    <h1>${escapeHtml(headline)}</h1>

    ${
      avgRating
        ? `<div class="rating"><span class="stars">${starRow(avgRating)}</span> ${avgRating.toFixed(1)} (${reviews.length} review${reviews.length === 1 ? "" : "s"})</div>`
        : ""
    }

    <div class="price-row">
      <span class="price">$${product.price.toFixed(2)}</span>
      ${
        discountPct
          ? `<span class="compare-at">$${product.compareAtPrice.toFixed(2)}</span><span class="discount-badge">${discountPct}% off</span>`
          : ""
      }
    </div>

    ${unitsSold > 0 ? `<p class="social-proof">${unitsSold} sold so far</p>` : ""}

    ${
      bullets.length
        ? `<ul class="benefits">${bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("\n")}</ul>`
        : ""
    }

    <div class="buy-box">
      <button class="btn-primary" id="add-to-cart">Add to Cart</button>
      <button class="btn-secondary" id="buy-now">Buy Now</button>
    </div>

    <p class="fine-print">Ships in 7-21 business days from supplier. See shipping &amp; returns policy.</p>
  </div>
</main>

${
  reviews.length
    ? `<section class="reviews">
  <h2>Customer reviews</h2>
  ${reviews
    .map(
      (r) => `<article class="review">
    <div class="stars">${starRow(r.rating)}</div>
    <p class="review-author">${escapeHtml(r.author || "Verified buyer")}</p>
    <p>${escapeHtml(r.text || "")}</p>
  </article>`
    )
    .join("\n")}
</section>`
    : ""
}

<script>
  const item = {
    productId: "${product.id}",
    variantId: "${variant.id}",
    name: ${JSON.stringify(headline)},
    price: ${product.price},
    image: ${JSON.stringify(heroImage || "")},
  };

  function readCart() {
    try { return JSON.parse(localStorage.getItem("cart") || "[]"); } catch { return []; }
  }
  function writeCart(cart) {
    localStorage.setItem("cart", JSON.stringify(cart));
    updateCartCount();
  }
  function updateCartCount() {
    const count = readCart().reduce((n, i) => n + i.qty, 0);
    const el = document.getElementById("cart-count");
    if (el) el.textContent = count;
  }
  function addToCart() {
    const cart = readCart();
    const existing = cart.find((i) => i.variantId === item.variantId);
    if (existing) existing.qty += 1;
    else cart.push({ ...item, qty: 1 });
    writeCart(cart);
  }

  document.getElementById("add-to-cart").addEventListener("click", addToCart);
  document.getElementById("buy-now").addEventListener("click", () => {
    addToCart();
    window.location.href = "/checkout.html";
  });
  updateCartCount();
</script>
</body>
</html>`;
}
