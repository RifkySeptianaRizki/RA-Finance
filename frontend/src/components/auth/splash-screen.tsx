import * as React from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { LogoMark } from "@/components/brand/logo";
import { GrainyBackdrop } from "@/components/brand/grainy-backdrop";
import { getBrandEntrance } from "@/components/brand/splash-sync";

let hasPlayed = false;

export function SplashScreen() {
  const [show, setShow] = React.useState(!hasPlayed);
  const [entrance] = React.useState(() => getBrandEntrance());
  const reduceMotion = useReducedMotion();

  React.useEffect(() => {
    if (hasPlayed) return;
    const t = setTimeout(() => {
      hasPlayed = true;
      setShow(false);
    }, reduceMotion ? 350 : 1350);
    return () => clearTimeout(t);
  }, [reduceMotion]);

  const animateDepth = !reduceMotion && entrance.progress < 1;
  const initialScale = (0.84 + entrance.progress * 0.16).toFixed(4);
  const initialBlur = ((1 - entrance.progress) * 6).toFixed(2);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{
            duration: reduceMotion ? 0.15 : 0.42,
            ease: [0.23, 1, 0.32, 1],
          }}
          className="fixed inset-0 z-[100] isolate flex flex-col items-center justify-center overflow-hidden bg-[#090909]"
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
            exit={
              reduceMotion
                ? {
                    opacity: 0,
                    transition: { duration: 0.15, ease: [0.23, 1, 0.32, 1] },
                  }
                : {
                    opacity: 0,
                    transform: "scale(1.04)",
                    filter: "blur(2px)",
                    transition: { duration: 0.42, ease: [0.23, 1, 0.32, 1] },
                  }
            }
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
        </motion.div>
      )}
    </AnimatePresence>
  );
}
