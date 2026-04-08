import { motion } from "motion/react";

export default function LoadingOverlay() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-40 flex items-center justify-center pointer-events-none"
    >
      {/* Radial pulse behind */}
      <div className="absolute w-64 h-64 rounded-full bg-accent/10 animate-ping" style={{ animationDuration: "2s" }} />

      <div className="relative flex flex-col items-center gap-4">
        {/* Spinner */}
        <div className="relative w-16 h-16">
          <motion.div
            className="absolute inset-0 rounded-full border-2 border-accent/20"
          />
          <motion.div
            className="absolute inset-0 rounded-full border-2 border-transparent border-t-accent"
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1, ease: "linear" }}
          />
          <motion.div
            className="absolute inset-2 rounded-full border border-transparent border-b-accent-warm"
            animate={{ rotate: -360 }}
            transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
          />
        </div>

        {/* Text */}
        <motion.p
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-sm font-medium tracking-[0.15em] uppercase text-accent"
        >
          Identifying
          <motion.span
            animate={{ opacity: [0, 1, 0] }}
            transition={{ repeat: Infinity, duration: 1.5 }}
          >
            ...
          </motion.span>
        </motion.p>
      </div>
    </motion.div>
  );
}
