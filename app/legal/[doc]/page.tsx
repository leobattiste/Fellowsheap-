import { notFound } from "next/navigation";
import { NavBar } from "@/components/ui";

const DOCS: Record<string, { title: string; body: [string, string][] }> = {
  faq: {
    title: "FAQs",
    body: [
      ["Who can start a campaign?", "Any college student who verifies their enrollment with a school email address ending in .edu."],
      ["What can I raise money for?", "Everyday essentials: food, housing, utilities, transportation, tuition and fees, books and supplies, technology, health, personal care, clothing, childcare and emergencies."],
      ["How are campaigns checked?", "Every campaign is reviewed by our team before it goes live. Students can attach private documents that only reviewers see."],
      ["Where does my donation go?", "Straight to the student's own Stripe account, then to their bank. Stripe deducts card processing fees. Tips to Fellowsheap are optional."],
      ["Are donations tax-deductible?", "No. Donations are personal gifts to students, not to a charity."],
      ["Do I need to donate to send a message?", "No. Anyone can message a student, and no student ever has to reply. First messages arrive as requests the student can accept, decline or block."],
      ["Can I donate anonymously?", "Yes. Turn on Donate anonymously and your name won't be shown on the campaign."],
      ["How do I report something?", "Use the three-dots menu on any campaign, profile or conversation and choose Report. Our team reviews every report."],
    ],
  },
  about: {
    title: "About Fellowsheap",
    body: [
      ["Our mission", "Help college students afford the essentials so they can stay focused on their education."],
      ["What it is", "A platform connecting college students in need with people who want to support them. Students raise funds for everyday necessities, while supporters can contribute, connect and offer encouragement throughout their educational journey."],
      ["Who can fundraise", "Anyone can join, donate, message and save campaigns. To start a campaign, you verify your college enrollment with a school email address ending in .edu."],
      ["Reviewed campaigns", "Every campaign is reviewed by our team before it goes live. Students can attach private documents, like a rent notice or bill, that only reviewers see."],
      ["Where the money goes", "Donations go to the student's own Stripe account and then to their bank. Card processing fees are deducted by Stripe. Optional tips support Fellowsheap."],
      ["Not a charity", "Fellowsheap isn't a charity and campaigns aren't charities. Donations are personal gifts to students and aren't tax-deductible."],
    ],
  },
  guidelines: {
    title: "Community guidelines",
    body: [
      ["Be truthful", "Campaigns must describe a real, current need for an everyday essential. Misleading campaigns are removed, and donations may be refunded."],
      ["Essentials only", "Campaigns cover things like food, housing, utilities, transportation, tuition, books, technology, health, personal care, clothing, childcare and emergencies."],
      ["Donations never buy attention", "Donating never requires a student to reply, meet, or stay in touch. Students never owe anyone a response."],
      ["Respectful messages", "Harassment, romantic or sexual advances, and pressure of any kind aren't allowed. Use Decline, Block and Report whenever you need to."],
      ["Keep money on Fellowsheap", "Don't ask for or send money through other apps. Payments made outside Fellowsheap aren't protected and can get a campaign removed."],
      ["Protect privacy", "Don't post addresses, phone numbers, account numbers or other people's private details in campaigns, updates or messages."],
      ["Adults only", "Everyone on Fellowsheap is 18 or older."],
      ["Emergencies", "Fellowsheap isn't an emergency service. If you're in danger, call 911. For a mental health crisis, call or text 988."],
    ],
  },
  terms: {
    title: "Terms of service",
    body: [
      ["Draft", "These terms are a placeholder pending legal review and must be finalized before real donations are processed."],
      ["Accounts", "You must be 18 or older and give accurate information. You're responsible for activity on your account."],
      ["Campaigns", "Students must be currently enrolled and may only raise funds for the need they describe. Fellowsheap may review, decline, pause or close any campaign."],
      ["Donations", "Donations are voluntary gifts to the student, processed by Stripe, and aren't tax-deductible. Fellowsheap doesn't guarantee how funds are used. Refund requests are handled case by case."],
      ["Fees", "Fellowsheap charges students no platform fee. Stripe card processing fees apply. Donors may add an optional tip to Fellowsheap."],
      ["Conduct", "Use of Fellowsheap requires following the Community Guidelines."],
    ],
  },
  privacy: {
    title: "Privacy policy",
    body: [
      ["Draft", "This policy is a placeholder pending legal review."],
      ["What's public", "Your name, username, profile photo, bio, college (if you add it), campaigns, updates and the donations you make under your name."],
      ["What's private", "Your email, school email, birthday, supporting documents, payout and bank details, and anonymous donations."],
      ["Supporting documents", "Documents you attach to a campaign are visible only to you and the Fellowsheap review team."],
      ["Payments", "Card and bank details are handled by Stripe and never stored by Fellowsheap."],
      ["Messages", "Messages are private between the two people in a conversation. They are stored to keep a record in case of reports, and are screened for safety."],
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
