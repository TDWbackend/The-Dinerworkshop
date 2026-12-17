// POST /api/claypot-order
// The claypot page calls this when a guest presses "Place Order". It checks the order and saves it as a new order
// waiting for Ian, then emails the guest ("Ian has your order and will contact you on WhatsApp") and Ian.
// Nothing is paid here: Ian arranges payment on WhatsApp and moves the order to Confirmed in the desk.
//
// Environment variables (Vercel, never NEXT_PUBLIC_):
//   SUPABASE_SECRET_KEY   the Supabase secret key (visitors may not add claypot orders themselves)
import { emailClaypotOrder } from "@/lib/server/email";
import { db, dbCode, json, SB_URL, SERVICE } from "@/lib/server/supabase";

const MAX_POTS = 10;
const BACKEND = { service: true } as const;

// today's date in Singapore, as YYYY-MM-DD
const sgToday = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
const addDays = (iso: string, n: number) => new Date(Date.parse(iso + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);

export async function POST(req: Request) {
  if (!SB_URL || !SERVICE) return json(503, { error: "Orders are not set up yet." });

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json(400, { error: "Bad request" }); }
  if (b.company) return json(200, { ok: true });                                   // the hidden field only robots fill: accept nothing

  const name = String(b.name ?? "").trim();
  const phone = String(b.phone ?? "").trim();
  const email = String(b.email ?? "").trim();
  const pickup = String(b.pickup_date ?? "");
  const edition = String(b.edition ?? "");
  const qty = Number(b.qty);
  if (!name || name.length > 120) return json(400, { error: "Please tell us your name." });
  if (phone.replace(/\D/g, "").length < 8 || phone.length > 40) return json(400, { error: "Please add a number we can reach you on." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return json(400, { error: "Please add your email address." });
  if (!Number.isInteger(qty) || qty < 1 || qty > MAX_POTS) return json(400, { error: "Please choose between 1 and " + MAX_POTS + " pots." });
  // orders need a week, and pick-up is every Monday
  if (!/^\d{4}-\d\d-\d\d$/.test(pickup) || isNaN(Date.parse(pickup + "T00:00:00Z")) || new Date(pickup + "T00:00:00Z").getUTCDay() !== 1 || pickup < addDays(sgToday(), 7)) {
    return json(400, { error: "Please choose a Monday at least one week from today." });
  }

  try {
    const eds = await db(BACKEND, "/claypot_editions?select=edition&edition=eq." + encodeURIComponent(edition));
    if (!eds || !eds[0]) return json(400, { error: "Please choose an edition." });
    // saved as a new order waiting for Ian; the database works out the total from its own price list
    const rows = await db(BACKEND, "/claypot_orders", {
      method: "POST", prefer: "return=representation",
      body: JSON.stringify({ status: "pending", source: "website", name, phone, email, pickup_date: pickup, edition, qty, keep_pot: !!b.keep_pot }),
    });
    const order = rows[0];
    const mail = await emailClaypotOrder(order);
    return json(200, { ok: true, order: "CP-" + order.invoice_no, emailed: mail.guest, notified: mail.ian });
  } catch (e) {
    console.error(e);
    const msg = e instanceof Error && /too many/i.test(e.message) ? e.message : "We could not take your order just now. Please try again.";
    return json(500, { error: msg, code: dbCode(e) });
  }
}
