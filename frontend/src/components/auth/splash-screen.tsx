import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LogoMark } from "@/components/brand/logo";
import { GrainyBackdrop } from "@/components/brand/grainy-backdrop";

let hasPlayed = false;

export function SplashScreen() {
  const [show, setShow] = React.useState(!hasPlayed);

  React.useEffect(() => {
    if (hasPlayed) return;
    const t = setTimeout(() => {
      hasPlayed = true;
      setShow(false);
    }, 1500);
    return () => clearTimeout(t);
  }, []);

  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-[#090909]"
        >
          <GrainyBackdrop />
          <motion.div
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="relative z-10 flex flex-col items-center gap-4"
          >
            <LogoMark className="h-20 w-20 drop-shadow-[0_0_40px_hsl(var(--primary)/0.6)]" />
            <motion.span
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, duration: 0.4 }}
              className="font-brand text-2xl tracking-wide text-[#C2F13C]"
            >
              Finance
            </motion.span>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
