// POST /api/booking-request
// The booking form calls this when a guest presses "Request a table". It checks the request, saves it as a pending
// request for Ian, then emails the guest ("Ian has your request") and Ian ("a new request is waiting").
//
// The request is saved the way a visitor could save it themselves (the database only lets visitors add a pending
// request), so no secret key is needed here. If the emails cannot go out the request is still saved.
import { emailBookingRequest } from "@/lib/server/email";
import { db, dbCode, json, PUBLISHABLE, SB_URL, SERVICE } from "@/lib/server/supabase";

// today's date in Singapore, as YYYY-MM-DD
const sgToday = () => new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
const isDate = (v: string) => /^\d{4}-\d\d-\d\d$/.test(v) && !isNaN(Date.parse(v + "T00:00:00Z"));
const text = (v: unknown, max: number) => String(v ?? "").trim().slice(0, max) || null;

export async function POST(req: Request) {
  if (!SB_URL || !PUBLISHABLE) return json(503, { error: "Bookings are not set up yet." });

  let b: Record<string, unknown>;
  try { b = await req.json(); } catch { return json(400, { error: "Bad request" }); }
  if (b.company) return json(200, { ok: true });                                   // the hidden field only robots fill: accept nothing

  const name = String(b.name ?? "").trim();
  const phone = String(b.phone ?? "").trim();
  const email = String(b.email ?? "").trim();
  const date = String(b.dining_date ?? "");
  const guests = Number(b.guests);
  const birthday = String(b.birthday ?? "");
  const budget = Number(b.budget);
  if (!name || name.length > 120) return json(400, { error: "Please tell us your name." });
  if (phone.replace(/\D/g, "").length < 8 || phone.length > 40) return json(400, { error: "Please add a number we can reach you on." });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return json(400, { error: "Please add your email address." });
  if (!Number.isInteger(guests) || guests < 1 || guests > 30) return json(400, { error: "Please tell us how many guests." });
  // Tuesday to Sunday, not in the past (Singapore date). The calendar offers every date from today except Mondays.
  // Ian checks each request and confirms it or not.
  if (!isDate(date) || new Date(date + "T00:00:00Z").getUTCDay() === 1 || date < sgToday()) {
    return json(400, { error: "Please choose a date, Tuesday to Sunday." });
  }
  if (budget !== 150 && budget !== 250) return json(400, { error: "Please choose your budget per guest." });
  if (birthday && (!isDate(birthday) || birthday < "1900-01-01" || birthday > sgToday())) return json(400, { error: "That birthday doesn’t look right." });

  // The budget is kept as the first line of the notes ("Budget per guest: $150"), which the desk reads back
  // (public/assets/admin.js), so the database needs no new column.
  const notes = text(b.notes, 1900);
  const row = {
    dining_date: date, guests, occasion: text(b.occasion, 120), name, phone, email,
    birthday: birthday || null, dietary: text(b.dietary, 1000), notes: "Budget per guest: $" + budget + (notes ? "\n" + notes : ""),
  };
  // Saved as the visitor (publishable key), which the database allows for a pending website request. Only if that is
  // refused, and a secret key is set, is the secret key tried. (Until 2026-12-16 the secret key went first, and a
  // secret key the database did not accept made every request fail.)
  const save = (actor: Parameters<typeof db>[0]) => db(actor, "/bookings", { method: "POST", prefer: "return=minimal", body: JSON.stringify(row) });
  try {
    await save({ token: PUBLISHABLE }).catch(e => {
      console.error("booking, as visitor", e);
      if (!SERVICE || (e instanceof Error && /too many/i.test(e.message))) throw e;
      return save({ service: true });
    });
  } catch (e) {
    console.error(e);
    const msg = e instanceof Error && /too many/i.test(e.message) ? e.message : "We could not send your request just now. Please try again.";
    return json(500, { error: msg, code: dbCode(e) });
  }
  const mail = await emailBookingRequest({ ...row, notes, budget });
  return json(200, { ok: true, emailed: mail.guest, notified: mail.ian });   // emailed: the guest's; notified: Ian's
}
