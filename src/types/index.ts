export interface Config {
  slack: {
    botToken: string;
    signingSecret: string;
    appToken: string;
  };
  gcp: {
    projectId: string;
    location: string;
  };
  gemini: {
    model: string;
  };
  maxContextMessages: number;
}

export interface ConversationMessage {
  role: 'user' | 'model';
  content: string;
}

export interface ConversationContext {
  threadTs: string;
  channelId: string;
  messages: ConversationMessage[];
}
