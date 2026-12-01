import { HttpClient } from '@angular/common/http';
import { Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment }from '../../environments/currentEnvironment';

export interface ColorsCoherenceRequest {
  colors: string[];
}

@Injectable({
  providedIn: 'root'
})
export class AiService {
  private http: HttpClient; 
  private baseUrl: string;
  
  constructor(http: HttpClient) {
    this.http = http;
    this.baseUrl = `${environment.apiBaseUrl}/api/ai/`;
  }

  async rateOutfit(formData: FormData) {
    try {
      const response = await firstValueFrom(this.http.post(this.baseUrl + "rate-outfit", formData));
      console.log("Rate outfit response:", response);
      return response;
    } catch (error) {
      console.error("Error rating outfit:", error);
      throw error;
    }
  }

  async rateColorCoherence(request: ColorsCoherenceRequest) {
    try {
      const response = await firstValueFrom(
        this.http.post(this.baseUrl + "rate-color-coherence", request, {
          headers: {
            'Content-Type': 'application/json'
          },
          responseType: 'text' // Backend returns string
        })
      );
      console.log("Rate color coherence response:", response);
      return response;
    } catch (error) {
      console.error("Error rating color coherence:", error);
      throw error;
    }
  }

  /**
   * New virtualTryOn method
   * @param humanImageBase64 Base64 string of the human image
   * @param productImageBase64 Base64 string of the product image
   * @returns Promise<string> - base64 string of the generated try-on image
   */
  async virtualTryOn(humanImageBase64: string, productImageBase64: string, model:string): Promise<string> {
    try {
      const payload = {
        human_byte_string: humanImageBase64,
        product_byte_string: productImageBase64
      };
      const response = await firstValueFrom(
        this.http.post(this.baseUrl + "virtual-try-on?model="+model,

           payload, {
          headers: {
            'Content-Type': 'application/json'
          },
          responseType: "text"  // Backend returns base64 string
        })
      );
      console.log("Virtual try-on response:", response);
      return response as string;
    } catch (error) {
      console.error("Error during virtual try-on:", error);
      throw error;
    }
  }



  


  async aiStylist(imageBase64:string, occasion:string){
    return this.aiStylistWithLang(imageBase64, occasion, '');
  }

  async aiStylistWithLang(imageBase64:string, occasion:string, languageSuffix:string){
    try{
      const fullOccasion = occasion + (languageSuffix || '');
      const response = await firstValueFrom(
        this.http.post(this.baseUrl+"ai-stylist", {image_b64:imageBase64, occasion:fullOccasion},{
          headers:{ 'Content-Type':'application/json' },
          responseType:'json'
        })
      );
      return response as {image_b64:string, report:string};
    }catch(error){
      console.error("Error during AI Stylist:", error)
      throw(error)
    }
  }





  //all the parameters here are optional for flexibility
  async generateModelByImagen(
    gender?:string,
    skin_color?:string,
    hair_color?:string,
    age_group?:string,        
    upper_wear?:boolean,
    lower_wear?:boolean,
    footwear?:boolean,
    accessories?:boolean,
    outfit_style?:string,
    background_style?:string,
    outfit_color_palette?:string[]
  ){
    try{
      const payload:any = {
        gender: gender? gender : "male",
        skin_color: skin_color? skin_color : "light", 
        hair_color: hair_color? hair_color : "brown", 
        age_group: age_group? age_group : "adult",  
        upper_wear: upper_wear !== undefined ? upper_wear : false, 
        lower_wear: lower_wear !== undefined ? lower_wear : false,
        footwear: footwear !== undefined ? footwear : false,
        accessories: accessories !== undefined ? accessories : false,
        outfit_style: outfit_style? outfit_style : "casual",
        background_style: background_style? background_style : "urban",
        outfit_color_palette: outfit_color_palette? outfit_color_palette : ["black", "white"]
        
      }

      const response = await firstValueFrom(this.http.post(this.baseUrl+"generate-model", payload,{
        headers:{
          'Content-Type':'application/json'
        },
        responseType:'text'
      }))
      console.log("Model generation by Imagen response:", response)
      return response as string;
      

      

  
    // class GenerateModelRequest(BaseModel):
//     gender:str
//     skin_color:str 
//     hair_color:str
//     age_group:str
//     upper_wear:bool 
//     lower_wear:bool
//     footwear:bool
//     accessories:bool
//     outfit_style:str
//     background_style:str
//     outfit_color_palette:list[str]

  }catch(error){
    console.error("Error during model generation by Imagen:", error)
    throw(error)
}
  }


  async mimickPose(sourceImageBase64:string, targetImageBase64:string): Promise<string>{
    try{
      const payload = {
        source_image_b64: sourceImageBase64,
        target_image_b64: targetImageBase64
      };
      const response = await firstValueFrom(
        this.http.post(this.baseUrl + "mimick-pose",

           payload, {
          headers: {
            'Content-Type': 'application/json'
          },
          responseType: "text"  // Backend returns base64 string
        })
      );
      console.log("Mimick pose response:", response);
      return response as string;
    } catch (error) {
      console.error("Error during mimick pose:", error);
      throw error;
    }
  } 
}

