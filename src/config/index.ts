import dotenv from 'dotenv';
import { Config } from '../types';

dotenv.config();

function getEnvVar(name: string, required = true): string {
  const value = process.env[name];
  if (required && !value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value || '';
}

export function loadConfig(): Config {
  return {
    slack: {
      botToken: getEnvVar('SLACK_BOT_TOKEN'),
      signingSecret: getEnvVar('SLACK_SIGNING_SECRET'),
      appToken: getEnvVar('SLACK_APP_TOKEN'),
    },
    gcp: {
      projectId: getEnvVar('GCP_PROJECT_ID'),
      location: getEnvVar('GCP_LOCATION', false) || 'us-central1',
    },
    gemini: {
      model: getEnvVar('GEMINI_MODEL', false) || 'gemini-2.0-flash-001',
    },
    maxContextMessages: parseInt(getEnvVar('MAX_CONTEXT_MESSAGES', false) || '10', 10),
  };
}

export function validateConfig(config: Config): void {
  const errors: string[] = [];

  if (!config.slack.botToken.startsWith('xoxb-')) {
    errors.push('SLACK_BOT_TOKEN must start with "xoxb-"');
  }

  if (!config.slack.appToken.startsWith('xapp-')) {
    errors.push('SLACK_APP_TOKEN must start with "xapp-"');
  }

  if (!config.gcp.projectId) {
    errors.push('GCP_PROJECT_ID is required');
  }

  if (!config.gcp.location) {
    errors.push('GCP_LOCATION is required');
  }

  if (errors.length > 0) {
    throw new Error(`Configuration validation failed:\n${errors.join('\n')}`);
  }
}
