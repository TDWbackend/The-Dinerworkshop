import type { Metadata } from "next";

// What search engines and AI assistants read about the site: each page's address and share tags, the list of
// pages, and the labelled facts (a restaurant, its address, days, price, questions and answers).
// Every fact here is one the pages already show; change both together.

// The one real address of the site. Other copies of it (a preview, the old Vercel address) point here, so
// search engines count them all as this site.
export const ORIGIN = "https://www.thedinerworkshop.com";

export const OG = {
  type: "website" as const,
  siteName: "The Dinerworkshop",
  locale: "en_SG",
  images: [{ url: "/assets/og-home.jpg", width: 1200, height: 630, alt: "The Dinerworkshop: where heritage meets culinary curiosity" }],
};

// the public pages, in menu order: [path, name]
export const PAGES: [string, string][] = [
  ["/", "Home"],
  ["/about", "About Us"],
  ["/dining", "Dining"],
  ["/claypot", "Claypot Rice"],
  ["/classes", "Classes"],
  ["/contact", "Contact Us"],
  ["/terms", "Terms & Conditions"],
];

// a page's title, description, its one true address, and the same for shared links
export function pageMeta(path: string, title: string, description: string): Metadata {
  const url = ORIGIN + (path === "/" ? "" : path);
  return { title, description, alternates: { canonical: url }, openGraph: { ...OG, url, title, description } };
}

export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

const ID = ORIGIN + "/#restaurant";

export const restaurant = {
  "@context": "https://schema.org",
  "@type": "Restaurant",
  "@id": ID,
  name: "The Dinerworkshop",
  alternateName: "The Diner Workshop",
  slogan: "Where Heritage Meets Culinary Curiosity.",
  description: "Single-sitting private omakase dining in a historic 1923 Black & White colonial estate in Sembawang, Singapore. Cherished Hainanese family recipes studied, perfected and elevated by Chef Ian.",
  url: ORIGIN,
  image: [ORIGIN + "/assets/og-home.jpg", ORIGIN + "/assets/experience/house-dusk.jpg"],
  logo: ORIGIN + "/assets/logo.jpg",
  telephone: "+6580710506",
  address: {
    "@type": "PostalAddress",
    streetAddress: "17 Admiralty Road East",
    addressLocality: "Singapore",
    postalCode: "759975",
    addressCountry: "SG",
  },
  areaServed: "Singapore",
  hasMap: "https://www.google.com/maps?q=The+Dinerworkshop+Sembawang+Singapore",
  servesCuisine: ["Hainanese", "Omakase"],
  priceRange: "$150+ to $250+ per guest",
  currenciesAccepted: "SGD",
  // "7:00 PM til late", Tuesday to Sunday: one sitting per evening
  openingHoursSpecification: [{
    "@type": "OpeningHoursSpecification",
    dayOfWeek: ["Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
    opens: "19:00",
    closes: "23:59",
  }],
  acceptsReservations: "True",
  potentialAction: {
    "@type": "ReserveAction",
    target: { "@type": "EntryPoint", urlTemplate: ORIGIN + "/dining#book", actionPlatform: ["https://schema.org/DesktopWebPlatform", "https://schema.org/MobileWebPlatform"] },
    result: { "@type": "FoodEstablishmentReservation", name: "Reserve a private sitting" },
  },
  menu: ORIGIN + "/dining",
  maximumAttendeeCapacity: 10,
  amenityFeature: [
    { "@type": "LocationFeatureSpecification", name: "Complimentary BYOB for the first bottle", value: true },
    { "@type": "LocationFeatureSpecification", name: "No cakeage fee", value: true },
    { "@type": "LocationFeatureSpecification", name: "2 private parking spaces", value: true },
    { "@type": "LocationFeatureSpecification", name: "Pets welcome", value: true },
    { "@type": "LocationFeatureSpecification", name: "Children welcome", value: true },
    { "@type": "LocationFeatureSpecification", name: "Events on the estate grounds", value: true },
  ],
  sameAs: ["https://instagram.com/TheDinerworkshop"],
};

export const website = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": ORIGIN + "/#website",
  name: "The Dinerworkshop",
  alternateName: "The Diner Workshop",
  url: ORIGIN,
  inLanguage: "en-SG",
  publisher: { "@id": ID },
};

// where a page sits: Home › this page
export function crumbs(path: string) {
  const name = (PAGES.find(p => p[0] === path) || [path, path])[1];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: ORIGIN },
      { "@type": "ListItem", position: 2, name, item: ORIGIN + path },
    ],
  };
}

// questions and answers, exactly as the page shows them
export function faqPage(faqs: [string, string][]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
}

// the two claypot rice editions on the Claypot page
export const claypot = [
  ["The ‘Tasting’ Edition", "Serves 2–4 guests", 80],
  ["The ‘Grand’ Edition", "Serves 6–8 guests", 150],
].map(([name, serves, price]) => ({
  "@context": "https://schema.org",
  "@type": "Product",
  name: "Signature Claypot Rice: " + name,
  description: serves + ". An homage to grandma, Po Po’s recipe, elevated with a subtle Japanese nuance. Private takeaway: order one week in advance, pick up is every Monday.",
  image: ORIGIN + "/assets/claypot.png",
  brand: { "@type": "Brand", name: "The Dinerworkshop" },
  offers: {
    "@type": "Offer",
    url: ORIGIN + "/claypot",
    price,
    priceCurrency: "SGD",
    availability: "https://schema.org/PreOrder",
    seller: { "@id": ID },
  },
}));
