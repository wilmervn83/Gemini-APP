import { GoogleGenAI, Modality } from "@google/genai";

const API_KEY = process.env.API_KEY;
if (!API_KEY) {
    throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

export const enhancePrompt = async (prompt: string): Promise<string> => {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                systemInstruction: `You are a professional prompt engineer for AI image generation models. 
                Take the user's simple idea and expand it into a detailed, vivid, and descriptive prompt that will generate a spectacular image. 
                Focus on details like lighting, composition, style, and mood. Respond ONLY with the new prompt, without any conversational text or preambles.
                IMPORTANT: Respond in the same language as the user's simple idea.`,
            },
        });
        return response.text.trim();
    } catch (error) {
        console.error("Error enhancing prompt:", error);
        throw new Error("Failed to enhance prompt.");
    }
};

export const continueEnhancePrompt = async (
    previousStory: string,
    userDirection: string,
): Promise<string> => {
    try {
        const prompt = `You are a professional prompt engineer for AI image generation models, continuing a visual story.

Your task is to take the user's idea for the next scene and expand it into a detailed, vivid, and descriptive prompt. This prompt will be used with the *previous image* to generate the *next image*, so visual consistency is key.

Context:
- The story so far (for narrative context): "${previousStory}"
- The user's idea for what happens next: "${userDirection}"

Your instructions:
1.  **Enhance the User's Idea:** Like a creative director, take the user's simple direction and make it spectacular. Focus on details like lighting, composition, new character actions, and mood for the *new event*.
2.  **Focus on Change, Not Repetition:** Your prompt must describe what is *new* or *changing* in the scene. DO NOT re-describe characters or settings from the previous image. The AI will use the previous image as a visual reference for all existing elements.
3.  **Be Creative:** If the user's direction is empty or very simple, invent a logical and exciting next event for the story based on the narrative context.
4.  **Output:** Respond ONLY with the new, enhanced prompt. Do not add any conversational text or preambles.

Example:
- Previous Scene: A brave knight stands in a sunny field.
- User Direction: "a dragon appears"
- Your Enhanced Prompt: "A colossal shadow falls over the field as a magnificent dragon with obsidian scales descends from the sky, its eyes glowing embers, smoke curling from its nostrils."

Now, based on the provided context, create the enhanced prompt for the next scene.
IMPORTANT: Respond in the same language as the user's direction.`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        return response.text.trim();
    } catch (error) {
        console.error("Error enhancing continuation prompt:", error);
        throw new Error("Failed to enhance continuation prompt.");
    }
};

export const generateImage = async (prompt: string, aspectRatio: string): Promise<string> => {
    try {
        const response = await ai.models.generateImages({
            model: 'imagen-4.0-generate-001',
            prompt,
            config: {
                numberOfImages: 1,
                outputMimeType: 'image/png',
                aspectRatio,
            },
        });

        if (response.generatedImages && response.generatedImages.length > 0) {
            return response.generatedImages[0].image.imageBytes;
        }
        throw new Error("No image was generated.");

    } catch (error) {
        console.error("Error generating image:", error);
        throw new Error("Failed to generate image.");
    }
};

export const generateConsistentImage = async (prompt: string, referenceImageBase64: string): Promise<string> => {
    try {
        const imagePart = { inlineData: { data: referenceImageBase64, mimeType: 'image/png' } };
        const textPart = { text: prompt };

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: [imagePart, textPart] },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        const newImagePart = response.candidates?.[0]?.content?.parts.find(part => part.inlineData);
        if (newImagePart && newImagePart.inlineData) {
            return newImagePart.inlineData.data;
        }
        throw new Error("No consistent image was returned.");
    } catch (error) {
        console.error("Error generating consistent image:", error);
        throw new Error("Failed to generate consistent image.");
    }
};

export const createStoryFromImage = async (imageBase64: string, mimeType: string, originalPrompt: string): Promise<string> => {
    try {
        const imagePart = { inlineData: { data: imageBase64, mimeType } };
        const textPart = { text: `You are a creative storyteller. Look at this image. It was inspired by the user's idea: "${originalPrompt}". Write a short, captivating story about the image, suitable for all ages, and under 150 words. Respond ONLY with the story. IMPORTANT: The story must be in the same language as the user's original idea.` };
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [imagePart, textPart] },
        });

        return response.text;
    } catch (error) {
        console.error("Error creating story from image:", error);
        throw new Error("Failed to create story from image.");
    }
};

export const continueStoryFromImage = async (imageBase64: string, mimeType: string, previousStory: string, originalPrompt: string): Promise<string> => {
    try {
        const imagePart = { inlineData: { data: imageBase64, mimeType } };
        const textPart = { text: `You are a creative storyteller continuing a story.
        The story so far is: "${previousStory}".
        Based on this new image, write the next short, captivating part of the story. Ensure it connects logically with what happened before.
        Keep it suitable for all ages and under 150 words.
        Respond ONLY with the new story part.
        IMPORTANT: The story must be in the same language as the user's original idea, which was: "${originalPrompt}".` };
        
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [imagePart, textPart] },
        });

        return response.text;
    } catch (error) {
        console.error("Error continuing story from image:", error);
        throw new Error("Failed to continue story from image.");
    }
};


export const narrateStory = async (story: string): Promise<string> => {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-preview-tts',
            contents: [{ parts: [{ text: story }] }],
            config: {
                responseModalities: [Modality.AUDIO],
                speechConfig: {
                    voiceConfig: {
                        prebuiltVoiceConfig: { voiceName: 'Kore' },
                    },
                },
            },
        });
        
        const audioData = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (audioData) {
            return audioData;
        }
        throw new Error("No audio data was generated.");
    // Fix: Added braces to the catch block to fix a syntax error.
    } catch (error) {
        console.error("Error narrating story:", error);
        throw new Error("Failed to narrate story.");
    }
};

export const editImage = async (imageBase64: string, mimeType: string, prompt: string): Promise<string> => {
    try {
        const imagePart = { inlineData: { data: imageBase64, mimeType } };
        const textPart = { text: prompt };

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: [imagePart, textPart] },
            config: {
                responseModalities: [Modality.IMAGE],
            },
        });

        const editedImagePart = response.candidates?.[0]?.content?.parts.find(part => part.inlineData);
        if (editedImagePart && editedImagePart.inlineData) {
            return editedImagePart.inlineData.data;
        }
        throw new Error("No edited image was returned.");
    } catch (error) {
        console.error("Error editing image:", error);
        throw new Error("Failed to edit image.");
    }
};

export const analyzeImage = async (imageBase64: string, mimeType: string, prompt: string): Promise<string> => {
    try {
        const imagePart = { inlineData: { data: imageBase64, mimeType } };
        const textPart = { text: prompt };

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: { parts: [imagePart, textPart] },
        });

        return response.text;
    } catch (error) {
        console.error("Error analyzing image:", error);
        throw new Error("Failed to analyze image.");
    }
};