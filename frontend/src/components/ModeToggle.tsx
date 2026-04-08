import { motion } from "motion/react";

export type AppMode = "object" | "group";

interface Props {
  mode: AppMode;
  onToggle: (mode: AppMode) => void;
}

const modes: { key: AppMode; label: string }[] = [
  { key: "object", label: "Object" },
  { key: "group", label: "Group Photo" },
];

export default function ModeToggle({ mode, onToggle }: Props) {
  return (
    <div className="absolute top-5 right-6 z-40">
      <div className="flex items-center rounded-full bg-surface-glass backdrop-blur-xl border border-border-subtle p-1">
        {modes.map((m) => (
          <button
            key={m.key}
            onClick={() => onToggle(m.key)}
            className="relative px-4 py-1.5 text-[12px] font-medium tracking-wide rounded-full transition-colors cursor-pointer"
          >
            {mode === m.key && (
              <motion.div
                layoutId="mode-pill"
                className="absolute inset-0 rounded-full bg-accent/20 border border-accent/40"
                transition={{ type: "spring", damping: 25, stiffness: 300 }}
              />
            )}
            <span
              className={`relative z-10 ${
                mode === m.key ? "text-accent" : "text-text-secondary"
              }`}
            >
              {m.label}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
