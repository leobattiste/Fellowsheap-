import { notFound } from "next/navigation";
import { NavBar } from "@/components/ui";

const DOCS: Record<string, { title: string; body: [string, string][] }> = {
  partnership: {
    title: "Partnership",
    body: [
      ["Partner with Fellowsheap", "We work with colleges, student organizations, local businesses and foundations who want to help students afford the essentials."],
      ["Colleges and student services", "Point students to Fellowsheap alongside your emergency aid, food pantry and basic-needs programs, and help us confirm enrollment."],
      ["Businesses", "Match donations, sponsor a category like groceries or textbooks, or offer discounts to verified students."],
      ["Foundations and nonprofits", "Fund campaigns in a category or region, or co-design programs for students facing a specific need."],
      ["Get in touch", "Email partners@fellowsheap.com with a little about your organization and what you'd like to do."],
    ],
  },
  about: {
    title: "About Fellowsheap",
    body: [
      ["Our mission", "Help college students afford the essentials so they can stay focused on their education."],
      ["What it is", "A platform connecting college students in need with people who want to support them. Students raise funds for everyday necessities, while supporters can contribute, connect and offer encouragement throughout their educational journey."],
      ["Who can fundraise", "Anyone can join, donate, message and save campaigns. To start a campaign, you verify your college enrollment with a school email address ending in .edu."],
      ["Reviewed campaigns", "Every campaign is reviewed by our team before it goes live."],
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
      ["Last updated", "December 7, 2026. By creating an account or donating, you agree to these terms. If you don't agree, don't use Fellowsheap."],
      ["Who can use Fellowsheap", "You must be 18 or older and able to form a binding agreement. You agree to give accurate information and keep your sign-in details secure. You're responsible for activity on your account."],
      ["Students and campaigns", "Only students who verify a school email they control can create campaigns. You may raise money only for the essential need you describe, and you must use the money for that purpose. Campaigns are reviewed before they go live, and Fellowsheap may decline, edit for safety, pause or close any campaign at any time."],
      ["Accuracy", "Everything in a campaign, update or message must be true and not misleading. Don't impersonate anyone or raise money on someone else's behalf. Campaigns that mislead donors are removed, and we may cooperate with payment providers and authorities when fraud is suspected."],
      ["Donations", "Donations are voluntary gifts to the student. They are processed by Stripe and paid to the student's connected account. They aren't tax-deductible, and they don't buy goods, services or a reply. Fellowsheap doesn't guarantee that a campaign reaches its goal or how a student ultimately uses the money."],
      ["Refunds", "Donations are generally final. If you think a donation was made in error or a campaign is fraudulent, report it within 30 days and we'll review it with Stripe. Refunds, when granted, come from the student's balance."],
      ["Fees", "Fellowsheap charges students no platform fee. Stripe's card processing fees are deducted from each donation. Donors may add an optional tip that goes to Fellowsheap to keep the platform running."],
      ["Payouts", "Students receive money through Stripe and must complete Stripe's identity and bank checks. Stripe's own terms apply to payouts. Fellowsheap may hold or reverse a payout when a campaign is under review for fraud or a payment is disputed."],
      ["Your content", "You keep ownership of what you post. You give Fellowsheap permission to host, display and share it on Fellowsheap and in links to your campaign, only to run and promote the service. Remove a campaign or update and we stop showing it, apart from copies kept for safety and legal records."],
      ["Conduct", "Follow the Community Guidelines. Harassment, threats, hateful content, sexual content, spam, and asking for money outside Fellowsheap aren't allowed. We may remove content or suspend accounts that break these rules."],
      ["Ending your account", "You can delete your account in Settings at any time. We may suspend or close accounts that break these terms. Records of completed donations are kept as described in the Privacy policy."],
      ["Disclaimers", "Fellowsheap is provided as is. We work to keep it safe and available, but we can't promise it will be error-free or uninterrupted. To the extent the law allows, Fellowsheap isn't liable for indirect or consequential losses, or for more than the fees you paid to Fellowsheap in the past 12 months."],
      ["Changes", "We may update these terms. If changes are significant, we'll let you know in the app or by email before they take effect. Using Fellowsheap after that means you accept the updated terms."],
      ["Contact", "Questions about these terms: support@fellowsheap.com."],
    ],
  },
  privacy: {
    title: "Privacy policy",
    body: [
      ["Last updated", "December 8, 2026. This policy explains what Fellowsheap collects, why, and the choices you have."],
      ["What we collect", "Your account email and password (stored securely by our sign-in provider), your name, username, photo, bio and college, your school email if you verify one, campaigns, updates and messages you create, and the donations you make or receive."],
      ["What's public", "Your name, username, profile photo, bio, college, campaigns, campaign location, updates, followers, and donations you make under your name."],
      ["What's private", "Your email address, school email, payout and bank details, messages, and donations you make anonymously."],
      ["Payments", "Card and bank details go directly to Stripe and are never stored by Fellowsheap. Stripe shares with us what's needed to record a donation, like the amount and the campaign."],
      ["How we use it", "To run your account, show campaigns, process donations and payouts, verify students, send codes and notifications you've turned on, keep people safe, investigate reports and fraud, and fix problems."],
      ["Launch updates", "If you join our launch list, we collect your email address and the time and version of your consent. We use this information only to send Fellowsheap launch updates, including when giving opens. We keep it until you unsubscribe, request deletion, or the launch update purpose ends. To withdraw consent or request deletion before emails are sent, contact privacy@fellowsheap.com. We also keep temporary keyed hashes of network addresses and request counts to prevent signup abuse; expired rate-limit records are cleared on subsequent signup requests."],
      ["Messages and safety", "Messages are private between the people in a conversation. They're checked automatically for unsafe content and can be reviewed by our team when someone reports them."],
      ["Service providers", "We use Supabase (database and sign-in), Stripe (payments), Resend (email), Vercel (hosting) and Sentry (error reports). They process data only to provide their service to us. Error reports hide on-screen text and images."],
      ["We don't sell your data", "We don't sell or rent personal information, and we don't use it for third-party advertising."],
      ["How long we keep it", "We keep your information while your account is open. When you delete your account, we remove your profile, campaigns and messages. We keep donation and payout records as long as the law requires, usually up to 7 years."],
      ["Your choices", "You can edit your profile, change notification settings, block people, and delete your account in Settings. To get a copy of your data or ask a privacy question, email privacy@fellowsheap.com."],
      ["Age", "Fellowsheap is for people 18 and older. We don't knowingly collect information from anyone younger."],
      ["Changes", "If we make significant changes, we'll tell you in the app or by email before they take effect."],
    ],
  },
};

export default async function Legal({ params }: { params: Promise<{ doc: string }> }) {
  const { doc } = await params;
  const d = DOCS[doc];
  if (!d) notFound();
  const slug = (h: string) => h.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
  return (
    // Desktop: the text column keeps a reading width; a contents list stays in view on the right
    <div className="lg:!max-w-none lg:grid lg:grid-cols-[minmax(0,680px)_240px] lg:items-start lg:gap-x-16">
      <div className="min-w-0">
        <NavBar title={d.title} />
        <article className="space-y-5 px-4 pb-10 pt-2">
          {d.body.map(([h, p]) => (
            <section key={h} id={slug(h)} className="scroll-mt-6">
              <h2 className="text-headline">{h}</h2>
              <p className="mt-1 text-body leading-6 text-charcoal/80">{p}</p>
            </section>
          ))}
        </article>
      </div>
      <nav aria-label="Contents" className="hidden lg:sticky lg:top-6 lg:block lg:pt-3">
        <p className="text-subhead font-semibold">Contents</p>
        <ul className="mt-2 flex flex-col border-l border-line">
          {d.body.map(([h]) => (
            <li key={h}><a href={`#${slug(h)}`} className="-ml-px block border-l border-transparent py-1.5 pl-4 text-subhead text-charcoal-60 hover:border-forest hover:text-charcoal">{h}</a></li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
