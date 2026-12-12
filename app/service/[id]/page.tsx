"use client";
import { use } from "react";
import { ServiceView } from "@/components/service-view";

export default function ServicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <ServiceView id={id} />;
}
