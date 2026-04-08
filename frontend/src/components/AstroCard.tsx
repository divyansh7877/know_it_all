import { motion, AnimatePresence } from "motion/react";

interface Props {
  text: string | null;
  personIndex: number | null;
  onDismiss: () => void;
}

interface ParsedAstro {
  zodiac: string;
  personality: string;
  style: string;
  aura: string;
  doppelganger: string;
  raw: string;
}

function parseAstroResponse(text: string): ParsedAstro {
  const result: ParsedAstro = {
    zodiac: "",
    personality: "",
    style: "",
    aura: "",
    doppelganger: "",
    raw: text,
  };

  const patterns: [keyof ParsedAstro, RegExp][] = [
    ["zodiac", /\*\*Zodiac Guess\*\*:\s*(.+?)(?=\n\*\*|\n-\s*\*\*|$)/is],
    ["personality", /\*\*Personality Snapshot\*\*:\s*(.+?)(?=\n\*\*|\n-\s*\*\*|$)/is],
    ["style", /\*\*Style Analysis\*\*:\s*(.+?)(?=\n\*\*|\n-\s*\*\*|$)/is],
    ["aura", /\*\*Aura Color\*\*:\s*(.+?)(?=\n\*\*|\n-\s*\*\*|$)/is],
    ["doppelganger", /\*\*Celebrity Doppelg[aä]nger\*\*:\s*(.+?)(?=\n\*\*|\n-\s*\*\*|$)/is],
  ];

  for (const [key, regex] of patterns) {
    const match = text.match(regex);
    if (match) result[key] = match[1].trim();
  }

  return result;
}

const sectionIcons: Record<string, string> = {
  zodiac: "♈",
  personality: "✨",
  style: "👗",
  aura: "🔮",
  doppelganger: "⭐",
};

const sectionLabels: Record<string, string> = {
  zodiac: "Zodiac Guess",
  personality: "Personality Snapshot",
  style: "Style Analysis",
  aura: "Aura Color",
  doppelganger: "Celebrity Doppelganger",
};

export default function AstroCard({ text, personIndex, onDismiss }: Props) {
  if (!text) return null;

  const info = parseAstroResponse(text);
  const hasParsed = info.zodiac.length > 0;

  const sections = hasParsed
    ? (["zodiac", "personality", "style", "aura", "doppelganger"] as const).filter(
        (k) => info[k]
      )
    : [];

  return (
    <AnimatePresence>
      {text && (
        <motion.div
          key="astro-card"
          initial={{ x: 80, opacity: 0, scale: 0.96 }}
          animate={{ x: 0, opacity: 1, scale: 1 }}
          exit={{ x: 80, opacity: 0, scale: 0.96 }}
          transition={{ type: "spring", damping: 28, stiffness: 300 }}
          className="absolute top-6 right-6 w-[400px] max-h-[calc(100vh-48px)] overflow-y-auto z-50"
        >
          <div className="relative rounded-2xl border border-border-subtle bg-surface-elevated backdrop-blur-2xl shadow-2xl overflow-hidden">
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-accent-warm via-accent-warm/60 to-accent" />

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
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-accent-warm mb-2">
                  Astro Reading {personIndex !== null ? `— Person ${personIndex + 1}` : ""}
                </p>
                {hasParsed && info.zodiac ? (
                  <h2 className="font-display text-3xl text-text-primary leading-tight mb-1 italic">
                    {info.zodiac.split(".")[0]}
                  </h2>
                ) : null}
              </motion.div>
            </div>

            <div className="mx-7 h-px bg-gradient-to-r from-accent-warm/50 via-border-subtle to-transparent" />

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

            <div className="h-16 bg-gradient-to-t from-accent-warm/5 to-transparent" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
