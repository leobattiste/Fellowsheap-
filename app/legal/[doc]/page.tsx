import { notFound } from "next/navigation";
import { NavBar } from "@/components/ui";

// DRAFT for legal review. Rent a College Student is a marketplace; have a lawyer review before launch.
const DOCS: Record<string, { title: string; body: [string, string][] }> = {
  about: {
    title: "About Rent a College Student",
    body: [
      ["What we do", "Rent a College Student (racs) is a marketplace where people hire verified college students for everyday help, skills and companionship, and where students earn money on their own schedule."],
      ["Who offers services", "College students aged 18 or older who confirm a school email address. Students choose their own services, prices and availability, and can offer services in more than one category."],
      ["How booking works", "A client sends a request. When the student accepts, the client pays through Stripe. The money is held until the client marks the job complete, then it's paid to the student in full."],
      ["What we check", "We confirm school emails, review every service with a subcategory the student added before it goes live, and review reports from students and clients. We don't run background checks unless we say so."],
      ["Contact", "Questions or concerns: use Report in the app or the FAQs page."],
    ],
  },
  guidelines: {
    title: "Community guidelines",
    body: [
      ["Lawful, non-sexual services only", "Every service must be legal where it happens and must not be sexual in any way. Offering, requesting or hinting at sexual services gets the account removed."],
      ["Companionship is platonic", "Companionship means conversation, activities and company, nothing more. Meet in public places or online. Students can end a booking at any time if they feel unsafe."],
      ["No regulated or dangerous work", "No services that need a license you don't hold (such as electrical work, driving for hire or medical care), and nothing dangerous, such as work at heights or with hazardous materials."],
      ["No academic dishonesty", "Tutoring and study help are welcome. Doing someone's graded assignments, exams or applications is not."],
      ["Pay in the app", "Book and pay through Rent a College Student. Payments arranged outside the app aren't protected, and asking for them breaks these rules."],
      ["Respect and safety", "No harassment, discrimination, threats or pressure. Share only what's needed for the job. If anything feels wrong, leave, then report it."],
      ["Reviews", "Reviews must be honest and about the booking. Don't offer anything in exchange for a review."],
      ["Enforcement", "We may hide services, cancel bookings, hold payments during a review or remove accounts that break these guidelines."],
    ],
  },
  terms: {
    title: "Terms of service",
    body: [
      ["Agreement", "By using Rent a College Student you agree to these terms and our community guidelines. You must be 18 or older."],
      ["Our role", "We provide the marketplace. Students are independent and are not our employees or agents. Each booking is an agreement between the client and the student."],
      ["Students", "Students must confirm a school email, describe services accurately, set their own prices and availability, show up as agreed and follow the guidelines. Students are responsible for their own taxes."],
      ["Clients", "Clients must describe the job accurately, provide a safe place to work, and pay through the app."],
      ["Payments and fees", "Clients pay when the student accepts a request. We hold the payment until the client marks the job complete, then pay the full amount to the student. There are no booking fees. Students pay a one-time application fee when they apply to offer services. Stripe processes all payments."],
      ["Cancellations and refunds", "Either side can cancel before the job starts. If the booking was paid, the client is refunded. If a job wasn't done as agreed, report it before marking it complete and we'll review it."],
      ["Disputes", "We review disputes using booking details, messages and reports, and may refund, pay out or split the payment. Our decision on payments held by us is final, without limiting any rights you have by law."],
      ["Content", "You own what you post and give us permission to display it to run the service. Don't post anything you don't have the right to share."],
      ["Liability", "We don't guarantee any student, client or job. To the extent the law allows, we're not liable for injury, loss or damage arising from a booking, and our total liability is limited to the application fee you paid us, if any."],
      ["Ending your account", "You can delete your account at any time in Settings. We may suspend or remove accounts that break these terms."],
      ["Changes", "If we make significant changes, we'll tell you in the app or by email before they take effect."],
    ],
  },
  privacy: {
    title: "Privacy policy",
    body: [
      ["What we collect", "Your account details, school email, profile, services, bookings, messages, reviews and reports, plus basic device and usage information."],
      ["What others see", "Your name, username, photo, bio, services and reviews are public. Your school details, links and gallery are public too, unless you make your profile private in Privacy; then only people you've messaged or booked with see them. Booking details are shared only with the other person on the booking. Your school email is never shown."],
      ["Payments", "Stripe processes payments and payouts. We never see full card or bank numbers."],
      ["How we use it", "To run the marketplace, verify students, process bookings and payments, keep people safe, send notifications you've chosen and improve the service. We don't sell your information."],
      ["Who we share it with", "Service providers that help us run the app (hosting, email, payments, error tracking), and authorities when the law requires it or someone's safety is at risk."],
      ["Your choices", "You can edit your profile, change notification settings, block people and delete your account in Settings."],
      ["Age", "Rent a College Student is for people 18 and older. We don't knowingly collect information from anyone younger."],
      ["Changes", "If we make significant changes, we'll tell you in the app or by email before they take effect."],
    ],
  },
  safety: {
    title: "Safety tips",
    body: [
      ["Before a booking", "Read the student's profile and reviews. Agree on the details in Messages, so there's a record."],
      ["Meeting in person", "For companionship, meet in a public place. Tell a friend where you'll be. Students can bring a friend for jobs at someone's home."],
      ["During the job", "Anyone can leave if they feel unsafe. In an emergency, call 911 first."],
      ["Money", "Only pay through the app. Never send money by Zelle, Venmo, Cash App or gift cards for a booking."],
      ["After", "If something went wrong, don't mark the booking complete. Report it, and we'll review it."],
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
