import sys
import cv2
import numpy as np
import pygame

from config import WINDOW_WIDTH, WINDOW_HEIGHT, FPS, DEVICE
from segmentation import SegmentationEngine
from llm import query_vision
from ui import (
    frame_to_surface, draw_mask_overlay, draw_loading,
    draw_card, draw_instructions,
)


def main():
    print(f"Using device: {DEVICE}")

    pygame.init()
    pygame.font.init()
    screen = pygame.display.set_mode((WINDOW_WIDTH, WINDOW_HEIGHT))
    pygame.display.set_caption("Know It All — Museum in Your Pocket")
    clock = pygame.time.Clock()

    cap = cv2.VideoCapture(0)
    if not cap.isOpened():
        print("Error: Could not open webcam")
        sys.exit(1)
    cap.set(cv2.CAP_PROP_FRAME_WIDTH, WINDOW_WIDTH)
    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, WINDOW_HEIGHT)

    print("Loading MobileSAM...")
    engine = SegmentationEngine()
    print("Ready!")

    current_mask = None
    card_text = None
    loading = False
    tick = 0
    mouse_x, mouse_y = 0, 0
    frozen_frame = None

    def on_llm_result(text, error):
        nonlocal card_text, loading, frozen_frame
        if error:
            card_text = f"Error: {error}"
        else:
            card_text = text
        loading = False
        frozen_frame = None

    running = True
    while running:
        tick += 1

        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                running = False
            elif event.type == pygame.KEYDOWN:
                if event.key == pygame.K_q:
                    running = False
                elif event.key == pygame.K_ESCAPE:
                    card_text = None
                    current_mask = None
            elif event.type == pygame.MOUSEMOTION:
                mouse_x, mouse_y = event.pos
            elif event.type == pygame.MOUSEBUTTONDOWN and event.button == 1:
                if current_mask is not None and not loading:
                    card_text = None
                    loading = True
                    frozen_frame = frame.copy() if frame is not None else None
                    cropped = engine.crop_masked_region(frame, current_mask)
                    query_vision(cropped, on_llm_result)

        ret, frame = cap.read()
        if not ret:
            continue

        frame = cv2.resize(frame, (WINDOW_WIDTH, WINDOW_HEIGHT))

        engine.maybe_encode(frame)

        if not loading:
            mask = engine.decode_at_point(mouse_x, mouse_y)
            if mask is not None:
                current_mask = mask

        display_frame = frozen_frame if frozen_frame is not None else frame
        rgb = cv2.cvtColor(display_frame, cv2.COLOR_BGR2RGB)
        surf = frame_to_surface(rgb)
        screen.blit(surf, (0, 0))

        if current_mask is not None:
            draw_mask_overlay(screen, current_mask, (WINDOW_WIDTH, WINDOW_HEIGHT))

        if loading:
            draw_loading(screen, tick)

        if card_text:
            draw_card(screen, card_text)

        draw_instructions(screen)

        pygame.display.flip()
        clock.tick(FPS)

    cap.release()
    pygame.quit()


if __name__ == "__main__":
    main()
