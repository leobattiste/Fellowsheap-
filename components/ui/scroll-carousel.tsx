"use client";

import * as React from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

/**
 * Pinned horizontal carousel: while the page scrolls down, the section stays on screen
 * and the row of cards slides left; the page moves on once the last card is in view.
 * With reduced motion it is a normal swipeable row.
 */
export function ScrollCarousel({ header, items }: { header: React.ReactNode; items: [string, string][] }) {
  const outer = React.useRef<HTMLDivElement>(null);
  const view = React.useRef<HTMLDivElement>(null);
  const track = React.useRef<HTMLUListElement>(null);
  const reduce = useReducedMotion();
  const [dist, setDist] = React.useState(0);
  const [vw, setVw] = React.useState(0);
  // Cards slide in from the right screen edge as the section arrives, travel while it is pinned,
  // then keep sliding out past the left edge as the section leaves.
  const pin = useScroll({ target: outer, offset: ["start start", "end end"] }).scrollYProgress;
  const enter = useScroll({ target: outer, offset: ["start end", "start start"] }).scrollYProgress;
  const leave = useScroll({ target: outer, offset: ["end end", "end start"] }).scrollYProgress;
  const xPin = useTransform(pin, [0.05, 0.95], [0, -dist]);
  const xIn = useTransform(enter, [0, 1], [vw, 0]);
  const xOut = useTransform(leave, [0, 1], [0, -vw]);
  const x = useTransform(() => xPin.get() + xIn.get() + xOut.get());

  React.useEffect(() => {
    const measure = () => {
      if (!view.current || !track.current) return;
      setDist(Math.max(0, track.current.scrollWidth - view.current.clientWidth));
      setVw(view.current.clientWidth);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (view.current) ro.observe(view.current);
    if (track.current) ro.observe(track.current);
    return () => ro.disconnect();
  }, []);

  const cards = items.map(([name, text]) => (
    <li key={name} className="w-[280px] shrink-0 rounded-[20px] border border-line p-5 sm:w-[320px]">
      <h3 className="text-[20px] font-semibold leading-[1.25] tracking-[-0.02em]">{name}</h3>
      <p className="mt-2 text-[16px] leading-[1.6] text-charcoal-60">{text}</p>
    </li>
  ));

  if (reduce) {
    return (
      <div>
        {header}
        <div ref={view} className="mt-10 md:mt-14"><ul ref={track} className="flex snap-x gap-2.5 overflow-x-auto pb-2 [&>li]:snap-start">{cards}</ul></div>
      </div>
    );
  }
  // 1px of vertical scroll moves the row ~1px sideways, so cards pass at reading speed.
  return (
    <div ref={outer} style={{ height: `calc(100svh + ${dist}px)` }}>
      <div className="sticky top-0 flex h-[100svh] flex-col justify-center">
        {header}
        <div ref={view} className="-mx-5 mt-10 overflow-hidden sm:-mx-8 md:mt-14 lg:-mx-12">
          <motion.ul ref={track} style={{ x }} className="flex w-max gap-2.5 px-5 sm:px-8 lg:px-12">{cards}</motion.ul>
        </div>
      </div>
    </div>
  );
}
