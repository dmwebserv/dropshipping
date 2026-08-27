function readCart() {
  try { return JSON.parse(localStorage.getItem("cart") || "[]"); } catch { return []; }
}
function updateCartCount() {
  const count = readCart().reduce((n, i) => n + i.qty, 0);
  const el = document.getElementById("cart-count");
  if (el) el.textContent = count;
}
updateCartCount();

async function loadProducts() {
  const res = await fetch("/api/products");
  const products = await res.json();
  const grid = document.getElementById("grid");

  if (products.length === 0) {
    grid.innerHTML = `<p style="padding:24px;color:#6b6b6b">No products yet. Add one from <a href="/admin.html">/admin.html</a>.</p>`;
    return;
  }

  grid.innerHTML = products
    .map((p) => {
      const control = p.variants.find((v) => v.name === "Control") || p.variants[0];
      return `
      <a class="product-card" href="/p/${p.id}${control ? `?v=${control.id}` : ""}">
        <img src="${p.imageUrl || ""}" alt="${p.name}" />
        <div class="card-body">
          <h3>${p.name}</h3>
          <div class="price">£${p.price.toFixed(2)}</div>
        </div>
      </a>`;
    })
    .join("");
}

loadProducts();
