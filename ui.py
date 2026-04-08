import numpy as np
import pygame

from config import (
    WINDOW_WIDTH, WINDOW_HEIGHT,
    MASK_ALPHA, MASK_COLOR,
    CARD_WIDTH, CARD_PADDING, CARD_BG, CARD_TEXT_COLOR, CARD_ACCENT,
)


def frame_to_surface(rgb_frame: np.ndarray) -> pygame.Surface:
    h, w = rgb_frame.shape[:2]
    surface = pygame.Surface((w, h))
    pygame.surfarray.blit_array(surface, np.transpose(rgb_frame, (1, 0, 2)))
    return surface


def draw_mask_overlay(screen: pygame.Surface, mask: np.ndarray, frame_size: tuple):
    fw, fh = frame_size
    overlay = pygame.Surface((fw, fh), pygame.SRCALPHA)
    mask_resized = mask
    if mask.shape != (fh, fw):
        import cv2
        mask_resized = cv2.resize(mask.astype(np.uint8), (fw, fh)).astype(bool)

    mask_rgba = np.zeros((fh, fw, 4), dtype=np.uint8)
    mask_rgba[mask_resized, 0] = MASK_COLOR[0]
    mask_rgba[mask_resized, 1] = MASK_COLOR[1]
    mask_rgba[mask_resized, 2] = MASK_COLOR[2]
    mask_rgba[mask_resized, 3] = MASK_ALPHA

    overlay_img = pygame.image.frombuffer(mask_rgba.tobytes(), (fw, fh), "RGBA")
    screen.blit(overlay_img, (0, 0))


def draw_loading(screen: pygame.Surface, tick: int):
    font = pygame.font.SysFont("Helvetica", 28, bold=True)
    dots = "." * ((tick // 15) % 4)
    text = font.render(f"Identifying{dots}", True, CARD_ACCENT)
    rect = text.get_rect(center=(WINDOW_WIDTH // 2, WINDOW_HEIGHT - 40))
    bg = pygame.Surface((rect.width + 20, rect.height + 10), pygame.SRCALPHA)
    bg.fill((0, 0, 0, 180))
    screen.blit(bg, (rect.x - 10, rect.y - 5))
    screen.blit(text, rect)


def wrap_text(text: str, font: pygame.font.Font, max_width: int) -> list[str]:
    lines = []
    for paragraph in text.split("\n"):
        if not paragraph.strip():
            lines.append("")
            continue
        words = paragraph.split()
        if not words:
            lines.append("")
            continue
        current = words[0]
        for w in words[1:]:
            test = current + " " + w
            if font.size(test)[0] <= max_width:
                current = test
            else:
                lines.append(current)
                current = w
        lines.append(current)
    return lines


def draw_card(screen: pygame.Surface, text: str):
    title_font = pygame.font.SysFont("Helvetica", 22, bold=True)
    body_font = pygame.font.SysFont("Helvetica", 16)

    max_text_w = CARD_WIDTH - CARD_PADDING * 2
    lines = wrap_text(text, body_font, max_text_w)

    line_h = body_font.get_linesize()
    title_h = title_font.get_linesize()
    card_h = CARD_PADDING * 2 + title_h + 10 + len(lines) * line_h + 10
    card_h = min(card_h, WINDOW_HEIGHT - 40)

    card_x = WINDOW_WIDTH - CARD_WIDTH - 20
    card_y = 20

    card_surf = pygame.Surface((CARD_WIDTH, card_h), pygame.SRCALPHA)
    card_surf.fill(CARD_BG)

    pygame.draw.rect(card_surf, CARD_ACCENT, (0, 0, 4, card_h))

    title_surf = title_font.render("Know It All", True, CARD_ACCENT)
    card_surf.blit(title_surf, (CARD_PADDING, CARD_PADDING))

    y = CARD_PADDING + title_h + 10
    max_y = card_h - CARD_PADDING
    for line in lines:
        if y + line_h > max_y:
            ellipsis = body_font.render("...", True, CARD_TEXT_COLOR)
            card_surf.blit(ellipsis, (CARD_PADDING, y))
            break
        bold = line.strip().startswith("**")
        display_line = line.replace("**", "")
        if bold:
            rendered = pygame.font.SysFont("Helvetica", 16, bold=True).render(
                display_line, True, CARD_ACCENT
            )
        else:
            rendered = body_font.render(display_line, True, CARD_TEXT_COLOR)
        card_surf.blit(rendered, (CARD_PADDING, y))
        y += line_h

    screen.blit(card_surf, (card_x, card_y))


def draw_instructions(screen: pygame.Surface):
    font = pygame.font.SysFont("Helvetica", 14)
    text = font.render("Hover to segment | Click to identify | ESC to dismiss | Q to quit", True, (200, 200, 200))
    rect = text.get_rect(bottomleft=(10, WINDOW_HEIGHT - 10))
    bg = pygame.Surface((rect.width + 10, rect.height + 6), pygame.SRCALPHA)
    bg.fill((0, 0, 0, 150))
    screen.blit(bg, (rect.x - 5, rect.y - 3))
    screen.blit(text, rect)
