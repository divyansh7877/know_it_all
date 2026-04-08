import { useState, useCallback, useEffect } from "react";
import { AnimatePresence } from "motion/react";
import WebcamCanvas from "./components/WebcamCanvas";
import InfoCard from "./components/InfoCard";
import LoadingOverlay from "./components/LoadingOverlay";
import InstructionBar from "./components/InstructionBar";
import ModeToggle, { type AppMode } from "./components/ModeToggle";
import GroupPhotoMode from "./components/GroupPhotoMode";

export default function App() {
  const [mode, setMode] = useState<AppMode>("object");
  const [loading, setLoading] = useState(false);
  const [cardText, setCardText] = useState<string | null>(null);
  const [frozen, setFrozen] = useState(false);

  const handleSegment = useCallback(() => {
    // mask received -- no extra state needed for now
  }, []);

  const handleIdentify = useCallback((frameBlob: Blob) => {
    setLoading(true);
    setFrozen(true);
    setCardText(null);

    const form = new FormData();
    form.append("image", frameBlob, "frame.jpg");

    fetch("/identify", { method: "POST", body: form })
      .then((res) => res.json())
      .then((data) => {
        setCardText(data.text ?? data.error ?? "Unknown error");
      })
      .catch((err) => {
        setCardText(`Error: ${err.message}`);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const dismiss = useCallback(() => {
    setCardText(null);
    setFrozen(false);
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [dismiss]);

  return (
    <div className="relative w-full h-full bg-surface overflow-hidden">
      {mode === "object" ? (
        <>
          <WebcamCanvas
            onSegment={handleSegment}
            onClickIdentify={handleIdentify}
            frozen={frozen}
          />

          <AnimatePresence>
            {loading && <LoadingOverlay key="loader" />}
          </AnimatePresence>

          <InfoCard text={cardText} onDismiss={dismiss} />
        </>
      ) : (
        <GroupPhotoMode />
      )}

      <InstructionBar mode={mode} />
      <ModeToggle mode={mode} onToggle={setMode} />

      {/* Title watermark */}
      <div className="absolute top-5 left-6 z-30 pointer-events-none">
        <h1 className="font-display text-2xl italic text-white/60 drop-shadow-lg">
          Know It All
        </h1>
        <p className="text-[10px] uppercase tracking-[0.3em] text-white/30 mt-0.5">
          Museum in Your Pocket
        </p>
      </div>
    </div>
  );
}
