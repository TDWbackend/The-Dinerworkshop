import { Fragment } from "react";

// Ian's FAQ (latest version, sent on WhatsApp 2026-12-02), in his order and his words. Only spacing and two missing
// full stops were fixed. Shown on the Dining page and on the home page, and handed to search engines as labelled
// questions (lib/seo faqPage), so all three always match.
export const FAQS: [string, string][] = [
  ["How much is private dining at The Dinerworkshop?", "Bespoke Omakase Dinners are $150+ to $250+ per guest, tailored to ingredient selections. The dinner will be curated together with the main guest and Chef Ian during the culinary discovery consultation. No menu is ever identical."],
  ["How many guests can we bring?", "6–10 guests. The entire estate hall is exclusively yours, with only a single sitting hosted per evening. We are also happy to work something out for you if you have less than 6 or more than 10 guests. Call us at 80710506 to have a discussion."],
  ["Is there any dress code and can we bring children along too?", "Dress as you pleased (you are friends in our home)! Children are most welcome. Please inform us well ahead if they are joining in the dinner so we can ensure kid-friendly furniture and cutlery sets. There is also a children gym for exploration too (an adult is required at all times to mind them)."],
  ["Are pets welcome at The Dinerworkshop?", "Yes, absolutely! As proud pawparents to a rescued dog and cat, our home and estate grounds are warmly open to your well-behaved furry family members. Please let us know in advance so we can ensure a comfortable setup for them as well."],
  ["Can you accommodate dietary requirements or allergies?", "Because every menu is fully bespoke, we seamlessly accommodate vegetarian, pescatarian, gluten-free, or specific dietary requirements with advance consultation."],
  ["May we request rare or premium ingredients?", "Certainly. During your culinary discovery consultation, we can incorporate specific luxury delicacies into your customized menu."],
  ["May we bring our personal wine collection?", "Absolutely. We offer complimentary corkage for the 1st bottle. There is also no cakeage charge as we love celebration."],
  ["Is private parking available?", "Yes, 2 private parking spaces are available within our estate grounds. More parking spaces are available further down the road."],
  ["Which days are you open?", "Tuesday through Sunday, 7:00 PM til late. Minimum 2 weeks advance reservation only."],
  ["How do we reserve an evening?", "Submit your preferred date and group size via our concierge page (at least 2 weeks in advance). A 50% non-refundable payment secures your exclusive evening on the calendar. Remaining 50% payment on the day of dining."],
  ["Where is The Dinerworkshop?", "17 Admiralty Road East, Singapore 759975, near Sembawang Park."],
  ["Can I hold an event in your estate grounds?", "Yes, the estate grounds and indoor space are available for events. Call us at 80710506 for a discussion."],
];

const PHONE = "80710506";

// the phone number in an answer can be tapped to call
function answer(text: string) {
  const parts = text.split(PHONE);
  return parts.map((p, i) => (
    <Fragment key={i}>
      {p}
      {i < parts.length - 1 && <a href="tel:+6580710506">{PHONE}</a>}
    </Fragment>
  ));
}

// the questions as the page shows them: the first one open, the rest closed
export function FaqList() {
  return (
    <>
      {FAQS.map(([q, a], i) => (
        <details className={"rv" + ["", " d1", " d2", " d3"][i % 4]} open={i === 0} key={q}>
          <summary>
            {q}
            <i></i>
          </summary>
          <p>
            {answer(a)}
          </p>
        </details>
      ))}
    </>
  );
}
