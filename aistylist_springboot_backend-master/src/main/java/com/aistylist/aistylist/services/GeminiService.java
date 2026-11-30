package com.aistylist.aistylist.services;

import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.multipart.MultipartFile;

import com.aistylist.aistylist.dto.AiStylistRequest;
import com.aistylist.aistylist.dto.AiStylistResponse;
import com.aistylist.aistylist.dto.ColorsCoherenceRequest;
import com.aistylist.aistylist.dto.GenerateModelRequest;
import com.aistylist.aistylist.dto.MimickPoseRequest;
import com.aistylist.aistylist.dto.VirtualTryOnRequest;
import com.aistylist.aistylist.dto.OutfitSelectionRequest;
import com.aistylist.aistylist.dto.OutfitSelectionResponse;

import java.util.Optional;
import java.util.Map;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;

@Service
@RequiredArgsConstructor
public class GeminiService {
    @Autowired
    private final RestTemplate restTemplate;
    // Our RestTemplate is configured with Jackson taking priority for reading responses, so any
    // Python endpoint that returns a JSON object (not a bare JSON string) must be requested as
    // Map.class, not String.class — requesting String.class fails when the body is an object.
    private final ObjectMapper objectMapper = new ObjectMapper();
    @Value("${fastapi.url}") //change this line to .production and it'll automatically switch to production url when deployed
    private String pythonApiUrl;

    public String rateOutfitByGemini(MultipartFile image) {
        try {
            // Create headers for multipart/form-data
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.MULTIPART_FORM_DATA);

            // Create multipart body with proper content type
            MultiValueMap<String, Object> body = new LinkedMultiValueMap<>();
            // Use ByteArrayResource to properly wrap the file bytes
            body.add("image", new org.springframework.core.io.ByteArrayResource(image.getBytes()) {
                @Override
                public String getFilename() {
                    return image.getOriginalFilename();
                }
            });

            HttpEntity<MultiValueMap<String, Object>> requestEntity = 
                new HttpEntity<>(body, headers);

            // Use pythonApiUrl for the request
            Map<?, ?> response = restTemplate.postForObject(
                pythonApiUrl + "/gemini/rate-outfit", 
                requestEntity, 
                Map.class
            );

            return objectMapper.writeValueAsString(response);
        } catch (Exception e) {
            throw new RuntimeException("Failed to rate outfit: " + e.getMessage());
        }
    }

    public String rateColorCoherenceByGemini(ColorsCoherenceRequest request) {
        try {
            // Create headers for application/json
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            HttpEntity<ColorsCoherenceRequest> requestEntity = 
                new HttpEntity<>(request, headers);

            // Use pythonApiUrl for the request
            Map<?, ?> response = restTemplate.postForObject(
                pythonApiUrl + "/gemini/rate-color-coherence", 
                requestEntity, 
                Map.class
            );

            return objectMapper.writeValueAsString(response);
        } catch (Exception e) {
            throw new RuntimeException("Failed to rate color coherence: " + e.getMessage());
        }
    }

/*This receives a request containing two byte strings representing two images and proxies them to the python api
for it to call the vertex virtual try on api and return the results as dict {"try_on_image":BYTE_STRING} */
    public String virtualTryOnByGemini(VirtualTryOnRequest request, String model) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            String additionalPythonUrl="/gemini/virtual-try-on"; //default endpoint
            HttpEntity<VirtualTryOnRequest> requestEntity = new HttpEntity<>(request, headers);
            if(model.equals("nano-banana")){
                additionalPythonUrl="/gemini/virtual-try-on/nano-banana";
            }
            else if (!model.equals("vertex-ai") && !model.isEmpty() && !model.isBlank()){
                throw new RuntimeException("Invalid model specified: " + model);
            }
            
            // Use pythonApiUrl for the request
            Map<?, ?> response = restTemplate.postForObject(
                pythonApiUrl + additionalPythonUrl,
                requestEntity,
                Map.class
            );

            return objectMapper.writeValueAsString(response);
        } catch (Exception e) {
            throw new RuntimeException("Failed to perform virtual try-on: " + e.getMessage());
        }
    }

    // Downloads a catalog item's product photo and returns it base64-encoded so it can be
    // sent to Gemini as a visual reference (instead of just a text description).
    public String downloadImageAsBase64(String imageUrl) {
        try {
            if (imageUrl == null || imageUrl.isBlank()) return null;
            byte[] bytes = restTemplate.getForObject(imageUrl, byte[].class);
            if (bytes == null || bytes.length == 0) return null;
            return java.util.Base64.getEncoder().encodeToString(bytes);
        } catch (Exception e) {
            return null; // skip items whose image can't be fetched rather than failing the whole request
        }
    }

    public AiStylistResponse aiStylistByGemini(AiStylistRequest request, String catalogContext){
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            // If shop mode, inject catalog into the request
            if (catalogContext != null && !catalogContext.isBlank()) {
                request.setShopContext(catalogContext);
            }

            HttpEntity<AiStylistRequest> requestEntity = new HttpEntity<>(request, headers);

            AiStylistResponse response = restTemplate.postForObject(
                pythonApiUrl + "/gemini/ai-stylist",
                requestEntity,
                AiStylistResponse.class
            );

            return response;
        } catch (Exception e) {
            throw new RuntimeException("Failed to perform AI stylist operation: " + e.getMessage());
        }

    } 



    // Structured outfit item selection: Gemini picks item IDs from the real catalog JSON
    // and returns strict JSON (no free-text parsing needed on our side).
    public OutfitSelectionResponse selectOutfitByGemini(OutfitSelectionRequest request) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<OutfitSelectionRequest> requestEntity = new HttpEntity<>(request, headers);

            OutfitSelectionResponse response = restTemplate.postForObject(
                pythonApiUrl + "/gemini/select-outfit",
                requestEntity,
                OutfitSelectionResponse.class
            );
            return response;
        } catch (Exception e) {
            throw new RuntimeException("Failed to select outfit: " + e.getMessage());
        }
    }

    public String generateOutfitByImagen(Optional<GenerateModelRequest> optionalRequest){
        try{
            // Use provided request or generate random default
            GenerateModelRequest request = optionalRequest.orElseGet(GenerateModelRequest::defaultRequest);
            
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            HttpEntity<GenerateModelRequest> requestEntity = new HttpEntity<>(request, headers);

            // Use pythonApiUrl for the request
            Map<?, ?> response = restTemplate.postForObject(
                pythonApiUrl + "/gemini/generate-model",
                requestEntity,
                Map.class
            );
            Object modelImage = response != null ? response.get("model_image") : null;
            return modelImage != null ? modelImage.toString() : "";
        }catch(Exception e){
            throw new RuntimeException("Failed to generate model: " + e.getMessage());
        }
    }








    // ── Wardrobe / "Closet Remix" ──────────────────────────────────────────────
    // Extracts each garment the user is wearing in their uploaded photo (cropped from the REAL
    // photo, never AI-generated) so it can be saved into their personal wardrobe.
    @SuppressWarnings("unchecked")
    public java.util.List<Map<String, Object>> extractWardrobeByGemini(String imageB64, String language) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            Map<String, Object> body = new java.util.HashMap<>();
            body.put("image_b64", imageB64);
            if (language != null) body.put("language", language);
            HttpEntity<Map<String, Object>> requestEntity = new HttpEntity<>(body, headers);

            Map<?, ?> response = restTemplate.postForObject(
                pythonApiUrl + "/gemini/extract-wardrobe",
                requestEntity,
                Map.class
            );
            Object garments = response != null ? response.get("garments") : null;
            return garments instanceof java.util.List ? (java.util.List<Map<String, Object>>) garments : java.util.List.of();
        } catch (Exception e) {
            throw new RuntimeException("Failed to extract wardrobe items: " + e.getMessage());
        }
    }

    // Structured outfit selection from the user's OWN wardrobe items (never a brand catalog).
    public OutfitSelectionResponse selectWardrobeOutfitByGemini(String imageB64, String occasion, String wardrobeItemsJson, String language) {
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            Map<String, Object> body = new java.util.HashMap<>();
            body.put("image_b64", imageB64);
            body.put("occasion", occasion);
            body.put("wardrobeItemsJson", wardrobeItemsJson);
            if (language != null) body.put("language", language);
            HttpEntity<Map<String, Object>> requestEntity = new HttpEntity<>(body, headers);

            OutfitSelectionResponse response = restTemplate.postForObject(
                pythonApiUrl + "/gemini/select-wardrobe-outfit",
                requestEntity,
                OutfitSelectionResponse.class
            );
            return response;
        } catch (Exception e) {
            throw new RuntimeException("Failed to select wardrobe outfit: " + e.getMessage());
        }
    }

    public String mimickPoseByGemini(MimickPoseRequest request){
        try{
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);

            HttpEntity<MimickPoseRequest> requestEntity = new HttpEntity<>(request, headers);

            // Use pythonApiUrl for the request
            Map<?, ?> response = restTemplate.postForObject(
                pythonApiUrl + "/gemini/edit-image-to-mimick-target",
                requestEntity,
                Map.class
            );
            Object result = response != null ? response.get("result") : null;
            return result != null ? result.toString() : "";
        }
        catch(Exception e){
            throw new RuntimeException("Failed to mimick pose: " + e.getMessage());
        }

    }
}