function readCart() {
  try { return JSON.parse(localStorage.getItem("cart") || "[]"); } catch { return []; }
}
function writeCart(cart) {
  localStorage.setItem("cart", JSON.stringify(cart));
  updateCartCount();
}
function updateCartCount() {
  const count = readCart().reduce((n, i) => n + i.qty, 0);
  document.getElementById("cart-count").textContent = count;
}

function render() {
  const cart = readCart();
  const lines = document.getElementById("lines");
  const total = document.getElementById("total");

  if (cart.length === 0) {
    lines.innerHTML = `<p style="color:#6b6b6b">Your cart is empty. <a href="/storefront.html">Browse the store</a>.</p>`;
    total.textContent = "$0.00";
    return;
  }

  lines.innerHTML = cart
    .map(
      (item, idx) => `
    <div class="cart-line">
      <div class="cart-line-info">
        <img src="${item.image || ""}" alt="${item.name}" />
        <div>
          <div>${item.name}</div>
          <div style="color:#6b6b6b;font-size:13px">$${item.price.toFixed(2)} x
            <input data-idx="${idx}" class="qty" type="number" min="1" value="${item.qty}" style="width:48px" />
          </div>
        </div>
      </div>
      <div>$${(item.price * item.qty).toFixed(2)}</div>
    </div>`
    )
    .join("");

  const sum = cart.reduce((s, i) => s + i.price * i.qty, 0);
  total.textContent = `$${sum.toFixed(2)}`;

  document.querySelectorAll(".qty").forEach((input) => {
    input.addEventListener("change", (e) => {
      const idx = Number(e.target.dataset.idx);
      const qty = Math.max(1, Number(e.target.value) || 1);
      const cart = readCart();
      cart[idx].qty = qty;
      writeCart(cart);
      render();
    });
  });
}

document.getElementById("place-order").addEventListener("click", async () => {
  const cart = readCart();
  if (cart.length === 0) return;
  const email = document.getElementById("email").value;

  const res = await fetch("/api/orders", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      items: cart.map((i) => ({ productId: i.productId, variantId: i.variantId, qty: i.qty })),
      customerEmail: email || null,
    }),
  });

  if (!res.ok) {
    document.getElementById("confirmation").innerHTML = `<p style="color:#cf222e">Something went wrong placing the order.</p>`;
    return;
  }

  const data = await res.json();
  writeCart([]);
  document.getElementById("lines").innerHTML = "";
  document.getElementById("total").textContent = "$0.00";
  document.getElementById("confirmation").innerHTML =
    `<p style="color:#1a7f37;font-weight:700">Order placed! ${data.orders.length} item(s) recorded. (Demo only — no real charge.)</p>`;
});

updateCartCount();
render();
