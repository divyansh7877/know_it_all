import { useRef, useEffect, useCallback, useState } from "react";

interface Props {
  onSegment: (mask: HTMLImageElement | null) => void;
  onClickIdentify: (frameBlob: Blob) => void;
  frozen: boolean;
}

export default function WebcamCanvas({ onSegment, onClickIdentify, frozen }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const maskCanvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const pendingRef = useRef(false);
  const frozenFrameRef = useRef<ImageData | null>(null);
  const animFrameRef = useRef<number>(0);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    navigator.mediaDevices
      .getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: "environment" } })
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

  useEffect(() => {
    if (frozen) {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext("2d")!;
        frozenFrameRef.current = ctx.getImageData(0, 0, canvas.width, canvas.height);
      }
    } else {
      frozenFrameRef.current = null;
    }
  }, [frozen]);

  const sendSegment = useCallback(
    (clientX: number, clientY: number) => {
      if (frozen || pendingRef.current) return;
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const x = Math.round((clientX - rect.left) * scaleX);
      const y = Math.round((clientY - rect.top) * scaleY);

      pendingRef.current = true;
      canvas.toBlob((blob) => {
        if (!blob) {
          pendingRef.current = false;
          return;
        }
        const form = new FormData();
        form.append("image", blob, "frame.jpg");
        form.append("x", String(x));
        form.append("y", String(y));

        fetch("/segment", { method: "POST", body: form })
          .then((res) => {
            if (res.status === 204) {
              onSegment(null);
              return null;
            }
            return res.blob();
          })
          .then((maskBlob) => {
            if (!maskBlob) return;
            const img = new Image();
            img.onload = () => {
              onSegment(img);
              drawMask(img);
            };
            img.src = URL.createObjectURL(maskBlob);
          })
          .catch(() => onSegment(null))
          .finally(() => {
            pendingRef.current = false;
          });
      }, "image/jpeg", 0.7);
    },
    [frozen, onSegment]
  );

  const drawMask = (maskImg: HTMLImageElement) => {
    const mc = maskCanvasRef.current;
    if (!mc) return;
    const canvas = canvasRef.current!;
    mc.width = canvas.width;
    mc.height = canvas.height;
    const ctx = mc.getContext("2d")!;
    ctx.clearRect(0, 0, mc.width, mc.height);

    const temp = document.createElement("canvas");
    temp.width = mc.width;
    temp.height = mc.height;
    const tctx = temp.getContext("2d")!;
    tctx.drawImage(maskImg, 0, 0, mc.width, mc.height);
    const data = tctx.getImageData(0, 0, mc.width, mc.height);

    for (let i = 0; i < data.data.length; i += 4) {
      const val = data.data[i];
      if (val > 128) {
        data.data[i] = 0;
        data.data[i + 1] = 180;
        data.data[i + 2] = 255;
        data.data[i + 3] = 80;
      } else {
        data.data[i + 3] = 0;
      }
    }
    ctx.putImageData(data, 0, 0);
  };

  const handleClick = () => {
    if (frozen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (blob) onClickIdentify(blob);
    }, "image/jpeg", 0.85);
  };

  const throttledMove = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleMouseMove = (e: React.MouseEvent) => {
    if (throttledMove.current) return;
    throttledMove.current = setTimeout(() => {
      throttledMove.current = null;
    }, 200);
    sendSegment(e.clientX, e.clientY);
  };

  return (
    <div className="relative w-full h-full cursor-crosshair" onClick={handleClick} onMouseMove={handleMouseMove}>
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
        ref={maskCanvasRef}
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />
      <div className="absolute inset-0 pointer-events-none bg-gradient-to-t from-black/40 via-transparent to-black/20" />
    </div>
  );
}
