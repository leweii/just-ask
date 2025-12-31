import { App } from '@slack/bolt';
import { loadConfig, validateConfig } from './config';
import { GeminiClient } from './gemini/client';
import { ContextManager } from './services/context-manager';
import { MessageProcessor } from './services/message-processor';
import { registerHandlers } from './slack/handlers';

async function main(): Promise<void> {
  console.log('Starting Slack-Gemini Bot...');

  // Load and validate configuration
  const config = loadConfig();
  validateConfig(config);
  console.log('Configuration loaded successfully');

  // Initialize Gemini client (via Vertex AI)
  const geminiClient = new GeminiClient(config);
  console.log(`Vertex AI initialized: project=${config.gcp.projectId}, location=${config.gcp.location}, model=${config.gemini.model}`);

  // Initialize context manager
  const contextManager = new ContextManager(config.maxContextMessages);

  // Initialize message processor
  const messageProcessor = new MessageProcessor(geminiClient, contextManager);

  // Initialize Slack app with Socket Mode
  const app = new App({
    token: config.slack.botToken,
    signingSecret: config.slack.signingSecret,
    socketMode: true,
    appToken: config.slack.appToken,
  });

  // Register event handlers
  registerHandlers(app, messageProcessor);

  // Start the app
  const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  await app.start(port);

  console.log(`Slack-Gemini Bot is running on port ${port}`);
  console.log('Listening for mentions and direct messages...');
}

main().catch((error) => {
  console.error('Failed to start bot:', error);
  process.exit(1);
});
