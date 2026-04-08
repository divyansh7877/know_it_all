import io
import base64
import cv2
import numpy as np
from fastapi import FastAPI, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response, JSONResponse
from fastapi.staticfiles import StaticFiles
from PIL import Image

from segmentation import SegmentationEngine
from llm import query_vision_sync, query_astro_sync, query_dating_sync
from people_detection import detect_people
from config import DEVICE

import os

print(f"Using device: {DEVICE}")
print("Loading MobileSAM...")
engine = SegmentationEngine()
print("Ready!")

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)

current_mask: np.ndarray | None = None
group_people: list[dict] = []


def decode_upload_image(file_bytes: bytes) -> np.ndarray:
    arr = np.frombuffer(file_bytes, np.uint8)
    img = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    return img


@app.post("/segment")
async def segment(image: UploadFile = File(...), x: int = Form(...), y: int = Form(...)):
    global current_mask
    file_bytes = await image.read()
    frame = decode_upload_image(file_bytes)
    if frame is None:
        return JSONResponse({"error": "Invalid image"}, status_code=400)

    engine.maybe_encode(frame)
    mask = engine.decode_at_point(x, y)
    if mask is None:
        return Response(status_code=204)

    current_mask = mask

    mask_uint8 = (mask.astype(np.uint8)) * 255
    _, png_buf = cv2.imencode(".png", mask_uint8)
    return Response(content=png_buf.tobytes(), media_type="image/png")


@app.post("/identify")
async def identify(image: UploadFile = File(...)):
    global current_mask
    file_bytes = await image.read()
    frame = decode_upload_image(file_bytes)
    if frame is None:
        return JSONResponse({"error": "Invalid image"}, status_code=400)
    if current_mask is None:
        return JSONResponse({"error": "No mask available"}, status_code=400)

    cropped = engine.crop_masked_region(frame, current_mask)
    text = query_vision_sync(cropped)
    return JSONResponse({"text": text})


@app.post("/group-segment")
async def group_segment(image: UploadFile = File(...)):
    global group_people
    file_bytes = await image.read()
    frame = decode_upload_image(file_bytes)
    if frame is None:
        return JSONResponse({"error": "Invalid image"}, status_code=400)

    people = detect_people(engine, frame)
    group_people = people

    results = []
    for p in people:
        mask_uint8 = (p["mask"].astype(np.uint8)) * 255
        _, png_buf = cv2.imencode(".png", mask_uint8)
        mask_b64 = base64.b64encode(png_buf.tobytes()).decode("utf-8")
        results.append({
            "index": p["index"],
            "bbox": p["bbox"],
            "mask": mask_b64,
            "color": p["color"],
        })

    return JSONResponse({"people": results, "count": len(results)})


@app.post("/astro-identify")
async def astro_identify(image: UploadFile = File(...), person_index: int = Form(...)):
    global group_people
    file_bytes = await image.read()
    frame = decode_upload_image(file_bytes)
    if frame is None:
        return JSONResponse({"error": "Invalid image"}, status_code=400)

    if person_index < 0 or person_index >= len(group_people):
        return JSONResponse({"error": "Invalid person index"}, status_code=400)

    person = group_people[person_index]
    cropped = engine.crop_masked_region(frame, person["mask"])
    text = query_astro_sync(cropped)
    return JSONResponse({"text": text, "person_index": person_index})


@app.post("/astro-identify-current")
async def astro_identify_current(image: UploadFile = File(...)):
    global current_mask
    file_bytes = await image.read()
    frame = decode_upload_image(file_bytes)
    if frame is None:
        return JSONResponse({"error": "Invalid image"}, status_code=400)
    if current_mask is None:
        return JSONResponse({"error": "No mask available"}, status_code=400)

    try:
        cropped = engine.crop_masked_region(frame, current_mask)

        ys, xs = np.where(current_mask)
        if len(ys) == 0:
            return JSONResponse({"error": "Empty mask region"}, status_code=400)

        bbox = {
            "x1": int(xs.min()),
            "y1": int(ys.min()),
            "x2": int(xs.max()),
            "y2": int(ys.max()),
        }

        text = query_astro_sync(cropped)
        return JSONResponse({"text": text, "bbox": bbox})
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)


@app.post("/astro-segment")
async def astro_segment(image: UploadFile = File(...), x: int = Form(...), y: int = Form(...)):
    """Combined endpoint: segment at point, then run astro reading on the result."""
    file_bytes = await image.read()
    frame = decode_upload_image(file_bytes)
    if frame is None:
        return JSONResponse({"error": "Invalid image"}, status_code=400)

    try:
        engine.maybe_encode(frame)
        mask = engine.decode_at_point(x, y)
        if mask is None:
            return JSONResponse({"error": "Nothing detected at this point"}, status_code=400)

        ys, xs = np.where(mask)
        if len(ys) == 0:
            return JSONResponse({"error": "Empty mask region"}, status_code=400)

        bbox = {
            "x1": int(xs.min()),
            "y1": int(ys.min()),
            "x2": int(xs.max()),
            "y2": int(ys.max()),
        }

        cropped = engine.crop_masked_region(frame, mask)
        text = query_astro_sync(cropped)
        return JSONResponse({"text": text, "bbox": bbox})
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)


stored_segments: dict[int, np.ndarray] = {}


@app.post("/astro-segment-store")
async def astro_segment_store(image: UploadFile = File(...), x: int = Form(...), y: int = Form(...), person_id: int = Form(...)):
    """Segment at point, store the mask by person_id, and run astro reading."""
    file_bytes = await image.read()
    frame = decode_upload_image(file_bytes)
    if frame is None:
        return JSONResponse({"error": "Invalid image"}, status_code=400)

    try:
        engine.maybe_encode(frame)
        mask = engine.decode_at_point(x, y)
        if mask is None:
            return JSONResponse({"error": "Nothing detected at this point"}, status_code=400)

        ys, xs = np.where(mask)
        if len(ys) == 0:
            return JSONResponse({"error": "Empty mask region"}, status_code=400)

        stored_segments[person_id] = mask

        bbox = {
            "x1": int(xs.min()),
            "y1": int(ys.min()),
            "x2": int(xs.max()),
            "y2": int(ys.max()),
        }

        cropped = engine.crop_masked_region(frame, mask)
        text = query_astro_sync(cropped)
        return JSONResponse({"text": text, "bbox": bbox, "person_id": person_id})
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)


@app.post("/dating-match")
async def dating_match(image: UploadFile = File(...), person_a: int = Form(...), person_b: int = Form(...)):
    """Run dating compatibility between two previously segmented people."""
    file_bytes = await image.read()
    frame = decode_upload_image(file_bytes)
    if frame is None:
        return JSONResponse({"error": "Invalid image"}, status_code=400)

    if person_a not in stored_segments or person_b not in stored_segments:
        return JSONResponse({"error": "Both people must be segmented first"}, status_code=400)

    try:
        cropped_a = engine.crop_masked_region(frame, stored_segments[person_a])
        cropped_b = engine.crop_masked_region(frame, stored_segments[person_b])
        text = query_dating_sync(cropped_a, cropped_b)
        return JSONResponse({"text": text, "person_a": person_a, "person_b": person_b})
    except Exception as e:
        return JSONResponse({"error": str(e)}, status_code=500)


dist_path = os.path.join(os.path.dirname(__file__), "frontend", "dist")
if os.path.isdir(dist_path):
    app.mount("/assets", StaticFiles(directory=os.path.join(dist_path, "assets")), name="static-assets")

    from fastapi.responses import FileResponse

    @app.get("/favicon.svg")
    async def favicon():
        return FileResponse(os.path.join(dist_path, "favicon.svg"))

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        file_path = os.path.join(dist_path, full_path)
        if full_path and os.path.isfile(file_path):
            return FileResponse(file_path)
        return FileResponse(os.path.join(dist_path, "index.html"))
