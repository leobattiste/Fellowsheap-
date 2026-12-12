"use client";
import { use, useEffect, useState } from "react";
import { ServiceView } from "@/components/service-view";
import { serviceIdByPath } from "@/lib/services-api";

/** Service page at /username/category/service-name. */
export default function ServiceByPath({ params }: { params: Promise<{ username: string; category: string; slug: string }> }) {
  const { username, slug } = use(params);
  const [id, setId] = useState<string | null | undefined>(undefined);
  useEffect(() => { serviceIdByPath(decodeURIComponent(username).replace(/^@/, ""), decodeURIComponent(slug)).then(setId); }, [username, slug]);
  if (id === undefined) return <div className="space-y-3 px-4 pt-2"><div className="h-5 w-40 animate-pulse rounded-full bg-cream-200" /><div className="h-8 w-2/3 animate-pulse rounded-full bg-cream-200" /></div>;
  return <ServiceView id={id} />;
}
