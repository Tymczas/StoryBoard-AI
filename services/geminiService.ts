
import { GoogleGenAI, Type, GenerateContentResponse } from "@google/genai";
import { MODELS, IMAGE_SIZES } from "../constants";
import { Frame, ScriptAnalysis, ImageSize } from "../types";

export class GeminiService {
  private static getClient() {
    return new GoogleGenAI({ apiKey: process.env.API_KEY });
  }

  static async analyzeScript(scriptText: string): Promise<ScriptAnalysis> {
    const ai = this.getClient();
    const response = await ai.models.generateContent({
      model: MODELS.ANALYSIS,
      contents: `Analyze the following script and break it down into exactly 6 key visual scenes for a storyboard. 
      For each scene, provide:
      1. A short title.
      2. A brief scene description.
      3. A detailed visual prompt for an image generator (describe lighting, camera angle, character appearance, and style - aim for high cinematic quality).
      
      Script:
      ${scriptText}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  description: { type: Type.STRING },
                  visualPrompt: { type: Type.STRING },
                },
                required: ["title", "description", "visualPrompt"],
              },
            },
          },
        },
      },
    });

    try {
      return JSON.parse(response.text) as ScriptAnalysis;
    } catch (e) {
      console.error("Failed to parse script analysis", e);
      throw new Error("Invalid script analysis response");
    }
  }

  static async generateStoryboardImage(prompt: string, size: ImageSize): Promise<string> {
    const ai = this.getClient();
    const response = await ai.models.generateContent({
      model: MODELS.STORYBOARD,
      contents: {
        parts: [{ text: `Cinematic storyboard frame: ${prompt}. Cinematic lighting, professional concept art style, high detail.` }],
      },
      config: {
        imageConfig: {
          aspectRatio: "16:9",
          imageSize: size,
        },
      },
    });

    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:image/png;base64,${part.inlineData.data}`;
      }
    }
    throw new Error("No image data returned from model");
  }

  static async chat(messages: { role: 'user' | 'model'; text: string }[]): Promise<string> {
    const ai = this.getClient();
    const chat = ai.chats.create({
      model: MODELS.CHAT,
      config: {
        systemInstruction: "You are an expert storyboard artist and cinematic director assistant. Help the user refine their script, visual ideas, or cinematography questions.",
      },
    });

    // We only send the latest message to chat.sendMessage as per API rules
    const lastMessage = messages[messages.length - 1];
    const response = await chat.sendMessage({ message: lastMessage.text });
    return response.text || "I'm sorry, I couldn't generate a response.";
  }
}
