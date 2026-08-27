const money = (n) => `$${(n || 0).toFixed(2)}`;
const pct = (n) => `${((n || 0) * 100).toFixed(1)}%`;

async function loadDashboard() {
  const res = await fetch("/api/dashboard");
  const data = await res.json();
  renderTiles(data.totals);
  renderProducts(data.products);
  fillVariantSelect(data.products);
}

function renderTiles(totals) {
  const tiles = [
    { label: "Revenue", value: money(totals.revenue) },
    { label: "COGS", value: money(totals.cost) },
    { label: "Ad spend", value: money(totals.spend) },
    {
      label: "Net profit",
      value: money(totals.profit),
      cls: totals.profit >= 0 ? "pos" : "neg",
    },
  ];
  document.getElementById("stat-tiles").innerHTML = tiles
    .map(
      (t) => `<div class="stat-tile"><div class="label">${t.label}</div><div class="value ${t.cls || ""}">${t.value}</div></div>`
    )
    .join("");
}

function renderProducts(products) {
  const el = document.getElementById("products");
  if (products.length === 0) {
    el.innerHTML = `<p style="color:#6b6b6b">No products yet — add one above.</p>`;
    return;
  }

  el.innerHTML = products
    .map((p) => {
      const controlId = p.variants.find((v) => v.name === "Control")?.id;
      const rows = p.variants
        .map(
          (v) => `<tr>
        <td>${v.name}</td>
        <td>${v.visits}</td>
        <td>${v.conversions}</td>
        <td>${pct(v.conversionRate)}</td>
        <td>${money(v.revenue)}</td>
        <td>${money(v.spend)}</td>
        <td>${v.roas != null ? v.roas.toFixed(2) + "x" : "—"}</td>
        <td class="${v.profit >= 0 ? "pos" : "neg"}">${money(v.profit)}</td>
        <td class="page-link"><a href="/p/${p.id}?v=${v.id}" target="_blank">view page</a></td>
      </tr>`
        )
        .join("");

      const testRows = p.tests
        .map((t) => {
          if (!t.ready) {
            return `<p>${t.challengerName} vs Control: <span class="badge pending">${t.reason}</span></p>`;
          }
          const badge = t.significant
            ? `<span class="badge win">Winner: ${t.winner === "challenger" ? t.challengerName : "Control"} (p=${t.pValue.toFixed(3)})</span>`
            : `<span class="badge pending">Not significant yet (p=${t.pValue.toFixed(3)})</span>`;
          return `<p>${t.challengerName} vs Control: ${pct(t.challengerRate)} vs ${pct(t.controlRate)} — ${badge}</p>`;
        })
        .join("");

      return `<div class="product-block">
        <h3>${p.name}</h3>
        <div class="meta">Price ${money(p.price)} · Cost ${money(p.cost)} · Margin ${pct(p.marginPct)} · Product profit ${money(p.totals.profit)}</div>
        <table>
          <thead><tr><th>Variant</th><th>Visits</th><th>Conv.</th><th>CVR</th><th>Revenue</th><th>Spend</th><th>ROAS</th><th>Profit</th><th></th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        ${testRows}
        <form class="add-variant-form" data-product-id="${p.id}" style="margin-top:10px;display:flex;gap:8px;align-items:center">
          <input name="name" placeholder="Variant name (e.g. Variant B)" required style="padding:6px 8px;border:1px solid #e5e5e5;border-radius:6px" />
          <input name="headline" placeholder="Headline override (optional)" style="padding:6px 8px;border:1px solid #e5e5e5;border-radius:6px;flex:1" />
          <button type="submit" class="submit" style="margin-top:0">Add challenger variant</button>
        </form>
      </div>`;
    })
    .join("");

  document.querySelectorAll(".add-variant-form").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const productId = form.dataset.productId;
      const fd = new FormData(form);
      await fetch(`/api/products/${productId}/variants`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: fd.get("name"), headline: fd.get("headline") }),
      });
      form.reset();
      loadDashboard();
    });
  });
}

function fillVariantSelect(products) {
  const select = document.getElementById("variant-select");
  select.innerHTML = products
    .flatMap((p) => p.variants.map((v) => `<option value="${v.id}">${p.name} — ${v.name}</option>`))
    .join("");
}

document.getElementById("product-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const body = Object.fromEntries(fd.entries());
  const res = await fetch("/api/products", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (res.ok) {
    e.target.reset();
    loadDashboard();
  } else {
    alert("Could not create product — check required fields.");
  }
});

document.getElementById("adspend-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const body = Object.fromEntries(fd.entries());
  const res = await fetch("/api/adspend", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (res.ok) {
    e.target.reset();
    loadDashboard();
  } else {
    alert("Could not log spend.");
  }
});

loadDashboard();
