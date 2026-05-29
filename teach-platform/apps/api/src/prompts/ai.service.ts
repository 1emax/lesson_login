import { Injectable, Logger } from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';

@Injectable()
export class AiService {
  private ai: GoogleGenAI | null = null;
  private readonly logger = new Logger(AiService.name);

  constructor() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (apiKey) {
      this.ai = new GoogleGenAI({ apiKey });
      this.logger.log('Gemini API initialized successfully.');
    } else {
      this.logger.warn('GEMINI_API_KEY is not set. AI features will use fallback mock data.');
    }
  }

  async generateJson<T>(prompt: string, fallback: T): Promise<T> {
    if (!this.ai) return fallback;

    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
        }
      });
      
      const text = response.text || '{}';
      return JSON.parse(text) as T;
    } catch (error) {
      this.logger.error('Failed to generate AI content', error);
      return fallback;
    }
  }

  async generateText(prompt: string, fallback: string): Promise<string> {
    if (!this.ai) return fallback;

    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
      });
      return response.text || fallback;
    } catch (error) {
      this.logger.error('Failed to generate AI text', error);
      return fallback;
    }
  }
}
