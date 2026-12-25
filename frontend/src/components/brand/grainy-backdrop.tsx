import * as React from "react";

/**
 * Shared dark-matte (#0E0E0E) backdrop with subtle lime ambient glow
 * and fine grainy film texture used on auth and loading screens.
 */
export function GrainyBackdrop() {
  const filterId = React.useId();

  return (
    <>
      <div className="pointer-events-none absolute left-1/2 -top-32 -translate-x-1/2 h-[380px] w-[520px] rounded-full bg-[#C2F13C]/[0.03] blur-[140px]" />
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.14] mix-blend-screen"
      >
        <filter id={filterId}>
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.9"
            numOctaves="4"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
          <feComponentTransfer>
            <feFuncR type="linear" slope="2.2" intercept="-0.65" />
            <feFuncG type="linear" slope="2.2" intercept="-0.65" />
            <feFuncB type="linear" slope="2.2" intercept="-0.65" />
          </feComponentTransfer>
        </filter>
        <rect width="100%" height="100%" filter={`url(#${filterId})`} />
      </svg>
    </>
  );
}
