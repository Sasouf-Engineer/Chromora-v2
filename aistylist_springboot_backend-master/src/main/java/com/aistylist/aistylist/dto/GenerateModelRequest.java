package com.aistylist.aistylist.dto;

import java.util.Random;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class GenerateModelRequest {
    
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
    

private String gender;
private String skin_color;
private String hair_color;
private String age_group;
private Boolean upper_wear;
private Boolean lower_wear;
private Boolean footwear;
private Boolean accessories;
private String outfit_style;
private String background_style;
private String[] outfit_color_palette;

public static GenerateModelRequest defaultRequest(){
    String[] genders = {"male", "female"};
    String[] skinTones = {"light", "medium", "dark", "tan"};
    String[] hairColors = {"black", "brown", "blonde", "red", "gray"};
    String[] ageGroups = {"young adult", "mid-twenties", "thirties", "middle-aged"};
    String[] styles = {"casual", "streetwear", "minimal", "athletic", "professional"};
    String[] backgrounds = {"white studio", "urban", "neutral gray", "soft gradient"};
    
    Random random = new Random();
    
    return GenerateModelRequest.builder()
        .gender(genders[random.nextInt(genders.length)])
        .skin_color(skinTones[random.nextInt(skinTones.length)])
        .hair_color(hairColors[random.nextInt(hairColors.length)])
        .age_group(ageGroups[random.nextInt(ageGroups.length)])
        .upper_wear(false)
        .lower_wear(false)
        .footwear(false)
        .accessories(false)
        .outfit_style(styles[random.nextInt(styles.length)])
        .background_style(backgrounds[random.nextInt(backgrounds.length)])
        .outfit_color_palette(new String[]{"white", "black", "gray"})
        .build();
}
}
