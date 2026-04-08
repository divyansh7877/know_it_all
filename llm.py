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


ASTRO_PROMPT = """You are a fun, mystical astrology reader at a party. Given this cropped image of a person, create a playful personality reading based purely on their appearance, style, and vibe.

Provide a structured reading:
- **Zodiac Guess**: which sign they give off and a one-sentence reason based on their look/energy
- **Personality Snapshot**: 2-3 fun personality traits you'd guess from their appearance
- **Style Analysis**: describe their fashion/aesthetic in 1-2 sentences
- **Aura Color**: pick a color for their aura and explain what it means
- **Celebrity Doppelganger**: who they remind you of and why

Keep total response under 150 words. Be playful, positive, and entertaining — never mean or judgmental.
This is purely for fun and entertainment."""


DATING_PROMPT = """You are a fun, mystical matchmaker and astrology-based dating compatibility expert at a party.
You are given TWO cropped images of two different people. Based purely on their appearances, styles, vibes, and the zodiac energy you sense from each:

Provide a structured dating compatibility reading:
- **Person 1 Vibe**: zodiac sign guess + 1-sentence energy read
- **Person 2 Vibe**: zodiac sign guess + 1-sentence energy read
- **Compatibility Score**: a percentage (0-100%) with a fun one-liner
- **Chemistry Type**: what kind of couple energy they'd have (e.g. "Power Couple", "Opposites Attract", "Best Friends First", "Slow Burn Romance", "Chaotic Energy")
- **First Date Idea**: suggest a perfect first date based on their combined vibes
- **Relationship Forecast**: 2-3 sentence playful prediction of how their relationship would go
- **Warning Sign**: one funny, lighthearted thing they should watch out for

Keep total response under 200 words. Be playful, positive, and entertaining — never mean or judgmental.
This is purely for fun and entertainment."""


def query_dating_sync(image1_rgb: np.ndarray, image2_rgb: np.ndarray) -> str:
    _, buf1 = cv2.imencode(".jpg", cv2.cvtColor(image1_rgb, cv2.COLOR_RGB2BGR))
    _, buf2 = cv2.imencode(".jpg", cv2.cvtColor(image2_rgb, cv2.COLOR_RGB2BGR))

    client = genai.Client(api_key=GEMINI_API_KEY)
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=[
            types.Content(
                role="user",
                parts=[
                    types.Part.from_text(text=DATING_PROMPT),
                    types.Part.from_text(text="Person 1:"),
                    types.Part.from_bytes(data=buf1.tobytes(), mime_type="image/jpeg"),
                    types.Part.from_text(text="Person 2:"),
                    types.Part.from_bytes(data=buf2.tobytes(), mime_type="image/jpeg"),
                ],
            )
        ],
    )
    return response.text


def query_vision(image_rgb: np.ndarray, callback):
    def _run():
        try:
            text = query_vision_sync(image_rgb)
            callback(text, None)
        except Exception as e:
            callback(None, str(e))

    threading.Thread(target=_run, daemon=True).start()


def query_vision_sync(image_rgb: np.ndarray) -> str:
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
    return response.text


def query_astro_sync(image_rgb: np.ndarray) -> str:
    _, buf = cv2.imencode(".jpg", cv2.cvtColor(image_rgb, cv2.COLOR_RGB2BGR))
    image_bytes = buf.tobytes()

    client = genai.Client(api_key=GEMINI_API_KEY)
    response = client.models.generate_content(
        model="gemini-2.5-flash",
        contents=[
            types.Content(
                role="user",
                parts=[
                    types.Part.from_text(text=ASTRO_PROMPT),
                    types.Part.from_bytes(data=image_bytes, mime_type="image/jpeg"),
                ],
            )
        ],
    )
    return response.text
