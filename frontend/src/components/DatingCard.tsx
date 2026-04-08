import { motion, AnimatePresence } from "motion/react";

interface Props {
  text: string | null;
  personA: number | null;
  personB: number | null;
  onDismiss: () => void;
}

interface ParsedDating {
  person1Vibe: string;
  person2Vibe: string;
  compatibilityScore: string;
  chemistryType: string;
  firstDate: string;
  forecast: string;
  warning: string;
  raw: string;
}

function parseDatingResponse(text: string): ParsedDating {
  const result: ParsedDating = {
    person1Vibe: "",
    person2Vibe: "",
    compatibilityScore: "",
    chemistryType: "",
    firstDate: "",
    forecast: "",
    warning: "",
    raw: text,
  };

  const patterns: [keyof ParsedDating, RegExp][] = [
    ["person1Vibe", /\*\*Person 1 Vibe\*\*:\s*(.+?)(?=\n\*\*|\n-\s*\*\*|$)/is],
    ["person2Vibe", /\*\*Person 2 Vibe\*\*:\s*(.+?)(?=\n\*\*|\n-\s*\*\*|$)/is],
    ["compatibilityScore", /\*\*Compatibility Score\*\*:\s*(.+?)(?=\n\*\*|\n-\s*\*\*|$)/is],
    ["chemistryType", /\*\*Chemistry Type\*\*:\s*(.+?)(?=\n\*\*|\n-\s*\*\*|$)/is],
    ["firstDate", /\*\*First Date Idea\*\*:\s*(.+?)(?=\n\*\*|\n-\s*\*\*|$)/is],
    ["forecast", /\*\*Relationship Forecast\*\*:\s*(.+?)(?=\n\*\*|\n-\s*\*\*|$)/is],
    ["warning", /\*\*Warning Sign\*\*:\s*(.+?)(?=\n\*\*|\n-\s*\*\*|$)/is],
  ];

  for (const [key, regex] of patterns) {
    const match = text.match(regex);
    if (match) result[key] = match[1].trim();
  }

  return result;
}

const sectionIcons: Record<string, string> = {
  person1Vibe: "♈",
  person2Vibe: "♉",
  compatibilityScore: "💯",
  chemistryType: "⚗️",
  firstDate: "🌹",
  forecast: "🔮",
  warning: "⚠️",
};

const sectionLabels: Record<string, string> = {
  person1Vibe: "Person 1 Vibe",
  person2Vibe: "Person 2 Vibe",
  compatibilityScore: "Compatibility Score",
  chemistryType: "Chemistry Type",
  firstDate: "First Date Idea",
  forecast: "Relationship Forecast",
  warning: "Warning Sign",
};

export default function DatingCard({ text, personA, personB, onDismiss }: Props) {
  if (!text) return null;

  const info = parseDatingResponse(text);
  const hasParsed = info.compatibilityScore.length > 0;

  const sections = hasParsed
    ? (["person1Vibe", "person2Vibe", "compatibilityScore", "chemistryType", "firstDate", "forecast", "warning"] as const).filter(
        (k) => info[k]
      )
    : [];

  const title = personA !== null && personB !== null
    ? `Person ${personA + 1} & Person ${personB + 1}`
    : "Dating Match";

  return (
    <AnimatePresence>
      {text && (
        <motion.div
          key="dating-card"
          initial={{ x: 80, opacity: 0, scale: 0.96 }}
          animate={{ x: 0, opacity: 1, scale: 1 }}
          exit={{ x: 80, opacity: 0, scale: 0.96 }}
          transition={{ type: "spring", damping: 28, stiffness: 300 }}
          className="absolute top-6 right-6 w-[420px] max-h-[calc(100vh-48px)] overflow-y-auto z-50"
        >
          <div className="relative rounded-2xl border border-border-subtle bg-surface-elevated backdrop-blur-2xl shadow-2xl overflow-hidden">
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-pink-500 via-red-400 to-accent-warm" />

            <button
              onClick={(e) => {
                e.stopPropagation();
                onDismiss();
              }}
              className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-text-secondary hover:text-text-primary hover:bg-white/10 transition-all z-10 cursor-pointer"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <path d="M1 1L13 13M13 1L1 13" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>

            <div className="px-7 pt-6 pb-2">
              <motion.div
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1 }}
              >
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-pink-400 mb-2">
                  Dating Compatibility
                </p>
                <h2 className="font-display text-3xl text-text-primary leading-tight mb-1 italic">
                  {title}
                </h2>
                {hasParsed && info.chemistryType && (
                  <p className="text-[13px] text-pink-300/80 mt-1">{info.chemistryType}</p>
                )}
              </motion.div>
            </div>

            <div className="mx-7 h-px bg-gradient-to-r from-pink-500/50 via-border-subtle to-transparent" />

            <div className="px-7 py-5 space-y-5">
              {hasParsed ? (
                sections.map((key, i) => (
                  <motion.div
                    key={key}
                    initial={{ y: 12, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.15 + i * 0.08 }}
                    className="group"
                  >
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-sm">{sectionIcons[key]}</span>
                      <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-text-muted">
                        {sectionLabels[key]}
                      </span>
                    </div>
                    <p className="text-[14px] leading-relaxed text-text-secondary pl-6">
                      {info[key]}
                    </p>
                  </motion.div>
                ))
              ) : (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.15 }}
                >
                  <p className="text-[14px] leading-relaxed text-text-secondary whitespace-pre-wrap">
                    {info.raw}
                  </p>
                </motion.div>
              )}
            </div>

            <div className="h-16 bg-gradient-to-t from-pink-500/5 to-transparent" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
