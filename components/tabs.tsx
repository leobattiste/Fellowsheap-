"use client";

import { useRef } from "react";
import clsx from "clsx";

export function Tabs<T extends string>({ id, label, options, value, onChange, className }: {
  id: string; label: string; options: { value: T; label: string }[];
  value: T; onChange: (value: T) => void; className?: string;
}) {
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  return <div className={clsx("text-tabs no-scrollbar", className)} role="tablist" aria-label={label}>
    {options.map((option, index) => <button key={option.value} type="button" role="tab"
      id={`${id}-tab-${option.value}`} aria-controls={`${id}-panel-${option.value}`}
      aria-selected={value === option.value} tabIndex={value === option.value ? 0 : -1}
      ref={element => { buttons.current[index] = element; }} className="text-tab"
      onClick={() => onChange(option.value)} onKeyDown={event => {
        const next = event.key === "ArrowRight" ? (index + 1) % options.length
          : event.key === "ArrowLeft" ? (index - 1 + options.length) % options.length
          : event.key === "Home" ? 0 : event.key === "End" ? options.length - 1 : null;
        if (next === null) return;
        event.preventDefault(); onChange(options[next].value); buttons.current[next]?.focus();
        buttons.current[next]?.scrollIntoView({ block: "nearest", inline: "nearest" });
      }}>{option.label}</button>)}
  </div>;
}

export function TabPanel({ id, value, selected, children, className }: {
  id: string; value: string; selected: string; children: React.ReactNode; className?: string;
}) {
  return <div role="tabpanel" id={`${id}-panel-${value}`} aria-labelledby={`${id}-tab-${value}`}
    hidden={selected !== value} tabIndex={0} className={className}>{children}</div>;
}
