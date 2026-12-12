export class PaymentError extends Error {
  constructor(message: string, public status = 400, public code?: string) { super(message); }
}

export const isUuid = (v: unknown): v is string => typeof v === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
export const stripeId = (v: string | { id: string } | null | undefined) => typeof v === "string" ? v : v?.id ?? null;
