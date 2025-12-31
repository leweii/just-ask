import { ConversationContext, ConversationMessage } from '../types';

export class ContextManager {
  private contexts: Map<string, ConversationContext> = new Map();
  private maxMessages: number;

  constructor(maxMessages: number) {
    this.maxMessages = maxMessages;
  }

  private getKey(channelId: string, threadTs: string): string {
    return `${channelId}:${threadTs}`;
  }

  getContext(channelId: string, threadTs: string): ConversationMessage[] {
    const key = this.getKey(channelId, threadTs);
    const context = this.contexts.get(key);
    return context?.messages || [];
  }

  addMessage(
    channelId: string,
    threadTs: string,
    role: 'user' | 'model',
    content: string
  ): void {
    const key = this.getKey(channelId, threadTs);
    let context = this.contexts.get(key);

    if (!context) {
      context = {
        threadTs,
        channelId,
        messages: [],
      };
      this.contexts.set(key, context);
    }

    context.messages.push({ role, content });

    // Trim to max messages (keep pairs for context coherence)
    if (context.messages.length > this.maxMessages * 2) {
      context.messages = context.messages.slice(-this.maxMessages * 2);
    }
  }

  clearContext(channelId: string, threadTs: string): void {
    const key = this.getKey(channelId, threadTs);
    this.contexts.delete(key);
  }
}
