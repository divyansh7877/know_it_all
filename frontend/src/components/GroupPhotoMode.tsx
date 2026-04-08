import { useRef, useEffect, useState, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import AstroCard from "./AstroCard";
import DatingCard from "./DatingCard";
import LoadingOverlay from "./LoadingOverlay";

interface PersonReading {
  index: number;
  text: string;
  bbox: { x1: number; y1: number; x2: number; y2: number };
  color: [number, number, number];
}

interface DatingResult {
  text: string;
  personA: number;
  personB: number;
}

const PERSON_COLORS: [number, number, number][] = [
  [255, 100, 100],
  [100, 255, 100],
  [100, 100, 255],
  [255, 200, 50],
  [200, 100, 255],
  [50, 220, 200],
  [255, 150, 50],
  [150, 255, 150],
];

type Mode = "read" | "dating-select";

export default function GroupPhotoMode() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayCanvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number>(0);
  const [videoReady, setVideoReady] = useState(false);
  const [frozen, setFrozen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [readings, setReadings] = useState<PersonReading[]>([]);
  const [activeReading, setActiveReading] = useState<PersonReading | null>(null);
  const [mode, setMode] = useState<Mode>("read");
  const [datingSelection, setDatingSelection] = useState<number[]>([]);
  const [datingResult, setDatingResult] = useState<DatingResult | null>(null);
  const frozenFrameRef = useRef<ImageData | null>(null);
  const loadingRef = useRef(false);

  // Webcam setup
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    navigator.mediaDevices
      .getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "environment" },
      })
      .then((stream) => {
        streamRef.current = stream;
        video.srcObject = stream;
        video.onloadedmetadata = () => {
          video.play().then(() => setVideoReady(true));
        };
      })
      .catch((err) => console.error("Camera access failed:", err));
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  // Draw loop
  useEffect(() => {
    if (!videoReady) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;
    const ctx = canvas.getContext("2d")!;
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const draw = () => {
      if (frozen && frozenFrameRef.current) {
        ctx.putImageData(frozenFrameRef.current, 0, 0);
      } else if (!frozen && video.readyState >= video.HAVE_CURRENT_DATA) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      }
      animFrameRef.current = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(animFrameRef.current);
  }, [frozen, videoReady]);

  // Redraw overlays
  const drawAllOverlays = useCallback((allReadings: PersonReading[], selected: number[] = []) => {
    const oc = overlayCanvasRef.current;
    const canvas = canvasRef.current;
    if (!oc || !canvas) return;
    oc.width = canvas.width;
    oc.height = canvas.height;
    const ctx = oc.getContext("2d")!;
    ctx.clearRect(0, 0, oc.width, oc.height);

    for (const r of allReadings) {
      const [red, g, b] = r.color;
      const { x1, y1, x2, y2 } = r.bbox;
      const isSelected = selected.includes(r.index);

      ctx.fillStyle = isSelected
        ? `rgba(255, 100, 180, 0.25)`
        : `rgba(${red}, ${g}, ${b}, 0.12)`;
      ctx.fillRect(x1, y1, x2 - x1, y2 - y1);

      ctx.strokeStyle = isSelected
        ? `rgba(255, 100, 180, 1)`
        : `rgba(${red}, ${g}, ${b}, 0.8)`;
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.setLineDash(isSelected ? [] : [6, 4]);
      ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
      ctx.setLineDash([]);

      ctx.fillStyle = isSelected
        ? `rgba(255, 100, 180, 0.95)`
        : `rgba(${red}, ${g}, ${b}, 0.9)`;
      const label = isSelected
        ? `♥ Person ${r.index + 1}`
        : `Person ${r.index + 1}`;
      ctx.font = "bold 14px sans-serif";
      const tw = ctx.measureText(label).width;
      ctx.fillRect(x1, y1 - 22, tw + 12, 22);
      ctx.fillStyle = "#fff";
      ctx.fillText(label, x1 + 6, y1 - 6);
    }
  }, []);

  // Redraw when dating selection changes
  useEffect(() => {
    if (readings.length > 0) {
      drawAllOverlays(readings, datingSelection);
    }
  }, [datingSelection, readings, drawAllOverlays]);

  const handleSnap = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    frozenFrameRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setFrozen(true);
    setReadings([]);
    setActiveReading(null);
    setMode("read");
    setDatingSelection([]);
    setDatingResult(null);
    const oc = overlayCanvasRef.current;
    if (oc) {
      oc.width = canvas.width;
      oc.height = canvas.height;
      oc.getContext("2d")!.clearRect(0, 0, oc.width, oc.height);
    }
  }, []);

  const screenToCanvas = useCallback(
    (clientX: number, clientY: number): { x: number; y: number } | null => {
      const canvas = canvasRef.current;
      if (!canvas) return null;
      const rect = canvas.getBoundingClientRect();
      const displayW = rect.width;
      const displayH = rect.height;
      const canvasW = canvas.width;
      const canvasH = canvas.height;
      const displayAspect = displayW / displayH;
      const canvasAspect = canvasW / canvasH;
      let scale: number, offsetX: number, offsetY: number;
      if (canvasAspect > displayAspect) {
        scale = canvasH / displayH;
        offsetX = (canvasW - displayW * scale) / 2;
        offsetY = 0;
      } else {
        scale = canvasW / displayW;
        offsetX = 0;
        offsetY = (canvasH - displayH * scale) / 2;
      }
      const x = Math.round((clientX - rect.left) * scale + offsetX);
      const y = Math.round((clientY - rect.top) * scale + offsetY);
      if (x < 0 || x >= canvasW || y < 0 || y >= canvasH) return null;
      return { x, y };
    },
    []
  );

  // Find which person bbox contains a point
  const findPersonAtPoint = useCallback(
    (px: number, py: number): PersonReading | null => {
      for (const r of readings) {
        const { x1, y1, x2, y2 } = r.bbox;
        if (px >= x1 && px <= x2 && py >= y1 && py <= y2) return r;
      }
      return null;
    },
    [readings]
  );

  // Dating match fetch
  const fetchDatingMatch = useCallback(
    (personA: number, personB: number) => {
      const canvas = canvasRef.current;
      if (!canvas || loadingRef.current) return;

      loadingRef.current = true;
      setLoading(true);
      setDatingResult(null);

      canvas.toBlob((blob) => {
        if (!blob) {
          loadingRef.current = false;
          setLoading(false);
          return;
        }

        const form = new FormData();
        form.append("image", blob, "frame.jpg");
        form.append("person_a", String(personA));
        form.append("person_b", String(personB));

        fetch("/dating-match", { method: "POST", body: form })
          .then(async (res) => {
            if (!res.ok) {
              let errMsg = `Server error (${res.status})`;
              try {
                const errData = await res.json();
                if (errData.error) errMsg = errData.error;
              } catch { /* ignore */ }
              throw new Error(errMsg);
            }
            return res.json();
          })
          .then((data) => {
            if (data.error) throw new Error(data.error);
            setDatingResult({ text: data.text, personA, personB });
          })
          .catch((err) => {
            setDatingResult({
              text: `Error: ${err.message}`,
              personA,
              personB,
            });
          })
          .finally(() => {
            loadingRef.current = false;
            setLoading(false);
          });
      }, "image/jpeg", 0.85);
    },
    []
  );

  // Handle dating selection (pick two people)
  const handleDatingSelect = useCallback(
    (personIndex: number) => {
      setDatingSelection((prev) => {
        if (prev.includes(personIndex)) {
          return prev.filter((i) => i !== personIndex);
        }
        const next = [...prev, personIndex];
        if (next.length === 2) {
          // Auto-trigger match when two are selected
          setTimeout(() => fetchDatingMatch(next[0], next[1]), 100);
        }
        return next.slice(0, 2);
      });
    },
    [fetchDatingMatch]
  );

  // Main click handler
  const handleCanvasClick = useCallback(
    (e: React.MouseEvent) => {
      if (!frozen || loadingRef.current) return;

      const coords = screenToCanvas(e.clientX, e.clientY);
      if (!coords) return;

      // Dating selection mode
      if (mode === "dating-select") {
        const person = findPersonAtPoint(coords.x, coords.y);
        if (person) {
          handleDatingSelect(person.index);
        }
        return;
      }

      // Normal read mode: check existing person
      const existingPerson = findPersonAtPoint(coords.x, coords.y);
      if (existingPerson) {
        setActiveReading(existingPerson);
        return;
      }

      // Segment new person
      const canvas = canvasRef.current;
      if (!canvas) return;

      loadingRef.current = true;
      setLoading(true);
      setActiveReading(null);

      canvas.toBlob((blob) => {
        if (!blob) {
          loadingRef.current = false;
          setLoading(false);
          return;
        }

        const form = new FormData();
        form.append("image", blob, "frame.jpg");
        form.append("x", String(coords.x));
        form.append("y", String(coords.y));
        form.append("person_id", String(readings.length));

        const doAstro = async () => {
          const res = await fetch("/astro-segment-store", { method: "POST", body: form });

          if (!res.ok) {
            let errMsg = `Server error (${res.status})`;
            try {
              const errData = await res.json();
              if (errData.error) errMsg = errData.error;
            } catch { /* ignore */ }
            throw new Error(errMsg);
          }

          const data = await res.json();
          if (data.error) throw new Error(data.error);

          const newReading: PersonReading = {
            index: readings.length,
            text: data.text,
            bbox: data.bbox,
            color: PERSON_COLORS[readings.length % PERSON_COLORS.length],
          };
          const updated = [...readings, newReading];
          setReadings(updated);
          setActiveReading(newReading);
          drawAllOverlays(updated);
        };

        doAstro()
          .catch((err) => {
            console.error("Astro identify failed:", err);
            setActiveReading({
              index: -1,
              text: `Error: ${err.message}`,
              bbox: { x1: 0, y1: 0, x2: 0, y2: 0 },
              color: [255, 100, 100],
            });
          })
          .finally(() => {
            loadingRef.current = false;
            setLoading(false);
          });
      }, "image/jpeg", 0.85);
    },
    [frozen, readings, mode, screenToCanvas, drawAllOverlays, findPersonAtPoint, handleDatingSelect]
  );

  const handleRetake = useCallback(() => {
    setFrozen(false);
    setReadings([]);
    setActiveReading(null);
    setMode("read");
    setDatingSelection([]);
    setDatingResult(null);
    frozenFrameRef.current = null;
    const oc = overlayCanvasRef.current;
    if (oc) {
      oc.getContext("2d")!.clearRect(0, 0, oc.width, oc.height);
    }
  }, []);

  const enterDatingMode = useCallback(() => {
    setMode("dating-select");
    setDatingSelection([]);
    setDatingResult(null);
    setActiveReading(null);
  }, []);

  const exitDatingMode = useCallback(() => {
    setMode("read");
    setDatingSelection([]);
    setDatingResult(null);
    drawAllOverlays(readings);
  }, [readings, drawAllOverlays]);

  const dismiss = useCallback(() => {
    setActiveReading(null);
    setDatingResult(null);
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (mode === "dating-select") {
          exitDatingMode();
        } else {
          dismiss();
        }
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [dismiss, mode, exitDatingMode]);

  return (
    <div className="relative w-full h-full">
      <div
        className={`relative w-full h-full ${frozen ? "cursor-crosshair" : ""}`}
        onClick={handleCanvasClick}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="absolute w-0 h-0 opacity-0 pointer-events-none"
        />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <canvas
          ref={overlayCanvasRef}
          className="absolute inset-0 w-full h-full object-cover pointer-events-none"
        />
        <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/40 via-transparent to-black/20" />
      </div>

      {/* Snap button */}
      {!frozen && (
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="absolute bottom-20 left-1/2 -translate-x-1/2 z-30"
        >
          <button
            onClick={(e) => { e.stopPropagation(); handleSnap(); }}
            className="px-8 py-3 rounded-full bg-accent/20 backdrop-blur-xl border border-accent/40 text-accent text-sm font-medium tracking-wide hover:bg-accent/30 transition-all cursor-pointer"
          >
            Snap Group Photo
          </button>
        </motion.div>
      )}

      {/* Bottom bar when frozen */}
      {frozen && (
        <motion.div
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="absolute bottom-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-3"
        >
          {mode === "read" ? (
            <>
              <div className="px-5 py-2.5 rounded-full bg-surface-glass backdrop-blur-xl border border-border-subtle text-text-secondary text-[12px] tracking-wide">
                {readings.length === 0
                  ? "Click on each person to get their reading"
                  : `${readings.length} ${readings.length === 1 ? "person" : "people"} read`}
              </div>
              {readings.length >= 2 && (
                <button
                  onClick={(e) => { e.stopPropagation(); enterDatingMode(); }}
                  className="px-5 py-2.5 rounded-full bg-pink-500/20 backdrop-blur-xl border border-pink-500/40 text-pink-300 text-[12px] font-medium tracking-wide hover:bg-pink-500/30 transition-all cursor-pointer"
                >
                  Dating Match
                </button>
              )}
              <button
                onClick={(e) => { e.stopPropagation(); handleRetake(); }}
                className="px-5 py-2.5 rounded-full bg-accent-warm/20 backdrop-blur-xl border border-accent-warm/40 text-accent-warm text-[12px] font-medium tracking-wide hover:bg-accent-warm/30 transition-all cursor-pointer"
              >
                Retake
              </button>
            </>
          ) : (
            <>
              <div className="px-5 py-2.5 rounded-full bg-pink-500/10 backdrop-blur-xl border border-pink-500/30 text-pink-300 text-[12px] tracking-wide">
                {datingSelection.length === 0
                  ? "Select two people for dating match"
                  : datingSelection.length === 1
                    ? "Now select the second person"
                    : "Checking compatibility..."}
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); exitDatingMode(); }}
                className="px-5 py-2.5 rounded-full bg-white/5 backdrop-blur-xl border border-white/10 text-text-secondary text-[12px] font-medium tracking-wide hover:bg-white/10 transition-all cursor-pointer"
              >
                Cancel
              </button>
            </>
          )}
        </motion.div>
      )}

      <AnimatePresence>{loading && <LoadingOverlay key="loader" />}</AnimatePresence>

      {mode === "read" && (
        <AstroCard
          text={activeReading?.text ?? null}
          personIndex={activeReading?.index ?? null}
          onDismiss={dismiss}
        />
      )}

      <DatingCard
        text={datingResult?.text ?? null}
        personA={datingResult?.personA ?? null}
        personB={datingResult?.personB ?? null}
        onDismiss={dismiss}
      />
    </div>
  );
}
