import cv2
import numpy as np
import torch
from mobile_sam import sam_model_registry, SamPredictor

from config import DEVICE, SAM_CHECKPOINT, SAM_MODEL_TYPE, SAM_INPUT_SIZE, SCENE_CHANGE_THRESHOLD


class SegmentationEngine:
    def __init__(self):
        sam = sam_model_registry[SAM_MODEL_TYPE](checkpoint=SAM_CHECKPOINT)
        sam.to(DEVICE)
        sam.eval()
        self.predictor = SamPredictor(sam)
        self._prev_gray = None
        self._encoded = False

    def _scene_changed(self, frame: np.ndarray) -> bool:
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        small = cv2.resize(gray, (160, 120))
        if self._prev_gray is None:
            self._prev_gray = small
            return True
        diff = cv2.absdiff(self._prev_gray, small).mean()
        if diff > SCENE_CHANGE_THRESHOLD:
            self._prev_gray = small
            return True
        return False

    def maybe_encode(self, frame: np.ndarray) -> bool:
        if self._scene_changed(frame) or not self._encoded:
            rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
            self.predictor.set_image(rgb)
            self._encoded = True
            return True
        return False

    def decode_at_point(self, x: int, y: int) -> np.ndarray | None:
        if not self._encoded:
            return None
        point = np.array([[x, y]])
        label = np.array([1])
        with torch.no_grad():
            masks, scores, _ = self.predictor.predict(
                point_coords=point,
                point_labels=label,
                multimask_output=True,
            )
        best = masks[np.argmax(scores)]
        return best

    def crop_masked_region(self, frame: np.ndarray, mask: np.ndarray) -> np.ndarray:
        rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        ys, xs = np.where(mask)
        if len(ys) == 0:
            return rgb
        y1, y2 = ys.min(), ys.max()
        x1, x2 = xs.min(), xs.max()
        cropped = rgb[y1:y2+1, x1:x2+1].copy()
        crop_mask = mask[y1:y2+1, x1:x2+1]
        cropped[~crop_mask] = 0
        return cropped
