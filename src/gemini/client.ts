import { VertexAI, GenerativeModel, Content } from '@google-cloud/vertexai';
import { Config, ConversationMessage } from '../types';

export class GeminiClient {
  private model: GenerativeModel;
  private maxRetries = 3;
  private retryDelayMs = 1000;

  constructor(config: Config) {
    const vertexAI = new VertexAI({
      project: config.gcp.projectId,
      location: config.gcp.location,
    });

    this.model = vertexAI.getGenerativeModel({
      model: config.gemini.model,
    });
  }

  async generateResponse(
    message: string,
    conversationHistory: ConversationMessage[] = []
  ): Promise<string> {
    const contents: Content[] = conversationHistory.map((msg) => ({
      role: msg.role,
      parts: [{ text: msg.content }],
    }));

    contents.push({
      role: 'user',
      parts: [{ text: message }],
    });

    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        const result = await this.model.generateContent({ contents });
        const response = result.response;

        const candidate = response.candidates?.[0];
        const text = candidate?.content?.parts?.[0]?.text;

        if (!text) {
          throw new Error('Empty response from Vertex AI');
        }

        return text;
      } catch (error) {
        lastError = error as Error;
        console.error(`Vertex AI attempt ${attempt} failed:`, error);

        if (attempt < this.maxRetries) {
          const delay = this.retryDelayMs * Math.pow(2, attempt - 1);
          console.log(`Retrying in ${delay}ms...`);
          await this.sleep(delay);
        }
      }
    }

    throw new Error(
      `Failed to generate response after ${this.maxRetries} attempts: ${lastError?.message}`
    );
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
