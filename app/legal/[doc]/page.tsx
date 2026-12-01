import { notFound } from "next/navigation";
import { NavBar } from "@/components/ui";

const DOCS: Record<string, { title: string; body: [string, string][] }> = {
  guidelines: {
    title: "Community guidelines",
    body: [
      ["Platonic only", "Fellowsheap is for non-romantic companionship. Romantic, sexual or escort services, and requests for them, are prohibited and lead to removal."],
      ["Adults only", "Everyone on Fellowsheap is 18 or older and verifies their identity and age before booking or offering sessions."],
      ["Meet in public", "In-person sessions take place in public settings such as cafés, parks, museums and venues."],
      ["Respect boundaries", "Each Fellow sets their own boundaries. Pressure, coercion, harassment and threats aren't tolerated."],
      ["Stay on the platform", "Keep messages and payments inside Fellowsheap so both people are protected if something goes wrong."],
      ["Not a substitute for care", "Companionship isn't therapy, professional caregiving, medical assistance or crisis counseling. In an emergency, call 911. For a mental health crisis, call or text 988."],
      ["Honest reviews", "Review the experience, not the person's appearance. Retaliatory reviews are removed."],
    ],
  },
  terms: {
    title: "Terms of service",
    body: [
      ["Draft", "These terms are a placeholder pending legal review and must be finalized before live bookings open."],
      ["Membership", "Membership is billed monthly or annually and renews until cancelled. Bookings are paid separately to Fellows."],
      ["Bookings", "Payment is collected when a Fellow accepts a request. Cancellation and refund rules will be published here."],
      ["Conduct", "Use of Fellowsheap requires following the Community Guidelines."],
    ],
  },
  privacy: {
    title: "Privacy policy",
    body: [
      ["Draft", "This policy is a placeholder pending legal review."],
      ["What we show", "Profiles show first name and last initial, city and the details you add. Home addresses, legal surnames, phone numbers and identity documents are never displayed."],
      ["Verification", "Identity documents are processed by our verification partner and aren't stored on your profile."],
      ["Messages", "Messages are stored to keep a record in case of disputes and are screened for safety."],
    ],
  },
};

export default async function Legal({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  const d = DOCS[doc];
  if (!d) notFound();
  return (
    <>
      <NavBar title={d.title} back />
      <article className="space-y-5 px-5 pb-10 pt-2">
        {d.body.map(([h, p]) => (
          <section key={h}>
            <h2 className="text-headline">{h}</h2>
            <p className="mt-1 text-body leading-6 text-charcoal/80">{p}</p>
          </section>
        ))}
      </article>
    </>
  );
}
