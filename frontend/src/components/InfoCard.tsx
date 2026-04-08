import { motion, AnimatePresence } from "motion/react";

interface Props {
  text: string | null;
  onDismiss: () => void;
}

interface ParsedInfo {
  object: string;
  origin: string;
  howMade: string;
  surprisingFact: string;
  funConnection: string;
  raw: string;
}

function parseResponse(text: string): ParsedInfo {
  const result: ParsedInfo = {
    object: "",
    origin: "",
    howMade: "",
    surprisingFact: "",
    funConnection: "",
    raw: text,
  };

  const patterns: [keyof ParsedInfo, RegExp][] = [
    ["object", /\*\*Object\*\*:\s*(.+)/i],
    ["origin", /\*\*Origin\*\*:\s*(.+)/i],
    ["howMade", /\*\*How it(?:'s|'s| is) made\*\*:\s*(.+?)(?=\n\*\*|\n-\s*\*\*|$)/is],
    ["surprisingFact", /\*\*Surprising fact\*\*:\s*(.+?)(?=\n\*\*|\n-\s*\*\*|$)/is],
    ["funConnection", /\*\*Fun connection\*\*:\s*(.+?)(?=\n\*\*|\n-\s*\*\*|$)/is],
  ];

  for (const [key, regex] of patterns) {
    const match = text.match(regex);
    if (match) result[key] = match[1].trim();
  }

  return result;
}

const sectionIcons: Record<string, string> = {
  origin: "🌍",
  howMade: "🔧",
  surprisingFact: "✦",
  funConnection: "🔗",
};

const sectionLabels: Record<string, string> = {
  origin: "Origin",
  howMade: "How It's Made",
  surprisingFact: "Surprising Fact",
  funConnection: "Fun Connection",
};

export default function InfoCard({ text, onDismiss }: Props) {
  if (!text) return null;

  const info = parseResponse(text);
  const hasParsed = info.object.length > 0;

  const sections = hasParsed
    ? (["origin", "howMade", "surprisingFact", "funConnection"] as const).filter(
        (k) => info[k]
      )
    : [];

  return (
    <AnimatePresence>
      {text && (
        <motion.div
          key="info-card"
          initial={{ x: 80, opacity: 0, scale: 0.96 }}
          animate={{ x: 0, opacity: 1, scale: 1 }}
          exit={{ x: 80, opacity: 0, scale: 0.96 }}
          transition={{ type: "spring", damping: 28, stiffness: 300 }}
          className="absolute top-6 right-6 w-[400px] max-h-[calc(100vh-48px)] overflow-y-auto z-50"
        >
          <div className="relative rounded-2xl border border-border-subtle bg-surface-elevated backdrop-blur-2xl shadow-2xl overflow-hidden">
            {/* Accent bar */}
            <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-accent via-accent/60 to-accent-warm" />

            {/* Close button */}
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
              {/* Header */}
              <motion.div
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1 }}
              >
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-accent mb-2">
                  Know It All
                </p>
                {hasParsed ? (
                  <h2 className="font-display text-3xl text-text-primary leading-tight mb-1 italic">
                    {info.object}
                  </h2>
                ) : null}
              </motion.div>
            </div>

            {/* Divider */}
            <div className="mx-7 h-px bg-gradient-to-r from-border-accent via-border-subtle to-transparent" />

            {/* Content */}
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

            {/* Footer glow */}
            <div className="h-16 bg-gradient-to-t from-accent/5 to-transparent" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
