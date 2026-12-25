/**
 * Unstructured raw client request text snippets to speed up manual testing.
 * These ONLY populate the textarea — no mock AI output exists anywhere in BriefReady.
 * Submitting sends the text directly to POST /api/briefs/generate.
 */
export interface SampleRequestPreset {
  id: string;
  label: string;
  hint: string;
  text: string;
}

export const SAMPLE_REQUEST_PRESETS: SampleRequestPreset[] = [
  {
    id: "coffee-roastery",
    label: "Coffee Roastery Subscriptions",
    hint: "Specialty coffee roastery e-commerce",
    text: `Hi team,

We run a small specialty coffee roastery and need a website where customers can browse our coffee beans and set up monthly subscriptions. We also want a simple admin page so our staff can pause or cancel a customer's subscription and update product prices.

Payments should go through Stripe. Customers should get an email whenever a subscription renews or fails.

Design-wise, it should look clean, warm, and modern — something memorable. Needs to load really fast on phones too.

Let us know what you think!`,
  },
  {
    id: "clinic-portal",
    label: "Dental Clinic Booking Portal",
    hint: "Healthcare clinic appointment portal",
    text: `Hey, we want to replace our phone-only booking workflow for two dental clinics. Patients should be able to view available time slots, book a cleaning or consultation, and reschedule up to 24 hours before their visit. Receptionists need a daily calendar view to confirm appointments and add walk-ins.

We'd like automated SMS reminders sent the day before. It must feel trustworthy and easy for older patients to use. Can we launch soon? We'll figure out exact colors later.`,
  },
];
