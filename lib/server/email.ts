// Every email the site sends goes out from here. The wording is in email-templates.ts.
//   Sent by the site itself when a guest submits a form (app/api/booking-request, app/api/claypot-order):
//     booking_received, claypot_received   to the guest
//     booking_notify, claypot_notify       to Ian
//   Sent from the bookings desk, by a signed-in admin (app/api/send-email):
//     booking_confirmed, booking_cancelled, claypot_confirmed, claypot_cancelled, claypot_receipt
//
// Environment variables (Vercel > Settings > Environment Variables):
//   RESEND_API_KEY   from resend.com, after the sending domain is verified there
//   RESEND_API_URL   optional, only for testing against a stand-in
//   MAIL_FROM        optional, default  The Dinerworkshop <hello@thedinerworkshop.com>
//   REPLY_TO         optional, where a guest's reply goes, default thedinerworkshop@gmail.com
//   NOTIFY_EMAIL     optional, where Ian's "new order" emails go, default thedinerworkshop@gmail.com
//   SITE_URL         optional, default https://www.thedinerworkshop.com
import "server-only";
import { bookingCancelled, bookingConfirmed, bookingNotify, bookingReceived, claypotCancelled, claypotConfirmed, claypotNotify, claypotReceipt, claypotReceived,
  type Booking, type Mail, type Order } from "./email-templates";
import { db, SERVICE, SITE, type Actor } from "./supabase";

const RESEND = process.env.RESEND_API_KEY ?? "";
const RESEND_URL = process.env.RESEND_API_URL ?? "https://api.resend.com/emails";
const FROM = process.env.MAIL_FROM ?? "The Dinerworkshop <hello@thedinerworkshop.com>";
const REPLY = process.env.REPLY_TO ?? "thedinerworkshop@gmail.com";
const NOTIFY = process.env.NOTIFY_EMAIL ?? "thedinerworkshop@gmail.com";

export const emailReady = () => !!RESEND;

// a problem the caller should be told about, with the HTTP status to answer with
export class EmailError extends Error {
  status: number;
  constructor(status: number, message: string) { super(message); this.status = status; }
}

async function send(to: string, mail: Mail) {
  const res = await fetch(RESEND_URL, {
    method: "POST",
    headers: { Authorization: "Bearer " + RESEND, "Content-Type": "application/json" },
    body: JSON.stringify({ from: FROM, to: [to], reply_to: REPLY, subject: mail.subject, html: mail.html, text: mail.text }),
  });
  if (!res.ok) throw new Error("The email service refused it (" + res.status + "): " + (await res.text()).slice(0, 300));
}

// The price list is only readable by the backend (secret key). Without it (an email sent from the desk),
// the edition's name comes from this list and the price from the order itself.
const EDITION_LABELS: Record<string, string> = { tasting: "The 'Tasting' Edition", grand: "The 'Grand' Edition" };
async function editionOf(o: { edition: string; total: number; qty: number }) {
  const fallback = { label: EDITION_LABELS[o.edition] ?? o.edition, price: o.total / o.qty };
  if (!SERVICE) return fallback;
  try {
    return (await db({ service: true }, "/claypot_editions?select=label,price&edition=eq." + encodeURIComponent(o.edition)))[0] || fallback;
  } catch { return fallback; }
}

// A guest has just submitted a form: one email to them, one to Ian. Neither may stop the request being saved, so a
// failure is only logged. Answers whether each email was accepted for sending: the guest's, and Ian's.
async function pair(guest: string | null | undefined, toGuest: Mail, toIan: Mail) {
  if (!RESEND) return { guest: false, ian: false };
  const [g, i] = await Promise.allSettled([guest ? send(guest, toGuest) : Promise.reject(new Error("no address")), send(NOTIFY, toIan)]
    .map(p => p.catch(e => { console.error("email", e); throw e; })));
  return { guest: g.status === "fulfilled", ian: i.status === "fulfilled" };
}
export const emailBookingRequest = (r: Booking) => pair(r.email, bookingReceived(r, SITE), bookingNotify(r, SITE));
export async function emailClaypotOrder(o: Order & { edition: string }) {
  const ed = await editionOf(o);
  return pair(o.email, claypotReceived(o, ed, SITE), claypotNotify(o, ed, SITE));
}

// `actor` is who reads the booking or order: the signed-in admin (the bookings desk) or the backend (Stripe webhook)
export async function sendEmail(actor: Actor, kind: string, rawId: string): Promise<{ sent: true; to: string }> {
  if (!RESEND) throw new EmailError(503, "Email is not set up yet (no RESEND_API_KEY).");
  const id = encodeURIComponent(String(rawId ?? ""));

  if (kind === "booking_confirmed" || kind === "booking_cancelled") {
    const r = (await db(actor, "/bookings?select=*&id=eq." + id))[0];
    if (!r) throw new EmailError(404, "No such booking");
    if (!r.email) throw new EmailError(400, "This booking has no email address.");
    if (kind === "booking_cancelled") {
      if (r.status !== "cancelled" && r.status !== "declined") throw new EmailError(400, "Only a cancelled or declined booking can be emailed this.");
      await send(r.email, bookingCancelled(r, r.status === "declined", SITE));
      return { sent: true, to: r.email };
    }
    if (r.status !== "accepted") throw new EmailError(400, "Only a confirmed booking can be emailed.");
    await send(r.email, bookingConfirmed(r, SITE));
    await db(actor, "/bookings?id=eq." + id, { method: "PATCH", body: JSON.stringify({ confirmed_email_at: new Date().toISOString() }) });
    return { sent: true, to: r.email };
  }

  if (kind === "claypot_receipt" || kind === "claypot_notify" || kind === "claypot_confirmed" || kind === "claypot_cancelled") {
    const o = (await db(actor, "/claypot_orders?select=*&id=eq." + id))[0];
    if (!o) throw new EmailError(404, "No such order");
    const ed = await editionOf(o);

    if (kind === "claypot_notify") {
      await send(NOTIFY, claypotNotify(o, ed, SITE));
      return { sent: true, to: NOTIFY };
    }
    if (!o.email) throw new EmailError(400, "This order has no email address.");
    if (kind === "claypot_cancelled") {
      if (o.status !== "cancelled") throw new EmailError(400, "Only a cancelled order can be emailed this.");
      await send(o.email, claypotCancelled(o, ed, SITE));
      return { sent: true, to: o.email };
    }
    if (kind === "claypot_confirmed") {
      if (o.status !== "confirmed") throw new EmailError(400, "Only a confirmed order can be emailed.");
      await send(o.email, claypotConfirmed(o, ed, SITE));
    } else {
      if (!o.paid) throw new EmailError(400, "This order has not been paid.");
      await send(o.email, claypotReceipt(o, ed, SITE));
    }
    // one column records when the guest was last emailed about their confirmed order
    await db(actor, "/claypot_orders?id=eq." + id, { method: "PATCH", body: JSON.stringify({ receipt_email_at: new Date().toISOString() }) });
    return { sent: true, to: o.email };
  }
  throw new EmailError(400, "Unknown email");
}
