from fastapi import FastAPI, File, UploadFile, HTTPException
from google import genai
from dotenv import load_dotenv
import os
from google.genai import types as genai_types
from PIL import Image
import io
import base64
import requests
import logging
import json
import time
import asyncio
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger
from pydantic import BaseModel
from typing import Optional
from contextlib import asynccontextmanager

load_dotenv()

SPRING_BOOT_URL = os.getenv("SPRING_BOOT_URL", "http://localhost:8081")

# ── Use API key from env ──────────────────────────────────────────────────────
api_key = os.getenv("GOOGLE_API_KEY")
client = genai.Client(api_key=api_key)

# IMAGE_GEN_AVAILABLE: set to True only if you have billing enabled on GCP
# When False, AI Stylist returns text report only (no generated image)
IMAGE_GEN_AVAILABLE = os.getenv("IMAGE_GEN_AVAILABLE", "false").lower() == "true"
IMAGE_GEN_MODEL = "gemini-nano-banana-2.1"  # correct model with billing
TEXT_MODEL = "gemini-2.5-flash"  # free, no billing
WARDROBE_MODEL = "gemini-3.5-flash-lite"
TEXT_MODEL2 = "gemini-3.5-flash-lite"

scheduler = AsyncIOScheduler()

async def ping_spring_boot():
    try:
        response = requests.get(f"{SPRING_BOOT_URL}/api/auth/health", timeout=10)
        logging.info(f"Spring Boot ping: {response.status_code}")
    except Exception as e:
        logging.warning(f"Spring Boot ping failed: {e}")

@asynccontextmanager
async def lifespan(app):
    scheduler.add_job(ping_spring_boot, trigger=IntervalTrigger(seconds=300),
        id="ping_spring_boot", replace_existing=True)
    scheduler.start()
    try:
        yield
    finally:
        try:
            scheduler.shutdown(wait=False)
        except Exception:
            pass

app = FastAPI(lifespan=lifespan)

from fastapi.middleware.cors import CORSMiddleware
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

@app.get("/health")
async def health_check():
    return {"status": "healthy", "image_gen_available": IMAGE_GEN_AVAILABLE, "text_model": TEXT_MODEL}

# ── Helpers ───────────────────────────────────────────────────────────────────
def strip_b64(b64: str) -> str:
    """Remove data URI prefix if present."""
    if b64 and ',' in b64 and b64.startswith('data:'):
        return b64.split(',', 1)[1]
    return b64

def validate_image(image_bytes: bytes) -> str:
    """Validate image and return mime type."""
    pil = Image.open(io.BytesIO(image_bytes))
    fmt = pil.format
    if fmt not in ["JPEG", "PNG", "WEBP", "AVIF"]:
        raise HTTPException(status_code=400, detail=f"Unsupported format: {fmt}")
    pil.verify()
    return "image/jpeg" if fmt == "JPEG" else "image/png"

def lang_instruction(language: Optional[str]) -> str:
    if language == "fr":
        return "\n\nIMPORTANT: Respond entirely in French. Use professional French fashion terminology."
    elif language == "ar":
        return "\n\nمهم: أجب باللغة العربية بالكامل. استخدم مصطلحات الموضة المهنية باللغة العربية."
    return ""

def _is_transient_error(e: Exception) -> bool:
    msg = str(e).lower()
    return (
        "503" in msg or "unavailable" in msg or "overload" in msg or "high demand" in msg
        or "500" in msg or "internal error" in msg or "internal" in msg
    )

def _call_gemini_with_retry(model: str, contents: list, config=None, max_attempts: int = 3):
    """Calls Gemini and retries with backoff on transient 503/overload errors only."""
    last_error = None
    for attempt in range(1, max_attempts + 1):
        try:
            if config is not None:
                return client.models.generate_content(model=model, contents=contents, config=config)
            return client.models.generate_content(model=model, contents=contents)
        except Exception as e:
            last_error = e
            if _is_transient_error(e) and attempt < max_attempts:
                wait = 1.5 * attempt
                logging.warning(f"Gemini busy (attempt {attempt}/{max_attempts}), retrying in {wait}s: {e}")
                time.sleep(wait)
                continue
            raise last_error

def generate_with_image(prompt: str, image_b64: str, extra_images: list = None, labeled_extra_images: list = None):
    """Try image generation. Falls back to text-only if not available. Retries on transient overload.
    labeled_extra_images: [{"label": str, "image_b64": str}] — each image gets a text label placed
    immediately before it, so the model can't lose track of which reference photo is which garment."""
    image_b64 = strip_b64(image_b64)
    parts = [{"text": prompt}, {"text": "Person photo:"}, {"inline_data": {"mime_type": "image/jpeg", "data": image_b64}}]
    if labeled_extra_images:
        for item in labeled_extra_images:
            parts.append({"text": item["label"]})
            parts.append({"inline_data": {"mime_type": "image/jpeg", "data": strip_b64(item["image_b64"])}})
    elif extra_images:
        for img in extra_images:
            parts.append({"inline_data": {"mime_type": "image/jpeg", "data": strip_b64(img)}})

    if IMAGE_GEN_AVAILABLE:
        try:
            response = _call_gemini_with_retry(
                IMAGE_GEN_MODEL,
                [{"role": "user", "parts": parts}],
                config=genai_types.GenerateContentConfig(response_modalities=["Text", "Image"]),
                max_attempts=4
            )
            image_parts = []
            text_parts = []
            for part in response.candidates[0].content.parts:
                if hasattr(part, 'thought') and part.thought:
                    continue
                if hasattr(part, 'inline_data') and part.inline_data:
                    image_parts.append(part.inline_data.data)
                elif hasattr(part, 'text') and part.text:
                    text_parts.append(part.text)
            if image_parts:
                text = "\n".join(text_parts).strip()
                if not text:
                    text = "Here is your AI-generated outfit for the occasion."
                return base64.b64encode(image_parts[0]).decode(), text
        except Exception as e:
            logging.warning(f"Image gen failed after retries, falling back to text: {e}")

    # Text-only fallback (always works, no billing needed) — also retried on transient overload
    try:
        response = _call_gemini_with_retry(TEXT_MODEL, [{"role": "user", "parts": parts}])
        text = (response.text or "").strip() or "Style analysis complete. Please try again for a detailed report."
        return None, text  # No image, just text
    except Exception as e:
        if _is_transient_error(e):
            raise HTTPException(status_code=503, detail="Our AI stylist is experiencing high demand right now. Please try again in a few seconds.")
        raise

# ── Rate Outfit ───────────────────────────────────────────────────────────────
@app.post("/gemini/rate-outfit")
async def rate_outfit(image: UploadFile = File(...)):
    image_bytes = await image.read()
    try:
        validate_image(image_bytes)
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid image file.")

    prompt = """You are an expert fashion consultant. Analyze the outfit in this image.

**Rating: X/10**

**What Works Well:**
- (3-4 specific points about color, style, coherence)

**What Could Be Improved:**
- (2-3 honest improvement points)

**Styling Suggestions:**
- (Specific recommendations to elevate the look)

Be honest, constructive, and professional."""

    try:
        image_b64 = base64.b64encode(image_bytes).decode()
        response = client.models.generate_content(
            model=TEXT_MODEL2,
            contents=[{"role": "user", "parts": [
                {"text": prompt},
                {"inline_data": {"mime_type": image.content_type or "image/jpeg", "data": image_b64}}
            ]}]
        )
        return {"rating": response.text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


# ── Color Harmony ─────────────────────────────────────────────────────────────
class ColorRequest(BaseModel):
    colors: list[str]

@app.post("/gemini/rate-color-coherence")
async def rate_color_list(request: ColorRequest):
    colors_text = ", ".join(request.colors)
    prompt = f"""You are a color theory expert specializing in fashion. Analyze this color palette: {colors_text}

**Rating: X/10**

**Color Harmony Analysis:**
(Explain the color relationships - complementary, analogous, triadic, etc.)

**What Works:**
(Which colors harmonize well and why)

**Issues & Fixes:**
(Any clashes and how to resolve them)

**Garment Recommendations:**
(What garment type suits each color best)

IMPORTANT: Convert hex codes to natural color names. Do NOT include hex codes in your response."""

    try:
        response = client.models.generate_content(
            model=TEXT_MODEL2,
            contents=[{"role": "user", "parts": [{"text": prompt}]}]
        )
        return {"rating": response.text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


# ── AI Stylist ────────────────────────────────────────────────────────────────
class AiStylist(BaseModel):
    image_b64: str
    occasion: str
    shopContext: Optional[str] = None
    language: Optional[str] = None
    referenceItems: Optional[list] = None  # [{imageBase64, name, category, color}] — real catalog product photos, labeled

@app.post("/gemini/ai-stylist")
async def ai_stylist(request: AiStylist):
    try:
        clean_b64 = strip_b64(request.image_b64)
        image_bytes = base64.b64decode(clean_b64)
        validate_image(image_bytes)
        clean_items = []
        for it in (request.referenceItems or []):
            if it and it.get("imageBase64"):
                clean_items.append({
                    "imageBase64": strip_b64(it["imageBase64"]),
                    "name": it.get("name", "item"),
                    "category": it.get("category", ""),
                    "color": it.get("color"),
                })
        request = AiStylist(
            image_b64=clean_b64,
            occasion=request.occasion,
            shopContext=request.shopContext,
            language=request.language,
            referenceItems=clean_items
        )
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image: {e}")

    lang = lang_instruction(request.language)

    if request.referenceItems:
        # Shop the Look: we already know the EXACT items (from our catalog DB).
        # Each reference image is explicitly labeled with its category/name/color right
        # before it in the prompt, so Gemini can't lose track of which photo is which garment.
        labeled_extra_images = []
        item_list_lines = []
        for it in request.referenceItems:
            color_part = f", color: {it['color']}" if it.get("color") else ""
            label = f"Garment reference ONLY (not a person) — category: {it['category']}, name: \"{it['name']}\"{color_part}. Copy this exact garment's color/pattern/silhouette onto the person from the first image."
            labeled_extra_images.append({"label": label, "image_b64": it["imageBase64"]})
            item_list_lines.append(f"- {it['category']}: {it['name']}{color_part}")

        prompt = f"""TASK TYPE: single-image edit, NOT image composition or generation.

The FIRST image is the ORIGINAL, UNCHANGEABLE base photo of a real person. Every image after it is
ONLY a color/pattern/material reference for one garment — never a person to blend, merge, or reference
for identity, face, body, skin tone, hair, or pose.

ABSOLUTE RULE — DO NOT VIOLATE: The person in the output must be pixel-for-pixel identical to the
person in the first image in every way EXCEPT the clothing region being changed: same face, same
identity, same skin tone, same body shape and proportions, same hair, same pose, same expression,
same background, same lighting, same camera angle. If you are unsure, err on the side of changing
LESS of the person and only touching the garments.

You are a precise fashion photo editor, not a creative designer. Each reference image after the first
is labeled with which exact garment it shows. Styled for: "{request.occasion}".

The complete outfit to render on the person from the first image:
{chr(10).join(item_list_lines)}

STRICT RULES:
- Reproduce EACH labeled reference item's color, pattern, silhouette, and material as faithfully as
  possible. Do not substitute a different color or style "because it looks better" — accuracy to the
  reference photo matters more than creative flair.
- Every item listed above must appear in the final image — do not skip or drop any of them.
- Do not swap in a different garment than what's shown in its labeled reference photo.
- Do not add extra garments or accessories that are not listed above.
- The person's face, body, pose, and background must remain exactly as in the first image — this is
  a clothing swap on the original photo, not a new photo.{lang}"""

        if request.shopContext:
            # Items whose photo couldn't be fetched still need to be included, described in text
            prompt += f"\n\n{request.shopContext}"

        prompt += "\n\nAfter editing, write 2-3 sentences on why this outfit works for the occasion."
        try:
            image_b64_out, report = generate_with_image(prompt, request.image_b64, labeled_extra_images=labeled_extra_images)
            return {"image_b64": image_b64_out or "", "report": report, "imageGenAvailable": IMAGE_GEN_AVAILABLE}
        except HTTPException:
            raise
        except Exception as e:
            import traceback; traceback.print_exc()
            raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

    prompt = f"""You are an expert fashion designer and stylist. Re-imagine the person in this photo perfectly dressed for: "{request.occasion}".

Do not change their pose, expression, or background. Only reimagine their outfit.

**Outfit Description:**
Describe the complete outfit in detail — garments, colors, fabrics, style aesthetic.

**Why This Works:**
Explain why this outfit is perfect for the occasion — color harmony, style coherence, practicality.

**Styling Tips:**
Accessories, layering, fit details that complete the look.

**Where to Shop:**
Suggest 3-4 types of stores or brands to find similar pieces.{lang}"""

    try:
        image_b64_out, report = generate_with_image(prompt, request.image_b64)
        return {
            "image_b64": image_b64_out or "",
            "report": report,
            "imageGenAvailable": IMAGE_GEN_AVAILABLE
        }
    except HTTPException:
        raise
    except Exception as e:
        import traceback; traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


# ── Structured Outfit Selection (Shop Brands / Complete My Look) ───────────────
# Gemini picks item IDs from the REAL catalog we send it, and must reply with
# strict JSON matching this schema — no free-text parsing, no guessed item data.
class OutfitSelectionRequest(BaseModel):
    image_b64: str
    occasion: str
    mode: str  # "shop" | "complete"
    catalogItemsJson: str
    language: Optional[str] = None

OUTFIT_SELECTION_SCHEMA = {
    "type": "object",
    "properties": {
        "selectedItemIds": {"type": "array", "items": {"type": "integer"}},
        "stylingNotes": {"type": "string"},
    },
    "required": ["selectedItemIds", "stylingNotes"],
}

@app.post("/gemini/select-outfit")
async def select_outfit(request: OutfitSelectionRequest):
    try:
        clean_b64 = strip_b64(request.image_b64)
        image_bytes = base64.b64decode(clean_b64)
        validate_image(image_bytes)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image: {e}")

    lang = lang_instruction(request.language)

    if request.mode == "complete":
        instruction = f"""Look at the outfit the person in this photo is ALREADY wearing.
Occasion: "{request.occasion}".
From the CATALOG below, pick ONLY the items needed to complete what's missing
(e.g. if they have a top but no shoes, pick shoes only). Do not re-pick items
similar to what they're already wearing. Pick at most one item per missing category."""
    else:
        instruction = f"""Style ONE complete outfit for the person in this photo for: "{request.occasion}".
From the CATALOG below, pick exactly one item per relevant category (top, bottom, footwear,
and optionally an accessory) that work well together and suit the person and occasion."""

    prompt = f"""You are an expert fashion stylist. {instruction}{lang}

CATALOG (JSON array of real items — you may ONLY choose ids that appear here):
{request.catalogItemsJson}

Respond with JSON only: selectedItemIds (the chosen catalog item ids) and stylingNotes
(2-4 sentences explaining why this outfit works, in plain prose, no markdown)."""

    try:
        clean_b64 = strip_b64(request.image_b64)
        response = _call_gemini_with_retry(
            TEXT_MODEL,
            [{"role": "user", "parts": [
                {"text": prompt},
                {"inline_data": {"mime_type": "image/jpeg", "data": clean_b64}},
            ]}],
            config=genai_types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=OUTFIT_SELECTION_SCHEMA,
            ),
        )
        import json
        data = json.loads(response.text)
        ids = [int(i) for i in data.get("selectedItemIds", [])]
        notes = data.get("stylingNotes", "").strip()
        return {"selectedItemIds": ids, "stylingNotes": notes}
    except HTTPException:
        raise
    except Exception as e:
        if _is_transient_error(e):
            raise HTTPException(status_code=503, detail="Our AI stylist is experiencing high demand right now. Please try again in a few seconds.")
        import traceback; traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


# ── Wardrobe / "Closet Remix" ─────────────────────────────────────────────────
# Extract the garments a user is wearing (cropped from their REAL photo, never AI-drawn),
# and pick outfits using ONLY items from that user's own wardrobe.
class ExtractWardrobeRequest(BaseModel):
    image_b64: str
    language: Optional[str] = None

WARDROBE_EXTRACT_SCHEMA = {
    "type": "object",
    "properties": {
        "garments": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "category": {"type": "string", "enum": ["TOP", "BOTTOM", "DRESS", "OUTERWEAR", "FOOTWEAR", "ACCESSORY"]},
                    "name": {"type": "string"},
                    "description": {"type": "string"},
                    "colorHex": {"type": "string"},
                    "box2d": {"type": "array", "items": {"type": "integer"}},
                },
                "required": ["category", "name", "description", "colorHex", "box2d"],
            },
        }
    },
    "required": ["garments"],
}

def _box2d_to_pixels(box2d, width: int, height: int):
    """box2d = [ymin, xmin, ymax, xmax] on Gemini's 0-1000 normalized scale."""
    ymin, xmin, ymax, xmax = [max(0, min(1000, int(v))) for v in box2d]
    left, right = sorted((int(xmin / 1000 * width), int(xmax / 1000 * width)))
    top, bottom = sorted((int(ymin / 1000 * height), int(ymax / 1000 * height)))
    if right - left < 8 or bottom - top < 8:
        return None  # degenerate box from a noisy model output
    return left, top, right, bottom

@app.post("/gemini/extract-wardrobe")
async def extract_wardrobe(request: ExtractWardrobeRequest):
    try:
        clean_b64 = strip_b64(request.image_b64)
        image_bytes = base64.b64decode(clean_b64)
        validate_image(image_bytes)
        pil = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image: {e}")
    width, height = pil.size
    lang = lang_instruction(request.language)

    prompt = f"""You are a computer-vision fashion analyst. Identify every distinct garment or visible
accessory the person in this photo is wearing (top, bottom, dress, outerwear, footwear, bag, hat, jewelry...).
For each item give: category, a short product-style name, one short sentence on material/style, the dominant
color as a hex code, and a TIGHT bounding box around just that item as box2d = [ymin, xmin, ymax, xmax]
on a 0-1000 normalized scale (0,0 = top-left). Only include items you can actually see. Never invent items.{lang}"""

    try:
        response = _call_gemini_with_retry(
            WARDROBE_MODEL,
            [{"role": "user", "parts": [
                {"text": prompt},
                {"inline_data": {"mime_type": "image/jpeg", "data": clean_b64}},
            ]}],
            config=genai_types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=WARDROBE_EXTRACT_SCHEMA,
            ),
        )
        data = json.loads(response.text)
    except Exception as e:
        if _is_transient_error(e):
            raise HTTPException(status_code=503, detail="Our AI stylist is experiencing high demand right now. Please try again in a few seconds.")
        logging.exception("extract-wardrobe failed")
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")

    garments = []
    for g in data.get("garments", []) or []:
        box = g.get("box2d")
        if not box or len(box) != 4:
            continue
        try:
            px = _box2d_to_pixels(box, width, height)
            if px is None:
                continue
            buf = io.BytesIO()
            pil.crop(px).save(buf, format="JPEG", quality=90)
        except Exception:
            continue  # skip one bad box instead of failing the whole extraction
        garments.append({
            "category": g.get("category", "ACCESSORY"),
            "name": (g.get("name") or "Unnamed item")[:120],
            "description": g.get("description", ""),
            "colorHex": g.get("colorHex"),
            "imageBase64": base64.b64encode(buf.getvalue()).decode(),
        })
    if not garments:
        raise HTTPException(status_code=422, detail="No wearable garments could be detected. Try a clearer, well-lit full-body photo.")
    return {"garments": garments}


class WardrobeOutfitSelectionRequest(BaseModel):
    image_b64: str
    occasion: str
    wardrobeItemsJson: str
    language: Optional[str] = None

@app.post("/gemini/select-wardrobe-outfit")
async def select_wardrobe_outfit(request: WardrobeOutfitSelectionRequest):
    try:
        clean_b64 = strip_b64(request.image_b64)
        validate_image(base64.b64decode(clean_b64))
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image: {e}")

    prompt = f"""You are an expert personal stylist. Style the person in this photo for: "{request.occasion}".
Pick the best combination ONLY from THEIR OWN WARDROBE below (real clothes they already own, not a store).
Aim for top + bottom (or a dress), footwear, and optionally outerwear/accessory; skip a category if nothing
suitable exists rather than forcing a bad match. At most one item per category. You may ONLY choose ids that
appear in this list.{lang_instruction(request.language)}

WARDROBE (JSON array):
{request.wardrobeItemsJson}

Respond with JSON only: selectedItemIds and stylingNotes (2-4 sentences, plain prose, no markdown)."""

    try:
        response = _call_gemini_with_retry(
            WARDROBE_MODEL,
            [{"role": "user", "parts": [
                {"text": prompt},
                {"inline_data": {"mime_type": "image/jpeg", "data": clean_b64}},
            ]}],
            config=genai_types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=OUTFIT_SELECTION_SCHEMA,
            ),
        )
        data = json.loads(response.text)
        return {
            "selectedItemIds": [int(i) for i in data.get("selectedItemIds", [])],
            "stylingNotes": (data.get("stylingNotes") or "").strip(),
        }
    except Exception as e:
        if _is_transient_error(e):
            raise HTTPException(status_code=503, detail="Our AI stylist is experiencing high demand right now. Please try again in a few seconds.")
        logging.exception("select-wardrobe-outfit failed")
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


# ── Virtual Try-On ────────────────────────────────────────────────────────────
class VirtualTryOnRequest(BaseModel):
    human_byte_string: str
    product_byte_string: str

@app.post("/gemini/virtual-try-on")
async def virtual_try_on(request: VirtualTryOnRequest):
    return await virtual_try_on_gemini(request)

@app.post("/gemini/virtual-try-on/nano-banana")
async def virtual_try_on_gemini(request: VirtualTryOnRequest):
    try:
        validate_image(base64.b64decode(request.human_byte_string))
        validate_image(base64.b64decode(request.product_byte_string))
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid image.")

    prompt = """Edit the person's photo (first image) to show them wearing the clothing item from the second image.

Rules:
- Keep the person's face, hair, skin tone, body EXACTLY the same
- Keep the background EXACTLY the same
- Only change the clothing realistically
- Adjust lighting to look natural and photorealistic

Generate the edited photo."""

    try:
        image_b64_out, report = generate_with_image(prompt, request.human_byte_string, [request.product_byte_string])
        if image_b64_out:
            return {"try_on_image": image_b64_out}
        return {"try_on_image": "", "report": report, "message": "Image generation requires billing. Enable it in your .env: IMAGE_GEN_AVAILABLE=true"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


# ── Generate Model ────────────────────────────────────────────────────────────
class GenerateModelRequest(BaseModel):
    gender: str
    skin_color: str
    hair_color: str
    age_group: str
    upper_wear: bool
    lower_wear: bool
    footwear: bool
    accessories: bool
    outfit_style: str
    background_style: str
    outfit_color_palette: list[str]

@app.post("/gemini/generate-model")
async def generate_model(request: GenerateModelRequest):
    palette = ", ".join(request.outfit_color_palette) if request.outfit_color_palette else "neutral tones"
    outfit_parts = []
    if request.upper_wear: outfit_parts.append("upper garment")
    if request.lower_wear: outfit_parts.append("lower garment")
    if request.footwear: outfit_parts.append("footwear")
    if request.accessories: outfit_parts.append("accessories")
    outfit_desc = " with ".join(outfit_parts) if outfit_parts else "minimal athletic wear"

    prompt = f"""Generate a professional fashion photography image:

Model: {request.age_group} {request.gender}, {request.skin_color} skin tone, {request.hair_color} hair
Outfit: {request.outfit_style} style with {outfit_desc}
Color palette: {palette}
Background: {request.background_style}
Style: High-end fashion magazine quality, professional studio lighting, full body shot
Pose: Confident, natural fashion pose facing camera

IMPORTANT: Convert all hex codes to natural color names. Do NOT include hex codes."""

    try:
        if IMAGE_GEN_AVAILABLE:
            response = client.models.generate_content(
                model=IMAGE_GEN_MODEL,
                contents=[{"role": "user", "parts": [{"text": prompt}]}],
                config=genai_types.GenerateContentConfig(response_modalities=["Text", "Image"])
            )
            image_parts = [p.inline_data.data for p in response.candidates[0].content.parts
                          if hasattr(p, 'inline_data') and p.inline_data]
            if image_parts:
                return {"model_image": base64.b64encode(image_parts[0]).decode()}

        return {"model_image": "", "message": "Image generation requires billing. Enable IMAGE_GEN_AVAILABLE=true in .env"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


# ── Mimick Pose ───────────────────────────────────────────────────────────────
class MimickPoseRequest(BaseModel):
    source_image_b64: str
    target_image_b64: str

@app.post("/gemini/edit-image-to-mimick-target")
async def mimick_pose(request: MimickPoseRequest):
    # Step 1: Describe target pose
    try:
        desc_response = client.models.generate_content(
            model=TEXT_MODEL2,
            contents=[{"role": "user", "parts": [
                {"text": "Describe the pose, angle, expression, and body position of the person in this image. Be precise and concise. Focus only on pose — not clothing or background."},
                {"inline_data": {"mime_type": "image/png", "data": request.target_image_b64}}
            ]}]
        )
        description = desc_response.text

        edit_prompt = f"""Edit the person's photo to match this pose description: {description}

Rules:
- Keep clothing, hair, face EXACTLY the same
- Only change body pose and angle
- Result must look natural and photorealistic"""

        image_b64_out, report = generate_with_image(edit_prompt, request.source_image_b64)
        if image_b64_out:
            return {"result": image_b64_out}
        return {"result": "", "message": "Image generation requires billing. Enable IMAGE_GEN_AVAILABLE=true in .env", "description": description}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error: {str(e)}")


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)
