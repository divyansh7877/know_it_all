import { motion } from "motion/react";
import type { AppMode } from "./ModeToggle";

interface Props {
  mode: AppMode;
}

const objectItems = [
  { key: "hover", icon: "◎", text: "Hover to segment" },
  { key: "click", icon: "◉", text: "Click to identify" },
  { key: "esc", icon: "⎋", text: "ESC to dismiss" },
];

const groupItems = [
  { key: "snap", icon: "◉", text: "Snap to capture" },
  { key: "click", icon: "◎", text: "Click person to read" },
  { key: "match", icon: "♥", text: "Dating match (2+ people)" },
  { key: "esc", icon: "⎋", text: "ESC to dismiss" },
];

export default function InstructionBar({ mode }: Props) {
  const items = mode === "object" ? objectItems : groupItems;

  return (
    <motion.div
      initial={{ y: 20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 0.5, type: "spring", damping: 25 }}
      className="absolute bottom-5 left-1/2 -translate-x-1/2 z-30"
    >
      <div className="flex items-center gap-5 px-6 py-3 rounded-full bg-surface-glass backdrop-blur-xl border border-border-subtle">
        {items.map((item, i) => (
          <div key={item.key} className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="text-accent text-xs">{item.icon}</span>
              <span className="text-[12px] text-text-secondary tracking-wide">{item.text}</span>
            </div>
            {i < items.length - 1 && (
              <div className="w-px h-3 bg-border-subtle" />
            )}
          </div>
        ))}
      </div>
    </motion.div>
  );
}
