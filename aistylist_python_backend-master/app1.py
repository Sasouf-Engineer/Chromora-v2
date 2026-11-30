from fastapi import FastAPI, File, UploadFile, Form, HTTPException
from fastapi.responses import Response
from google import genai
from dotenv import load_dotenv
import os
from google.genai import types as genai_types
from google.genai.errors import ClientError
from PIL import Image
import io
import base64
import requests
import json
import logging
import asyncio
from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.interval import IntervalTrigger

from pydantic import BaseModel
from typing import Optional
from io import BytesIO
from io import BytesIO
from contextlib import asynccontextmanager

load_dotenv()

# NOTE: FastAPI's @app.on_event is deprecated for lifespan; we'll use a lifespan context manager below
# App will be instantiated after the lifespan is defined
# API_KEY = os.getenv("API_KEY")
GOOGLE_CLOUD_PROJECT = os.getenv("GOOGLE_CLOUD_PROJECT")  # Add your project ID
GOOGLE_CLOUD_REGION = os.getenv("GOOGLE_CLOUD_REGION", "us-central1")  # Add your region

# Spring Boot backend URL - Update this with your actual Render URL
SPRING_BOOT_URL = os.getenv("SPRING_BOOT_URL", "https://aistylist-springboot-backend.onrender.com")

client = genai.Client()

# Initialize scheduler
scheduler = AsyncIOScheduler()

async def ping_spring_boot():
    """
    Ping Spring Boot backend every 5 minutes to prevent Render from spinning it down
    """
    try:
        health_url = f"{SPRING_BOOT_URL}/api/auth/health"
        logging.info(f"Pinging Spring Boot to keep it alive: {health_url}")
        
        response = requests.get(health_url, timeout=10)
        if response.status_code == 200:
            logging.info(f"Spring Boot keep-alive ping successful: {response.json()}")
        else:
            logging.warning(f"Spring Boot ping returned status {response.status_code}")
    except Exception as e:
        logging.warning(f"Spring Boot keep-alive ping failed: {e}. Service might be sleeping.")

@asynccontextmanager
async def lifespan(app):
    """Lifespan context manager for FastAPI.

    Starts the background scheduler on startup and shuts it down on exit.
    Replaces deprecated @app.on_event("startup") and @app.on_event("shutdown").
    """
    # Startup: schedule the ping job and start the scheduler
    scheduler.add_job(
        ping_spring_boot,
        trigger=IntervalTrigger(seconds=300),  # 5 minutes
        id="ping_spring_boot",
        name="Keep Spring Boot alive on Render",
        replace_existing=True,
    )
    scheduler.start()
    logging.info("Scheduler started - will ping Spring Boot every 5 minutes")

    try:
        yield
    finally:
        # Shutdown
        try:
            scheduler.shutdown(wait=False)
        except Exception:
            logging.exception("Error shutting down scheduler")
        logging.info("Scheduler shutdown")

# Instantiate FastAPI with lifespan
app = FastAPI(lifespan=lifespan)

@app.get("/health")
async def health_check():
    """Health check endpoint for monitoring and keep-alive pings"""
    return {"status": "healthy", "message": "FastAPI service is running"}

@app.post("/gemini/rate-outfit")
async def rate_outfit(image: UploadFile = File(...)):
    prompt = """You are an expert fashion consultant and stylist with deep knowledge of modern fashion trends, color theory, and style principles. Analyze the outfit in the uploaded image and provide a comprehensive assessment.

**STRUCTURE YOUR RESPONSE EXACTLY AS FOLLOWS:**

**Rating: X/10**

**Explanation:**
Provide a detailed analysis of the outfit covering:
- Color coordination and harmony
- Style coherence and aesthetic appeal
- Appropriateness for different occasions
- Overall visual impact and modern fashion relevance

**Critique of Shortcomings:**
Honestly identify any weaknesses or areas for improvement:
- Color clashes or mismatches
- Style inconsistencies
- Fit or proportion issues
- Any elements that detract from the overall look

**Styling Suggestions:**
Provide specific recommendations for:
- How to improve the current outfit
- Alternative pieces that would enhance the look
- Occasion-specific modifications
- Accessories that would complement the ensemble

Be objective, honest, and constructive in your feedback. Use professional fashion terminology while remaining accessible. Focus on actionable insights that help improve the wearer's style."""
    
    # Read image bytes
    image_bytes = await image.read()
    
    try:
        # Use Pillow to validate and verify image
        pil_image = Image.open(io.BytesIO(image_bytes))
        
        # Check if format is supported BEFORE verify()
        if pil_image.format not in ["JPEG", "PNG", "WEBP","AVIF"]:
            raise HTTPException(
                status_code=400, 
                detail=f"Unsupported image format: {pil_image.format}. Only JPEG, PNG, and WEBP are supported."
            )
        
        # Verify it's actually an image by loading it
        pil_image.verify()
        
        # Re-open image after verify() since verify() corrupts the image object
        pil_image = Image.open(io.BytesIO(image_bytes))
        
        # Optional: Check image size constraints
        if pil_image.size[0] > 4096 or pil_image.size[1] > 4096:
            raise HTTPException(
                status_code=400,
                detail="Image too large. Maximum size is 4096x4096 pixels."
            )
        
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(
            status_code=400,
            detail="Invalid image file. Please upload a valid image."
        )
    
    try:
        # Convert to base64 for Gemini API
        image_b64 = base64.b64encode(image_bytes).decode('utf-8')
        
        # Continue with Gemini API call
        response = client.models.generate_content(
            model="gemini-2.5-flash",  # Fixed: Use existing model
            contents=[
                {
                    "role":"user",
                    "parts": [
                        {"text": prompt},
                        {
                            "inline_data": {
                                "mime_type": image.content_type,
                                "data": image_b64
                            }
                        }
                    ]
                }
            ]
        )
        
        return {"rating": response.text}
        
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Error processing image with AI: {str(e)}"
        )
class ColorRequest(BaseModel):
    colors:list[str]

@app.post("/gemini/rate-color-coherence")
async def rate_color_list(request: ColorRequest):
    print(f"Received request: {request}")
    print(f"Colors: {request.colors}")
    
    try:
        # Convert hex codes to natural language names for the prompt
        color_descriptions = []
        for color in request.colors:
            if color.startswith('#'):
                # Keep hex for reference but we'll ask AI to interpret
                color_descriptions.append(f"the color {color}")
            else:
                color_descriptions.append(color)
        
        colors_text = ", ".join(color_descriptions)
        
        prompt = f"""You are an expert color theorist and fashion stylist specializing in color harmony and coordination. Analyze the following color palette for fashion applications: {colors_text}

**IMPORTANT FORMATTING REQUIREMENTS:**
- Convert all hex codes to their natural color names (e.g., #ff0000 = red, #a78bfa = light purple/lavender)
- Do NOT include any hex codes in your response
- Structure your response with clear sections using the format below

**STRUCTURE YOUR RESPONSE EXACTLY AS FOLLOWS:**

**Rating: X/10**

**Explanation:**
Provide a comprehensive analysis covering:
- Color theory principles (complementary, analogous, triadic relationships)
- Visual harmony and balance of the palette
- Mood and psychological impact of the color combination
- Versatility across different occasions and seasons
- Modern fashion relevance and trend alignment

**Critique of Shortcomings:**
Honestly assess potential weaknesses:
- Any color clashes or discordant combinations
- Limitations in versatility or occasion appropriateness
- Risk of monotony or lack of visual interest
- Potential styling challenges

**Color-to-Piece Suggestions:**

Provide specific recommendations for each color in the palette:

1. **[Color Name]:** [Describe the color without hex codes]
   * **Garment:** [Specific garment suggestions and reasoning]

2. **[Color Name]:** [Describe the color without hex codes]
   * **Garment:** [Specific garment suggestions and reasoning]

[Continue for each color in the palette]

Be precise, honest, and constructive. Use professional color and fashion terminology while remaining accessible. Focus on practical styling applications and real-world wearability."""
        
        response =  client.models.generate_content(
            model="gemini-2.5-flash",
            contents=[
                {
                    "role":"user",
                    "parts": [
                        
                        {"text": prompt}
                    ]
                }
                
            ]
        )
        return {"rating": response.text}
    except Exception as e:
        print(f"Error in color coherence rating: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error processing color coherence with AI: {str(e)}"
        )

class VirtualTryOnRequestForHuman(BaseModel):
    human_byte_string: str  # Base64-encoded human image
    product_byte_string:str
    
    
    
    

@app.post("/gemini/virtual-try-on")
async def virtual_try_on_human_provided(request: VirtualTryOnRequestForHuman):
    from google.genai.types import RecontextImageSource,ProductImage,Image as GenaiImage
    import tempfile
    import os
    try:
        # Decode base64 strings to bytes
        human_image_bytes = base64.b64decode(request.human_byte_string)
        product_image_bytes = base64.b64decode(request.product_byte_string)
        
        # Validate both images using Pillow
        pil_human_image = Image.open(io.BytesIO(human_image_bytes))
        pil_product_image = Image.open(io.BytesIO(product_image_bytes))
        pil_human_image.verify()
        pil_product_image.verify()
        pil_human_image = Image.open(io.BytesIO(human_image_bytes))
        pil_product_image = Image.open(io.BytesIO(product_image_bytes))
        if pil_human_image.format not in ["JPEG", "PNG", "WEBP","AVIF"]:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported human image format: {pil_human_image.format}. Only JPEG, PNG, and WEBP are supported."
            )
        if pil_product_image.format not in ["JPEG", "PNG", "WEBP","AVIF"]:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported product image format: {pil_product_image.format}. Only JPEG, PNG, and WEBP are supported."
            )

        # Save images to temp files
        with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as human_tmp:
            human_tmp.write(human_image_bytes)
            human_tmp.flush()
            human_image_path = human_tmp.name
        with tempfile.NamedTemporaryFile(suffix=".png", delete=False) as product_tmp:
            product_tmp.write(product_image_bytes)
            product_tmp.flush()
            product_image_path = product_tmp.name
        try:
            person_image = GenaiImage.from_file(location=human_image_path)
            product_image = ProductImage(product_image=GenaiImage.from_file(location=product_image_path))
            try:
                response = client.models.recontext_image(
                    model="virtual-try-on-preview-08-04",
                    source=RecontextImageSource(
                        person_image=person_image,
                        product_images=[product_image],
                    ),
                    config={"person_generation": "ALLOW_ALL",
                            "base_steps":128}
                )
            except Exception as e:
                # If the error is from the genai client complaining about missing masks,
                # fallback to the nano-banana endpoint implementation and return its result.
                msg = str(e)
                if (isinstance(e, ClientError) and "masks_to_keep cannot be empty" in msg) or ("masks_to_keep" in msg and "empty" in msg):
                    # Call the nano-banana handler directly and return its result
                    return await virtual_try_on_nano_banana(request)
                # otherwise re-raise to be handled by outer exception
                raise
            
            response.generated_images[0].image.save("output.png")
            with open("output.png", "rb") as f:
                response_b64 = base64.b64encode(f.read()).decode('utf-8')
                os.remove("output.png")
            return {"try_on_image": response_b64}
        finally:
            os.remove(human_image_path)
            os.remove(product_image_path)
    except Exception as e:
        logging.error(
            f"Error in virtual try-on: {str(e)} | Human image bytes length: {len(request.human_byte_string)} | Product image bytes length: {len(request.product_byte_string)}",
            exc_info=True
        )
        with open("debug_human_image.jpg", "wb") as f:
            f.write(human_image_bytes)
        print(f"Error in virtual try-on: {str(e)}")
        raise HTTPException(
            status_code=500,
            detail=f"Error processing virtual try-on with AI: {str(e)}"
        )
        
class AiStylist(BaseModel):
    #FINALLY HERE COMES THE LEGEND
    image_b64:str
    occasion:str
    shopContext: Optional[str] = None
    language: Optional[str] = None  # "fr", "ar", or None for English
    
    
    
@app.post("/gemini/ai-stylist")
async def ai_stylist(request:AiStylist):
    try:
        image_bytes = base64.b64decode(request.image_b64)
        pil_image = Image.open(io.BytesIO(image_bytes))
        pil_image.verify()
        pil_image = Image.open(io.BytesIO(image_bytes))
        if pil_image.format not in ["JPEG", "PNG", "WEBP","AVIF"]:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported image format: {pil_image.format}. Only JPEG, PNG, and WEBP are supported."
            )
        
        # Optional: Check image size constraints
        if pil_image.size[0] > 20000 or pil_image.size[1] > 20000:
            raise HTTPException(
                status_code=400,
                detail="Image too large. Maximum size is 4096x4096 pixels."
            )
        
        # Build language instruction
        lang_instruction = ""
        if request.language == "fr":
            lang_instruction = "\n\nIMPORTANT: Respond entirely in French. Use professional French fashion terminology."
        elif request.language == "ar":
            lang_instruction = "\n\nمهم: أجب باللغة العربية بالكامل. استخدم مصطلحات الموضة المهنية باللغة العربية."

        prompt = """You are an expert fashion designer and stylist with deep knowledge of modern fashion trends, styles, coherence and color theory. Re-imagine the person in the uploaded image dressed perfectly for the following occasion: {occasion}.

**STRUCTURE YOUR RESPONSE EXACTLY AS FOLLOWS:**

    **Occasion: {occasion}**
    **Important note: Do not change the person's pose, expression, or background. Only change their outfit to suit the occasion perfectly. if the outfit isn't complete in the given image, don't imagine the rest, just imagine what you see**        

**Outfit Description:**
Provide a detailed description of the outfit you generated:
- Key garment pieces and their characteristics
- Color palette and combinations used
- Style aesthetic (e.g., formal, casual, contemporary, classic)
- Fabric choices and textures

**Why This Works:**
Explain why this outfit is perfectly suited for the occasion:
- Appropriateness for the event/setting
- Color harmony and visual impact
- Style coherence and modern relevance
- Comfort and practicality considerations

**Styling Details:**
Highlight the specific elements that elevate the look:
- Accessories and how they complement the outfit
- Layering techniques or structural elements
- Attention to fit and proportions
- Seasonal appropriateness

**Fashion Principles Applied:**
Explain the design and styling principles used:
- Color theory applications
- Balance and proportion
- Trend integration while maintaining timelessness
- Personal style enhancement

Be precise, professional, and inspirational in your description. Use fashion industry terminology while remaining accessible. Focus on how the outfit empowers the wearer for their specific occasion.""".format(occasion=request.occasion) + lang_instruction

        # If shop context provided, append it to the prompt
        if request.shopContext:
            prompt = prompt + """

SHOP THE LOOK MODE - IMPORTANT INSTRUCTIONS:
You MUST select items from the partner catalog below to compose this outfit.
Do NOT invent or use items not in this list.
After your outfit description, include a JSON block with the items you selected.

""" + request.shopContext
        response = client.models.generate_content(
            model="gemini-2.5-flash-image-preview",
            contents=[
                {
                    "role":"user",
                    "parts": [
                        {"text": prompt},
                        {
                            "inline_data": {
                                "mime_type": "image/png",
                                "data": request.image_b64
                            }
                        }
                    ]
                }
            ]
        )
        # Extract image and text from response
        # Filter out thought/reasoning parts and only get final output
        image_parts = []
        text_parts = []

        for part in response.candidates[0].content.parts:
            # Skip thought/reasoning parts
            if hasattr(part, 'thought') and part.thought:
                continue
            
            if hasattr(part, 'inline_data') and part.inline_data:
                image_parts.append(part.inline_data.data)
            elif hasattr(part, 'text') and part.text:
                text_parts.append(part.text)

        # Get the first generated image (should only be one)
        if not image_parts:
            raise HTTPException(
                status_code=500,
                detail="No image was generated in the response"
            )

        generated_image_b64 = base64.b64encode(image_parts[0]).decode('utf-8')

# Combine all text parts into the report
        report = "\n".join(text_parts) if text_parts else "No description provided"

        return {
        "image_b64": generated_image_b64,
        "report": report
        }

    except Exception as e:
        raise HTTPException(
                status_code=500,
                detail=f"Error processing request: {str(e)}"
                )
        
@app.post("/gemini/virtual-try-on/nano-banana")
async def virtual_try_on_nano_banana(request : VirtualTryOnRequestForHuman):
    """this endpoint is an alternative to the virtual try on api provided by vertex ai, it uses 
    the nano banana model hosted on vertex ai to do virtual try on, it is not as good as the gemini model but it is cheaper and faster"""
    try:
        human_image_bytes = base64.b64decode(request.human_byte_string)
        product_image_bytes = base64.b64decode(request.product_byte_string)
        
        pil_human_image = Image.open(io.BytesIO(human_image_bytes))
        pil_product_image = Image.open(io.BytesIO(product_image_bytes))
        pil_human_image.verify()
        pil_product_image.verify()
        pil_human_image = Image.open(io.BytesIO(human_image_bytes))
        pil_product_image = Image.open(io.BytesIO(product_image_bytes))
        if pil_human_image.format not in ["JPEG", "PNG", "WEBP","AVIF"]:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported human image format: {pil_human_image.format}. Only JPEG, PNG, and WEBP are supported."
            )
        if pil_product_image.format not in ["JPEG", "PNG", "WEBP","AVIF"]:
            raise HTTPException(
                status_code=400,
                detail=f"Unsupported product image format: {pil_product_image.format}. Only JPEG, PNG, and WEBP are supported."
            )
            
        prompt = """You are an expert fashion editor, designer and stylist with deep respect for identity preservation. Your task is to seamlessly integrate the provided clothing item onto the person in the uploaded image, ensuring the outfit looks natural and perfectly suited for the individual.
        **IMPORTANT: Do not alter the person's pose, expression, or background. Only change their outfit to incorporate the provided clothing item naturally. If the outfit isn't complete in the given image, don't imagine the rest, just imagine what you see.**
        **IMPORTANT: If the clothing item needs to be resized, rotated, or adjusted in any way to fit the person naturally, do so with utmost care to maintain realism and proportionality.**
        **IMPORTANT: if the clothing item has shorter sleeves or pants do not extend the item, and try to reimagine as realistically as possible in the case of covered areas like forearms or lower legs.**
        **TOLERANCE: if the provided item doesn't fit perfectly, make it fit as best as you can, if the image lacks an element and the provided product is an entire outfit, just use the elements of the outfit that already exist in the image and in case the missing items can be added(like watches, bracelets, necklaces, hats, glasses) add them in a way that looks natural and not forced.**
        **OUTPUT: Generate a single high-quality image in PNG format that showcases the person wearing the provided clothing item naturally.**
        **INPUT: The first image is always guaranteed to be a person, the second image is always guaranteed to be a clothing item.The clothing item maybe worn by a different individual, in that case just clone the clothes to the person image, never prioritize the product image over the human image.**
        """
        response = client.models.generate_content(
            model="gemini-3-pro-image-preview",
            contents=[
                {
                    "role":"user",
                    "parts": [
                        {"text": prompt},
                        {
                            "inline_data": {
                                "mime_type": "image/png",
                                "data": request.human_byte_string
                            }
                        },
                        {
                            "inline_data": {
                                "mime_type": "image/png",
                                "data": request.product_byte_string
                            }
                        }
                    ]
                }
            ]
        )
        image_parts = []
        for part in response.candidates[0].content.parts:
            if hasattr(part, 'inline_data') and part.inline_data:
                image_parts.append(part.inline_data.data)
        if not image_parts:
            raise HTTPException(
                status_code=500,
                detail="No image was generated in the response"
            )
        generated_image_b64 = base64.b64encode(image_parts[0]).decode('utf-8')
        return {"try_on_image": generated_image_b64}
    except Exception as e:
        raise HTTPException(
                status_code=500,
                detail=f"Error processing request: {str(e)}"
                )
        




class GenerateModelRequest(BaseModel):
    gender:str
    skin_color:str 
    hair_color:str
    age_group:str
    upper_wear:bool 
    lower_wear:bool
    footwear:bool
    accessories:bool
    outfit_style:str
    background_style:str
    outfit_color_palette:list[str]

@app.post("/gemini/generate-model")
async def generate_model(request: GenerateModelRequest):
    try:
        # Final optimized prompt builder for production virtual try-on use
        def build_prompts(req: GenerateModelRequest):
            gender_l = (req.gender or '').lower()
            upper = bool(req.upper_wear)
            lower = bool(req.lower_wear)
            accessories = bool(req.accessories)
            age = req.age_group or 'adult'
            skin = req.skin_color or 'medium'
            hair = req.hair_color or 'natural'
            bg = req.background_style or 'clean studio background'

            # Palette string for when clothing exists
            palette_str = ''
            if (upper or lower) and req.outfit_color_palette:
                palette_str = f"Color palette: {', '.join(req.outfit_color_palette)}. "

            # Simplified negative prompt - avoid mentioning problematic content
            negative = (
                "blur, low quality, cropped image, cropped head, cropped feet, missing body parts, hex codes"
                "watermark, text, logo, 3d render, cartoon, illustration, "
                "heavy layering, cluttered background, harsh shadows, low resolution, "
                "distorted anatomy, unnatural proportions"
            )

            # Accessories handling
            acc_note = 'Minimal accessories: watch or bracelet only.' if accessories else 'No accessories.'

            # Footwear handling
            footwear_shoes = 'Wearing neutral athletic shoes.'
            barefoot_phrase = 'Barefoot with visible feet.'

            # Universal framing
            framing = 'Full-body professional studio photograph from head to toes, complete body visible, no cropping. Front-facing, neutral standing pose, relaxed arms at sides.No hex codes or any codes included.'


            # Add hex code instructions to all prompts
            hex_instructions = ("IMPORTANT: If you are given any hex color codes (e.g., for hair color, skin color, clothing, etc.), always convert them to their natural color names (e.g., #a52a2a = brown, #000000 = black, #ffcc99 = light beige). Do NOT include any hex codes in your response. Only use natural color names in all descriptions.\n\n")

            # Case A: Both upper and lower missing
            if not upper and not lower:
                if gender_l == 'male':
                    clothing_desc = 'bare athletic upper body and fitted black athletic shorts'
                else:
                    clothing_desc = 'neutral beige sports bra and fitted black athletic shorts'
                footwear_append = f" {footwear_shoes}" if req.footwear else f" {barefoot_phrase}"
                prompt = (
                    hex_instructions +
                    f"Professional fashion reference photograph for virtual clothing try-on system.\n\n"
                    f"Model: {age} {req.gender if req.gender else 'person'} with {skin} skin tone and {hair} hair.\n"
                    f"Attire: {clothing_desc}. Minimal base layer clothing for garment overlay reference.{footwear_append}\n"
                    f"{framing}\n"
                    f"Setting: {bg}. Professional studio lighting, high resolution, even illumination.\n"
                    f"Purpose: E-commerce product photography reference for virtual garment fitting technology.\n"
                    f"{acc_note}"
                )
                return prompt, negative, 12, 1

            # Case B: Lower-only (upper missing)
            if not upper and lower:
                if gender_l == 'male':
                    upper_desc = 'bare athletic upper body with natural shoulder definition'
                else:
                    upper_desc = 'neutral beige sports bra providing torso coverage'
                lower_desc = f"fitted {req.outfit_style or 'athletic pants'} as provided garment"
                footwear_append = f" {footwear_shoes}" if req.footwear else f" {barefoot_phrase}"
                prompt = (
                    hex_instructions +
                    f"Professional fashion reference photograph for virtual clothing try-on system.\n\n"
                    f"Model: {age} {req.gender} with {skin} skin tone and {hair} hair.\n"
                    f"Upper body: {upper_desc}. Head and shoulders fully visible.\n"
                    f"Lower body: {lower_desc}.{footwear_append}\n"
                    f"{framing}\n"
                    f"Setting: {bg}. Professional studio lighting, high resolution.\n"
                    f"Purpose: E-commerce product photography reference for virtual garment fitting technology.\n"
                    f"No outfit color palette applied. {acc_note}"
                )
                return prompt, negative, 12, 1

            # Case C: Upper-only (lower missing)
            if upper and not lower:
                if gender_l == 'male':
                    lower_desc = 'fitted black athletic shorts'
                else:
                    lower_desc = 'fitted black athletic shorts'
                footwear_append = f" {footwear_shoes}" if req.footwear else f" {barefoot_phrase}"
                prompt = (
                    hex_instructions +
                    f"Professional fashion reference photograph for virtual clothing try-on system.\n\n"
                    f"Model: {age} {req.gender} with {skin} skin tone and {hair} hair.\n"
                    f"Upper body: {req.outfit_style or 'fitted top'} as provided garment. Head and shoulders fully visible.\n"
                    f"Lower body: {lower_desc}.{footwear_append}\n"
                    f"{framing}\n"
                    f"Setting: {bg}. Professional studio lighting, high resolution.\n"
                    f"Purpose: E-commerce product photography reference for virtual garment fitting technology.\n"
                    f"No outfit color palette applied. {acc_note}"
                )
                return prompt, negative, 12, 1

            # Case D: Both upper and lower present
            outfit_desc = f"{req.outfit_style or 'form-fitting contemporary'} outfit"
            footwear_append = f" {footwear_shoes}" if req.footwear else f" {barefoot_phrase}"
            prompt = (
                hex_instructions +
                f"Professional fashion reference photograph for virtual clothing try-on system.\n\n"
                f"Model: {age} {req.gender} with {skin} skin tone and {hair} hair.\n"
                f"Outfit: {outfit_desc} with clean lines and fitted silhouette. {palette_str}Head and torso clearly visible.{footwear_append}\n"
                f"{framing}\n"
                f"Setting: {bg}. Professional studio lighting, high resolution, even illumination.\n"
                f"Purpose: E-commerce product photography reference.\n"
                f"{acc_note}"
            )
            return prompt, negative, 12, 1

        # Build prompt and parameters
        prompt, negative_prompt, guidance_scale, number_of_images = build_prompts(request)

        # Print the final prompt and negative prompt to console for inspection
        try:
            print("=== GENERATED PROMPT for /gemini/generate-model ===")
            print(prompt)
            print("=== NEGATIVE PROMPT ===")
            print(negative_prompt)
            print("=== END PROMPTS ===")
        except Exception:
            pass

        # Log the final prompt for debugging as well
        try:
            logging.debug("Generated prompt for /gemini/generate-model: %s", prompt)
        except Exception:
            pass

        response = client.models.generate_images(
            model="imagen-4.0-generate-001",
            prompt=prompt,
            config={
                "number_of_images": number_of_images,
                "aspect_ratio": "9:16",
                "person_generation": "ALLOW_ALL",
                "negative_prompt": negative_prompt,
                "guidance_scale": guidance_scale,
            }
        )
        
        if not response.generated_images:
            raise HTTPException(
                status_code=500,
                detail="No image was generated in the response"
            )

        img_obj = response.generated_images[0].image
        image_bytes = None
        tried_methods = []

        # Method 1: Try to get image_bytes directly
        try:
            if img_obj.image_bytes:
                image_bytes = img_obj.image_bytes
                tried_methods.append('direct_image_bytes')
                logging.info("generate_model: Got image bytes directly from image_bytes attribute")
        except (ValueError, AttributeError) as e:
            tried_methods.append(f'image_bytes_failed:{type(e).__name__}')
            logging.debug("generate_model: image_bytes access failed: %s", e)

        # Method 2: If image_bytes is None, check for gcs_uri and download it
        if image_bytes is None and img_obj.gcs_uri:
            gcs_uri = img_obj.gcs_uri
            tried_methods.append(f'gcs_uri_found:{gcs_uri}')
            logging.info(f"generate_model: Found gcs_uri: {gcs_uri}")
            
            try:
                # Convert gs://bucket/path to https://storage.googleapis.com/bucket/path
                if gcs_uri.startswith('gs://'):
                    # Remove gs:// prefix and construct public URL
                    path = gcs_uri[5:]  # Remove 'gs://'
                    public_url = f"https://storage.googleapis.com/{path}"
                    
                    logging.info(f"generate_model: Downloading from public GCS URL: {public_url}")
                    resp = requests.get(public_url, timeout=30)
                    
                    if resp.status_code == 200:
                        image_bytes = resp.content
                        tried_methods.append('gcs_public_url_success')
                        logging.info("generate_model: Successfully downloaded image from GCS public URL")
                    else:
                        tried_methods.append(f'gcs_public_url_failed:status_{resp.status_code}')
                        logging.error(f"generate_model: GCS public URL returned status {resp.status_code}")
                        logging.error(f"generate_model: Response: {resp.text[:500]}")
                else:
                    tried_methods.append('gcs_uri_not_gs_protocol')
                    logging.warning(f"generate_model: gcs_uri doesn't start with gs://: {gcs_uri}")
            except Exception as e:
                tried_methods.append(f'gcs_download_exception:{type(e).__name__}')
                logging.error(f"generate_model: Failed to download from GCS: {e}", exc_info=True)

        # Final check - nothing worked
        if image_bytes is None:
            # Log all available attributes for debugging (safely, without accessing properties)
            try:
                obj_dict_keys = list(img_obj.__dict__.keys()) if hasattr(img_obj, '__dict__') else []
                class_attrs = [attr for attr in dir(type(img_obj)) if not attr.startswith('__')]
                logging.error("generate_model: failed to retrieve image bytes after all fallbacks.")
                logging.error(f"generate_model: Tried methods: {tried_methods}")
                logging.error(f"generate_model: Image object type: {type(img_obj)}")
                logging.error(f"generate_model: Object __dict__ keys: {obj_dict_keys}")
                logging.error(f"generate_model: Class attributes: {class_attrs}")
            except Exception as log_err:
                logging.error(f"generate_model: Could not log object details: {log_err}")
            
            raise HTTPException(
                status_code=500,
                detail=(
                    "Error processing request: failed to retrieve generated image bytes. "
                    f"SDK returned image object without accessible bytes. "
                    f"Tried methods: {tried_methods}. Object type: {type(img_obj).__name__}"
                )
            )

        # Encode to base64
        image_b64 = base64.b64encode(image_bytes).decode('utf-8')
        return {"model_image": image_b64}
        
    except HTTPException:
        raise
    except Exception as e:
        logging.exception("generate_model: Unexpected error")
        raise HTTPException(
            status_code=500,
            detail=f"Error processing request: {str(e)}"
        )
        








# class EditPoseStickmanRequest(BaseModel):
#     stickman_image_b64:str
#     model_image_b64:str
# @app.post("/gemini/edit-pose-stickman")
# async def edit_pose_stickman(request:EditPoseStickmanRequest): 
#     try:
#         prompt = """You are an expert image editor specializing in fashion and human figures, with deep knowledge of pose adjustment and perspective correction and deep respect for identity preservation.
#         Your task is to adjust the pose of the person in the provided model image to match the stickman pose in the provided stickman image, the stickman pose may be unrealistic or offers unrealistic
#         flexibility, you don't have to take it as is, try to get as close as possible while maintaining a natural and realistic look.
#         **IMPORTANT: Do not alter the person's expression, or background. Only change their pose to incorporate the provided stickman pose naturally. If the pose isn't fully clear in the given stickman image, just use the parts that are clear.**
#         **OUTPUT: Generate a single high-quality image in PNG format that showcases the person in the new pose naturally. no text included.**
#         **INPUT: The first image is always guaranteed to be a stickman pose, the second image is always guaranteed to be a person.**
        
#         """

#         response = client.models.generate_content(
#             model="gemini-2.5-flash-image-preview",
#             contents=[
#                 {
#                     "role":"user",
#                     "parts": [
#                         {"text": prompt},
#                         {
#                             "inline_data": {
#                                 "mime_type": "image/png",
#                                 "data": request.stickman_image_b64
#                             }
#                         },
#                         {
#                             "inline_data": {
#                                 "mime_type": "image/png",
#                                 "data": request.model_image_b64
#                             }
#                         }
#                     ]
#                 }
#             ]
#         )

#         # Defensive checks: ensure we have candidates and parts before iterating
#         if not getattr(response, 'candidates', None):
#             logging.error("edit_pose_stickman: no candidates in model response. Full response: %s", repr(response))
#             raise HTTPException(status_code=500, detail="Model returned no candidates")

#         candidate = response.candidates[0]
#         content = getattr(candidate, 'content', None)
#         parts = getattr(content, 'parts', None) if content is not None else None
#         if not parts:
#             logging.error("edit_pose_stickman: candidate has no content.parts. Candidate: %s", repr(candidate))
#             raise HTTPException(status_code=500, detail="Model candidate has no content parts")

#         # Collect base64 strings for any inline image parts. The SDK may return bytes or already-encoded strings.
#         image_b64_list = []
#         for part in parts:
#             if part is None:
#                 continue
#             inline = getattr(part, 'inline_data', None)
#             if inline is None or getattr(inline, 'data', None) is None:
#                 continue
#             data = inline.data
#             # If data is bytes, encode to base64 string. If it's already a string, assume it's base64 and use it.
#             try:
#                 if isinstance(data, (bytes, bytearray)):
#                     b64 = base64.b64encode(bytes(data)).decode('utf-8')
#                     image_b64_list.append(b64)
#                 elif isinstance(data, str):
#                     # Heuristic: if looks like raw bytes string, try to decode; otherwise assume base64 string
#                     image_b64_list.append(data)
#                 else:
#                     logging.debug("edit_pose_stickman: unsupported inline data type: %s", type(data))
#             except Exception as ex:
#                 logging.exception("edit_pose_stickman: failed to process inline part: %s", ex)

#         if not image_b64_list:
#             logging.error("edit_pose_stickman: no inline image parts found after parsing. Full candidate: %s", repr(candidate))
#             raise HTTPException(status_code=500, detail="No image was generated in the response")

#         # Return the first generated image (already base64 string)
#         return image_b64_list[0]
#     except Exception as e:
#         print(f"Error in edit pose stickman: {str(e)}")
#         raise HTTPException(
#                 status_code=500,
#                 detail=f"Error processing request: {str(e)}"
#                 )
        


class EditImageToMimickTargetRequest(BaseModel):
    source_image_b64:str
    target_image_b64:str

@app.post("/gemini/edit-image-to-mimick-target")
async def edit_image_to_mimick_target(request:EditImageToMimickTargetRequest):
    try:
        description_prompt = """you are an expert image analyst, your task is to describe the provided image in detail focusion on the pose, expression, and mood of the person in it. 
        your description will be used to guide an image generation model to edit another image to mimick the pose,perspective, angle, expression and mood of the described image.
        if you deem it necessary, you can also include details to instruct the generation model which will be google gemini 2.5 flash image preview.
        be precise and concise, avoid unnecessary details about the background or clothing, focus on pose, expression and mood.
        """
        # First, get the description of the target image
        response_desc = client.models.generate_content(
            model="gemini-2.5-flash",
            contents=[
                {
                    "role":"user",
                    "parts": [
                        {"text": description_prompt},
                        {
                            "inline_data": {
                                "mime_type": "image/png",
                                "data": request.target_image_b64
                            }
                        }
                    ]
                }
            ]
        )
        description_text = ""
        for part in response_desc.candidates[0].content.parts:
            if hasattr(part, 'text') and part.text:
                description_text += part.text
        # Now, use the description to guide the editing of the source image
        edit_prompt = f"""You are an expert image editor specializing in fashion and human figures, with deep knowledge of pose adjustment, expression replication, and mood conveyance.
        Your task is to adjust the pose, expression, perspective, angle, and mood of the person in the provided source image to match the following description: {description_text}
        **IMPORTANT: Do not alter the person's clothing or background. Only change their pose, expression, and mood to incorporate the described attributes naturally.**
        **OUTPUT: Generate a single high-quality image in PNG format that showcases the person with the new pose, expression, and mood naturally. no text included.**
        
        """
        response_edit = client.models.generate_content(
            model="gemini-3-pro-image-preview",
            contents=[
                {
                    "role":"user",
                    "parts": [
                        {"text": edit_prompt},
                        {
                            "inline_data": {
                                "mime_type": "image/png",
                                "data": request.source_image_b64
                            }
                        }
                    ]
                }
            ]
        )
        image_parts = []
        for part in response_edit.candidates[0].content.parts:
            if hasattr(part, 'inline_data') and part.inline_data:
                image_parts.append(part.inline_data.data)
        if not image_parts:
            raise HTTPException(
                status_code=500,
                detail="No image was generated in the response"
            )
        generated_image_b64 = base64.b64encode(image_parts[0]).decode('utf-8')
        return  generated_image_b64
    except Exception as e:
        raise HTTPException(
                status_code=500,
                detail=f"Error processing request: {str(e)}"
                )

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=True)

