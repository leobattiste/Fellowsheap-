"use client";

/** Pill rows used by Edit profile and the service editor. */
export function Field({ label, value, onChange, prefix, placeholder }: { label: string; value: string; onChange: (v: string) => void; prefix?: string; placeholder?: string }) {
  return (
    <label className="row-card flex min-h-[46px] items-center gap-3 rounded-full border border-line p-4">
      <span className="w-24 text-headline">{label}</span>
      <span className="flex min-w-0 flex-1 items-center justify-end gap-0.5">
        {prefix && <span className="text-body text-charcoal-60">{prefix}</span>}
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
          className="min-w-0 flex-1 bg-transparent text-right text-body text-charcoal-60 placeholder:text-charcoal/40 focus:text-charcoal focus:outline-none" />
      </span>
    </label>
  );
}

export function Select({ label, value, onChange, options, placeholder = "Not set" }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][]; placeholder?: string }) {
  return (
    <label className="row-card flex min-h-[46px] items-center gap-3 rounded-full border border-line p-4">
      <span className="w-24 text-headline">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="min-w-0 flex-1 appearance-none bg-transparent text-right text-body text-charcoal-60 focus:text-charcoal focus:outline-none" style={{ textAlignLast: "right" }}>
        <option value="">{placeholder}</option>
        {options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
      </select>
    </label>
  );
}
