import os
import torch
from dotenv import load_dotenv

load_dotenv()

GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

WINDOW_WIDTH = 1280
WINDOW_HEIGHT = 720
FPS = 30

SAM_CHECKPOINT = os.path.join(os.path.dirname(__file__), "weights", "mobile_sam.pt")
SAM_MODEL_TYPE = "vit_t"
SAM_INPUT_SIZE = 1024

SCENE_CHANGE_THRESHOLD = 30.0
MASK_ALPHA = 100
MASK_COLOR = (0, 180, 255)

CARD_WIDTH = 380
CARD_PADDING = 20
CARD_BG = (30, 30, 40, 230)
CARD_TEXT_COLOR = (240, 240, 240)
CARD_ACCENT = (0, 180, 255)


def get_device():
    if torch.backends.mps.is_available():
        try:
            torch.zeros(1, device="mps")
            return torch.device("mps")
        except Exception:
            pass
    if torch.cuda.is_available():
        return torch.device("cuda")
    return torch.device("cpu")


DEVICE = get_device()
