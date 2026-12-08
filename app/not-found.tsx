import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-start px-4 pt-6">
      <p className="text-subhead text-charcoal-60">Page not found</p>
      <h1 className="mt-1 text-largetitle font-bold">This page doesn&apos;t exist</h1>
      <p className="mt-2 text-body text-charcoal-60">The link may be old, or the campaign may have been removed.</p>
      <div className="mt-5 flex gap-2">
        <Link href="/explore" className="grid h-[46px] place-items-center rounded-full bg-forest px-5 text-body text-cream">Find campaigns</Link>
        <Link href="/help" className="grid h-[46px] place-items-center rounded-full border border-line px-5 text-body">Get help</Link>
      </div>
    </div>
  );
}
