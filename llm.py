import io
import os
import threading

import cv2
import numpy as np
from google import genai
from google.genai import types

from config import GEMINI_API_KEY

PROMPT = """You are a museum curator. The user is pointing their camera at an everyday object.

Given this cropped image of the object:
1. Identify what it is
2. Provide a structured micro-lesson:
   - **Object**: name
   - **Origin**: where/when it was invented or first appeared
   - **How it's made**: 2-3 sentence summary of manufacturing/craft
   - **Surprising fact**: one thing most people don't know
   - **Fun connection**: link it to something unexpected (culture, science, history)

Keep total response under 150 words. Be conversational, not encyclopedic."""


def query_vision(image_rgb: np.ndarray, callback):
    def _run():
        try:
            _, buf = cv2.imencode(".jpg", cv2.cvtColor(image_rgb, cv2.COLOR_RGB2BGR))
            image_bytes = buf.tobytes()

            client = genai.Client(api_key=GEMINI_API_KEY)
            response = client.models.generate_content(
                model="gemini-2.5-flash",
                contents=[
                    types.Content(
                        role="user",
                        parts=[
                            types.Part.from_text(text=PROMPT),
                            types.Part.from_bytes(data=image_bytes, mime_type="image/jpeg"),
                        ],
                    )
                ],
            )
            callback(response.text, None)
        except Exception as e:
            callback(None, str(e))

    threading.Thread(target=_run, daemon=True).start()
