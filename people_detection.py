import cv2
import numpy as np
import torch
from segmentation import SegmentationEngine


PERSON_COLORS = [
    (255, 100, 100),
    (100, 255, 100),
    (100, 100, 255),
    (255, 200, 50),
    (200, 100, 255),
    (50, 220, 200),
    (255, 150, 50),
    (150, 255, 150),
]

GRID_STEP = 80
MIN_MASK_AREA_RATIO = 0.02
MAX_MASK_AREA_RATIO = 0.8
MIN_ASPECT_RATIO = 0.3
MAX_ASPECT_RATIO = 3.5
IOU_MERGE_THRESHOLD = 0.5


def _iou(mask_a: np.ndarray, mask_b: np.ndarray) -> float:
    intersection = np.logical_and(mask_a, mask_b).sum()
    union = np.logical_or(mask_a, mask_b).sum()
    if union == 0:
        return 0.0
    return intersection / union


def _bounding_box(mask: np.ndarray) -> tuple[int, int, int, int]:
    ys, xs = np.where(mask)
    if len(ys) == 0:
        return (0, 0, 0, 0)
    return (int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max()))


def detect_people(engine: SegmentationEngine, frame: np.ndarray) -> list[dict]:
    h, w = frame.shape[:2]
    total_pixels = h * w

    engine.maybe_encode(frame)

    candidate_masks = []
    for y in range(GRID_STEP, h - GRID_STEP, GRID_STEP):
        for x in range(GRID_STEP, w - GRID_STEP, GRID_STEP):
            mask = engine.decode_at_point(x, y)
            if mask is None:
                continue

            area = mask.sum()
            area_ratio = area / total_pixels
            if area_ratio < MIN_MASK_AREA_RATIO or area_ratio > MAX_MASK_AREA_RATIO:
                continue

            x1, y1, x2, y2 = _bounding_box(mask)
            bw = x2 - x1
            bh = y2 - y1
            if bh == 0:
                continue
            aspect = bw / bh
            if aspect < MIN_ASPECT_RATIO or aspect > MAX_ASPECT_RATIO:
                continue

            candidate_masks.append(mask)

    if not candidate_masks:
        return []

    unique_masks = []
    for mask in candidate_masks:
        is_dup = False
        for existing in unique_masks:
            if _iou(mask, existing) > IOU_MERGE_THRESHOLD:
                is_dup = True
                break
        if not is_dup:
            unique_masks.append(mask)

    results = []
    for i, mask in enumerate(unique_masks):
        x1, y1, x2, y2 = _bounding_box(mask)
        cropped = engine.crop_masked_region(frame, mask)
        results.append({
            "index": i,
            "mask": mask,
            "bbox": {"x1": x1, "y1": y1, "x2": x2, "y2": y2},
            "cropped": cropped,
            "color": PERSON_COLORS[i % len(PERSON_COLORS)],
        })

    return results
