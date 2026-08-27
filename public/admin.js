const money = (n) => `£${(n || 0).toFixed(2)}`;
const pct = (n) => `${((n || 0) * 100).toFixed(1)}%`;

async function loadDashboard() {
  const res = await fetch("/api/dashboard");
  const data = await res.json();
  renderTiles(data.totals, data.spending);
  renderProducts(data.products);
  fillVariantSelect(data.products);
  renderConfigBanner(data.config);
  loadOrders();
  loadCandidates();
  loadSettings();
  loadIdeas();
}

async function loadIdeas() {
  const res = await fetch("/api/ideas");
  if (!res.ok) return;
  const ideas = await res.json();
  const el = document.getElementById("ideas");

  if (ideas.length === 0) {
    el.innerHTML = `<p style="color:#6b6b6b">No ideas logged yet.</p>`;
    return;
  }

  el.innerHTML = ideas
    .map(
      (idea) => `<div style="border-top:1px solid #e5e5e5;padding:10px 0;display:flex;justify-content:space-between;align-items:start;gap:12px">
      <div>
        <strong>${idea.name}</strong>${idea.category ? ` <span style="color:#6b6b6b;font-size:12px">(${idea.category})</span>` : ""}
        ${idea.note ? `<div style="font-size:13px;color:#6b6b6b">${idea.note}</div>` : ""}
        ${idea.sourceUrl ? `<div style="font-size:12px"><a href="${idea.sourceUrl}" target="_blank" rel="noopener">source</a></div>` : ""}
      </div>
      <div style="white-space:nowrap">
        <button type="button" class="use-idea-btn" data-id="${idea.id}" style="background:none;border:1px solid #e5e5e5;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:12px">Use this</button>
        <button type="button" class="delete-idea-btn" data-id="${idea.id}" style="background:none;border:1px solid #e5e5e5;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:12px;color:#cf222e">Delete</button>
      </div>
    </div>`
    )
    .join("");

  document.querySelectorAll(".use-idea-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idea = ideas.find((i) => i.id === btn.dataset.id);
      if (!idea) return;
      const form = document.getElementById("candidate-form");
      form.querySelector('[name="name"]').value = idea.name;
      form.querySelector('[name="name"]').scrollIntoView({ behavior: "smooth", block: "center" });
      form.querySelector('[name="cost"]').focus();
    });
  });

  document.querySelectorAll(".delete-idea-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await fetch(`/api/ideas/${btn.dataset.id}`, { method: "DELETE" });
      loadIdeas();
    });
  });
}

document.getElementById("idea-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const res = await fetch("/api/ideas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.fromEntries(fd.entries())),
  });
  if (res.ok) {
    e.target.reset();
    loadIdeas();
  } else {
    const data = await res.json().catch(() => ({}));
    alert(data.error || "Could not add idea.");
  }
});

function renderConfigBanner(config) {
  const el = document.getElementById("config-banner");
  if (!config) return;
  const missing = [];
  if (!config.stripeConfigured) missing.push("STRIPE_SECRET_KEY");
  if (!config.webhookConfigured) missing.push("STRIPE_WEBHOOK_SECRET");
  if (missing.length === 0) {
    el.innerHTML = "";
    return;
  }
  el.innerHTML = `<div class="config-warning">
    <strong>Checkout won't work yet</strong>
    Missing environment variable${missing.length > 1 ? "s" : ""}: ${missing.join(", ")}. Add ${missing.length > 1 ? "them" : "it"} and restart the server before advertising this store.
  </div>`;
}

function formatAddress(addr) {
  if (!addr) return "<em>no address on file</em>";
  return [addr.name, addr.line1, addr.line2, `${addr.city || ""}, ${addr.state || ""} ${addr.postalCode || ""}`, addr.country]
    .filter(Boolean)
    .join("<br>");
}

async function loadOrders() {
  const res = await fetch("/api/orders");
  if (!res.ok) return;
  const orders = await res.json();
  const el = document.getElementById("orders");

  if (orders.length === 0) {
    el.innerHTML = `<p style="color:#6b6b6b">No orders yet.</p>`;
    return;
  }

  const unfulfilled = orders.filter((o) => !o.fulfilled).length;

  el.innerHTML = `
    <p><strong>${unfulfilled}</strong> unfulfilled of ${orders.length} total</p>
    <table>
      <thead><tr><th>Date</th><th>Product</th><th>Qty</th><th>Revenue</th><th>Customer</th><th>Ship to</th><th>Fulfilled</th></tr></thead>
      <tbody>
        ${orders
          .map(
            (o) => `<tr>
          <td>${new Date(o.createdAt).toLocaleDateString()}</td>
          <td>${o.productName}${o.variantName ? ` (${o.variantName})` : ""}</td>
          <td>${o.qty}</td>
          <td>${money(o.revenue)}</td>
          <td>${o.customerEmail || "—"}</td>
          <td style="font-size:12px">${formatAddress(o.shippingAddress)}</td>
          <td><input type="checkbox" class="fulfill-toggle" data-id="${o.id}" ${o.fulfilled ? "checked" : ""} /></td>
        </tr>`
          )
          .join("")}
      </tbody>
    </table>`;

  document.querySelectorAll(".fulfill-toggle").forEach((box) => {
    box.addEventListener("change", async (e) => {
      await fetch(`/api/orders/${e.target.dataset.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fulfilled: e.target.checked }),
      });
      loadOrders();
    });
  });
}

function renderTiles(totals, spending) {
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
  if (spending) {
    tiles.push({
      label: spending.dailyBudget != null ? `Today's spend / £${spending.dailyBudget.toFixed(0)} budget` : "Today's spend",
      value: money(spending.today),
      cls: spending.overDailyBudget ? "neg" : "",
    });
  }
  document.getElementById("stat-tiles").innerHTML = tiles
    .map(
      (t) => `<div class="stat-tile"><div class="label">${t.label}</div><div class="value ${t.cls || ""}">${t.value}</div></div>`
    )
    .join("");
}

async function loadSettings() {
  const res = await fetch("/api/settings");
  if (!res.ok) return;
  const settings = await res.json();
  const input = document.querySelector('#settings-form input[name="dailyAdBudget"]');
  if (input) input.value = settings.dailyAdBudget ?? "";
}

document.getElementById("settings-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const value = fd.get("dailyAdBudget");
  await fetch("/api/settings", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ dailyAdBudget: value === "" ? null : value }),
  });
  loadDashboard();
});

const scoreBadgeClass = (score) => (score >= 70 ? "win" : score >= 40 ? "pending" : "weak");

async function loadCandidates() {
  const res = await fetch("/api/candidates");
  if (!res.ok) return;
  const candidates = await res.json();
  const el = document.getElementById("candidates");

  if (candidates.length === 0) {
    el.innerHTML = `<p style="color:#6b6b6b">No candidates yet — add one above to start comparing.</p>`;
    return;
  }

  el.innerHTML = `
    <table>
      <thead><tr><th>Name</th><th>Score</th><th>Margin</th><th>Sold</th><th>Rating</th><th></th></tr></thead>
      <tbody>
        ${candidates
          .map(
            (c) => `<tr>
          <td>${c.name}</td>
          <td><span class="badge ${scoreBadgeClass(c.score)}">${c.score}/100</span></td>
          <td>${pct(c.marginPct)}</td>
          <td>${c.supplierSoldCount || "—"}</td>
          <td>${c.supplierRating || "—"}</td>
          <td style="white-space:nowrap">
            <button type="button" class="use-candidate-btn" data-id="${c.id}" style="background:none;border:1px solid #e5e5e5;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:12px">Use this</button>
            <button type="button" class="delete-candidate-btn" data-id="${c.id}" style="background:none;border:1px solid #e5e5e5;border-radius:6px;padding:4px 8px;cursor:pointer;font-size:12px;color:#cf222e">Delete</button>
          </td>
        </tr>`
          )
          .join("")}
      </tbody>
    </table>`;

  document.querySelectorAll(".use-candidate-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const candidate = candidates.find((c) => c.id === btn.dataset.id);
      if (!candidate) return;
      const form = document.getElementById("product-form");
      form.querySelector('[name="name"]').value = candidate.name;
      form.querySelector('[name="cost"]').value = candidate.cost;
      form.querySelector('[name="price"]').value = candidate.price;
      form.querySelector('[name="imageUrl"]').value = candidate.imageUrl || "";
      form.querySelector('[name="supplierUrl"]').value = candidate.supplierUrl || "";
      form.scrollIntoView({ behavior: "smooth" });
    });
  });

  document.querySelectorAll(".delete-candidate-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      await fetch(`/api/candidates/${btn.dataset.id}`, { method: "DELETE" });
      loadCandidates();
    });
  });
}

document.getElementById("candidate-form").addEventListener("submit", async (e) => {
  e.preventDefault();
  const fd = new FormData(e.target);
  const res = await fetch("/api/candidates", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(Object.fromEntries(fd.entries())),
  });
  if (res.ok) {
    e.target.reset();
    loadCandidates();
  } else {
    const data = await res.json().catch(() => ({}));
    alert(data.error || "Could not add candidate.");
  }
});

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
        <td>${v.flags.map((f) => `<span class="badge" style="background:#fde2e1;color:#cf222e">${f.message}</span>`).join(" ")}</td>
        <td class="page-link"><a href="/p/${p.id}?v=${v.id}" target="_blank">view page</a></td>
      </tr>`
        )
        .join("");

      const budgetLine = p.budget
        ? `<div class="meta" style="${p.budget.status === "over" ? "color:#cf222e;font-weight:600" : p.budget.status === "warning" ? "color:#9a6700;font-weight:600" : ""}">Ad budget: ${money(p.budget.spent)} / ${money(p.budget.cap)} (${pct(p.budget.pct)})${p.budget.status === "over" ? " — over budget, consider pausing" : ""}</div>`
        : "";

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
        <div style="display:flex;justify-content:space-between;align-items:baseline">
          <h3>${p.name}</h3>
          <div>
            <button type="button" class="edit-product-btn" data-product-id="${p.id}" style="background:none;border:1px solid #e5e5e5;border-radius:6px;padding:4px 10px;cursor:pointer;font-size:12px">Edit</button>
            <button type="button" class="delete-product-btn" data-product-id="${p.id}" data-product-name="${p.name.replace(/"/g, "&quot;")}" style="background:none;border:1px solid #e5e5e5;border-radius:6px;padding:4px 10px;cursor:pointer;font-size:12px;color:#cf222e">Delete</button>
          </div>
        </div>
        <div class="meta">Price ${money(p.price)} · Cost ${money(p.cost)} · Margin ${pct(p.marginPct)} · Product profit ${money(p.totals.profit)}</div>
        ${budgetLine}

        <form class="edit-product-form form-grid" data-product-id="${p.id}" style="display:none;margin-bottom:16px">
          <label>Name <input name="name" value="${p.name.replace(/"/g, "&quot;")}" required style="padding:6px 8px;border:1px solid #e5e5e5;border-radius:6px" /></label>
          <label>Cost <input name="cost" type="number" step="0.01" value="${p.cost}" required style="padding:6px 8px;border:1px solid #e5e5e5;border-radius:6px" /></label>
          <label>Price <input name="price" type="number" step="0.01" value="${p.price}" required style="padding:6px 8px;border:1px solid #e5e5e5;border-radius:6px" /></label>
          <label>Ad budget cap (£, optional) <input name="adBudgetCap" type="number" step="0.01" value="${p.adBudgetCap ?? ""}" style="padding:6px 8px;border:1px solid #e5e5e5;border-radius:6px" /></label>
          <div style="grid-column:1 / -1;display:flex;gap:8px">
            <button type="submit" class="submit" style="margin-top:0">Save</button>
            <button type="button" class="cancel-edit-btn" data-product-id="${p.id}" style="margin-top:12px;background:none;border:1px solid #e5e5e5;border-radius:6px;padding:0 14px;cursor:pointer">Cancel</button>
          </div>
        </form>

        <table>
          <thead><tr><th>Variant</th><th>Visits</th><th>Conv.</th><th>CVR</th><th>Revenue</th><th>Spend</th><th>ROAS</th><th>Profit</th><th>Signal</th><th></th></tr></thead>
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

  document.querySelectorAll(".edit-product-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const form = document.querySelector(`.edit-product-form[data-product-id="${btn.dataset.productId}"]`);
      if (form) form.style.display = "grid";
    });
  });

  document.querySelectorAll(".cancel-edit-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const form = document.querySelector(`.edit-product-form[data-product-id="${btn.dataset.productId}"]`);
      if (form) form.style.display = "none";
    });
  });

  document.querySelectorAll(".edit-product-form").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const productId = form.dataset.productId;
      const fd = new FormData(form);
      const res = await fetch(`/api/products/${productId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(fd.entries())),
      });
      if (res.ok) {
        loadDashboard();
      } else {
        const data = await res.json().catch(() => ({}));
        alert(data.error || "Could not save changes.");
      }
    });
  });

  document.querySelectorAll(".delete-product-btn").forEach((btn) => {
    btn.addEventListener("click", async () => {
      if (!confirm(`Delete "${btn.dataset.productName}"? This removes it and its variants (order history is kept).`)) return;
      await fetch(`/api/products/${btn.dataset.productId}`, { method: "DELETE" });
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
