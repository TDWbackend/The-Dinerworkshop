// Writes each email as an HTML file so the design and the wording can be checked in a browser.
//   node scripts/preview-emails.mjs [output-folder]
import fs from "node:fs";
import path from "node:path";
import * as T from "../lib/server/email-templates.ts";

const out = process.argv[2] || "email-previews";
const site = process.env.SITE_URL || "https://www.thedinerworkshop.com";
const request = { name: "Sample Guest", phone: "+65 9123 4567", email: "guest@example.com", dining_date: "2026-12-15", guests: 8, budget: 250,
  occasion: "A celebration", dietary: "One guest does not eat shellfish", notes: "It is our anniversary", birthday: "1990-03-14" };
const booking = { ...request, dining_time: "19:30" };
const order = { name: "Sample Guest", phone: "+65 9123 4567", email: "guest@example.com", qty: 2, total: 300, invoice_no: 1001, pickup_date: "2026-12-14", paid: false, created_at: "2026-12-01T04:05:00Z", keep_pot: true };
const paid = { ...order, paid: true, paid_at: "2026-12-01T04:10:00Z" };
const edition = { label: "The 'Grand' Edition", price: 150 };

fs.mkdirSync(out, { recursive: true });
for (const [file, mail] of [
  ["1-dining-request-received.html", T.bookingReceived(request, site)],
  ["2-dining-new-request-to-ian.html", T.bookingNotify(request, site)],
  ["3-dining-confirmed.html", T.bookingConfirmed(booking, site)],
  ["4-dining-cancelled.html", T.bookingCancelled(booking, false, site)],
  ["5-dining-request-declined.html", T.bookingCancelled(booking, true, site)],
  ["6-claypot-order-received.html", T.claypotReceived(order, edition, site)],
  ["7-claypot-new-order-to-ian.html", T.claypotNotify(order, edition, site)],
  ["8-claypot-confirmed.html", T.claypotConfirmed(paid, edition, site)],
  ["9-claypot-cancelled.html", T.claypotCancelled(order, edition, site)],
]) {
  fs.writeFileSync(path.join(out, file), mail.html);
  console.log(file, "|", mail.subject);
}
