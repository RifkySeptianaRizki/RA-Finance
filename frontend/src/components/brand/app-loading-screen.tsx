import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { LogoMark } from "./logo";
import { GrainyBackdrop } from "./grainy-backdrop";
import { getBrandEntrance } from "./splash-sync";

interface AppLoadingScreenProps {
  label?: string;
}

export function AppLoadingScreen({
  label = "Memuat RA Finance",
}: AppLoadingScreenProps) {
  const reduceMotion = useReducedMotion();
  const [entrance] = React.useState(() => getBrandEntrance());

  const animateDepth = !reduceMotion && entrance.progress < 1;
  const initialScale = (0.84 + entrance.progress * 0.16).toFixed(4);
  const initialBlur = ((1 - entrance.progress) * 6).toFixed(2);

  return (
    <div
      role="status"
      aria-live="polite"
      className="relative isolate flex min-h-dvh w-full flex-col items-center justify-center overflow-hidden bg-[#090909] px-6 text-foreground"
    >
      <GrainyBackdrop />

      <motion.div
        initial={{
          opacity: entrance.progress,
          ...(animateDepth
            ? {
                transform: `scale(${initialScale})`,
                filter: `blur(${initialBlur}px)`,
              }
            : {}),
        }}
        animate={{
          opacity: 1,
          ...(animateDepth
            ? {
                transform: "scale(1)",
                filter: "blur(0px)",
              }
            : {}),
        }}
        transition={{
          duration: reduceMotion
            ? Math.min(0.2, entrance.durationSec)
            : entrance.durationSec,
          ease: [0.23, 1, 0.32, 1],
        }}
        className="relative z-10 flex flex-col items-center gap-4 will-change-[transform,opacity,filter]"
      >
        <LogoMark className="h-20 w-20 drop-shadow-[0_0_40px_rgba(194,241,60,0.6)]" />
        <span className="font-brand text-2xl tracking-wide text-[#C2F13C]">
          Finance
        </span>
      </motion.div>

      <span className="sr-only">{label}</span>
    </div>
  );
}
