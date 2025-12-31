import { GeminiClient } from '../gemini/client';
import { ContextManager } from './context-manager';

const SLACK_MAX_LENGTH = 40000;

export class MessageProcessor {
  private geminiClient: GeminiClient;
  private contextManager: ContextManager;

  constructor(geminiClient: GeminiClient, contextManager: ContextManager) {
    this.geminiClient = geminiClient;
    this.contextManager = contextManager;
  }

  extractMessageText(text: string, botUserId: string): string {
    // Remove bot mention from the message
    const mentionPattern = new RegExp(`<@${botUserId}>\\s*`, 'g');
    return text.replace(mentionPattern, '').trim();
  }

  async processMessage(
    text: string,
    channelId: string,
    threadTs: string
  ): Promise<string> {
    // Get conversation history
    const history = this.contextManager.getContext(channelId, threadTs);

    // Add user message to context
    this.contextManager.addMessage(channelId, threadTs, 'user', text);

    try {
      // Generate response from Gemini
      const response = await this.geminiClient.generateResponse(text, history);

      // Add bot response to context
      this.contextManager.addMessage(channelId, threadTs, 'model', response);

      // Format response for Slack
      return this.formatForSlack(response);
    } catch (error) {
      // Remove the user message from context on error
      const context = this.contextManager.getContext(channelId, threadTs);
      if (context.length > 0) {
        context.pop();
      }
      throw error;
    }
  }

  private formatForSlack(text: string): string {
    let formatted = text;

    // Convert markdown code blocks to Slack format
    formatted = formatted.replace(/```(\w+)?\n/g, '```\n');

    // Truncate if too long
    if (formatted.length > SLACK_MAX_LENGTH) {
      formatted = formatted.substring(0, SLACK_MAX_LENGTH - 50);
      formatted += '\n\n... (response truncated)';
    }

    return formatted;
  }
}
