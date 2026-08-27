// Seeds one demo product with two variants, some fake historical visits/orders,
// and ad spend, so the dashboard has something to show on first run.
import { insert, update } from "./src/db.js";

const product = insert("products", {
  name: "Percussion Massage Gun",
  cost: 11.4,
  price: 39.99,
  compareAtPrice: 69.99,
  description:
    "Deep tissue relief in minutes.\nSix interchangeable heads for every muscle group.\nQuiet brushless motor so you can use it anywhere.\nUSB-C rechargeable, lasts 6+ hours per charge.",
  imageUrl: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=800",
  supplierUrl: "https://www.aliexpress.com/",
  reviews: [
    { author: "Alex W.", rating: 5, text: "This thing is a beast. Deep relief in minutes. My back has never felt better." },
    { author: "Jessica T.", rating: 4, text: "I use it after every workout. Helps with recovery so much and super easy to use." },
  ],
});

const control = insert("variants", {
  productId: product.id,
  name: "Control",
  headline: product.name,
  imageUrl: product.imageUrl,
  visits: 420,
  conversions: 18,
});

const challenger = insert("variants", {
  productId: product.id,
  name: "Variant B - Recovery angle",
  headline: "Recover Faster After Every Workout",
  imageUrl: product.imageUrl,
  visits: 395,
  conversions: 31,
});

for (let i = 0; i < 18; i++) {
  insert("orders", { productId: product.id, variantId: control.id, qty: 1, revenue: product.price, cost: product.cost });
}
for (let i = 0; i < 31; i++) {
  insert("orders", { productId: product.id, variantId: challenger.id, qty: 1, revenue: product.price, cost: product.cost });
}

insert("adSpend", { variantId: control.id, date: "2026-08-20", amount: 180, source: "tiktok" });
insert("adSpend", { variantId: challenger.id, date: "2026-08-20", amount: 165, source: "tiktok" });

console.log(`Seeded product ${product.id} with variants ${control.id} (control) and ${challenger.id} (challenger).`);
console.log("Run `npm start` then visit http://localhost:3000/admin.html");
