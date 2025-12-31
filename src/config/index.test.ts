import { loadConfig, validateConfig } from './index';
import { Config } from '../types';

describe('Config', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    jest.resetModules();
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  describe('loadConfig', () => {
    it('should load config from environment variables', () => {
      process.env.SLACK_BOT_TOKEN = 'xoxb-test-token';
      process.env.SLACK_SIGNING_SECRET = 'test-signing-secret';
      process.env.SLACK_APP_TOKEN = 'xapp-test-app-token';
      process.env.GCP_PROJECT_ID = 'test-project';
      process.env.GCP_LOCATION = 'europe-west1';
      process.env.GEMINI_MODEL = 'gemini-pro';
      process.env.MAX_CONTEXT_MESSAGES = '20';

      const config = loadConfig();

      expect(config.slack.botToken).toBe('xoxb-test-token');
      expect(config.slack.signingSecret).toBe('test-signing-secret');
      expect(config.slack.appToken).toBe('xapp-test-app-token');
      expect(config.gcp.projectId).toBe('test-project');
      expect(config.gcp.location).toBe('europe-west1');
      expect(config.gemini.model).toBe('gemini-pro');
      expect(config.maxContextMessages).toBe(20);
    });

    it('should use default values for optional config', () => {
      process.env.SLACK_BOT_TOKEN = 'xoxb-test';
      process.env.SLACK_SIGNING_SECRET = 'secret';
      process.env.SLACK_APP_TOKEN = 'xapp-test';
      process.env.GCP_PROJECT_ID = 'my-project';
      delete process.env.GCP_LOCATION;
      delete process.env.GEMINI_MODEL;
      delete process.env.MAX_CONTEXT_MESSAGES;

      const config = loadConfig();

      expect(config.gcp.location).toBe('us-central1');
      expect(config.gemini.model).toBe('gemini-2.0-flash-001');
      expect(config.maxContextMessages).toBe(10);
    });

    it('should throw error for missing required variables', () => {
      delete process.env.SLACK_BOT_TOKEN;

      expect(() => loadConfig()).toThrow(
        'Missing required environment variable: SLACK_BOT_TOKEN'
      );
    });

    it('should throw error for missing GCP project ID', () => {
      process.env.SLACK_BOT_TOKEN = 'xoxb-test';
      process.env.SLACK_SIGNING_SECRET = 'secret';
      process.env.SLACK_APP_TOKEN = 'xapp-test';
      delete process.env.GCP_PROJECT_ID;

      expect(() => loadConfig()).toThrow(
        'Missing required environment variable: GCP_PROJECT_ID'
      );
    });
  });

  describe('validateConfig', () => {
    it('should pass validation for valid config', () => {
      const validConfig: Config = {
        slack: {
          botToken: 'xoxb-valid-token',
          signingSecret: 'valid-secret',
          appToken: 'xapp-valid-token',
        },
        gcp: {
          projectId: 'my-project',
          location: 'us-central1',
        },
        gemini: {
          model: 'gemini-2.0-flash-001',
        },
        maxContextMessages: 10,
      };

      expect(() => validateConfig(validConfig)).not.toThrow();
    });

    it('should throw for invalid bot token prefix', () => {
      const invalidConfig: Config = {
        slack: {
          botToken: 'invalid-token',
          signingSecret: 'secret',
          appToken: 'xapp-token',
        },
        gcp: {
          projectId: 'my-project',
          location: 'us-central1',
        },
        gemini: {
          model: 'model',
        },
        maxContextMessages: 10,
      };

      expect(() => validateConfig(invalidConfig)).toThrow(
        'SLACK_BOT_TOKEN must start with "xoxb-"'
      );
    });

    it('should throw for invalid app token prefix', () => {
      const invalidConfig: Config = {
        slack: {
          botToken: 'xoxb-token',
          signingSecret: 'secret',
          appToken: 'invalid-app-token',
        },
        gcp: {
          projectId: 'my-project',
          location: 'us-central1',
        },
        gemini: {
          model: 'model',
        },
        maxContextMessages: 10,
      };

      expect(() => validateConfig(invalidConfig)).toThrow(
        'SLACK_APP_TOKEN must start with "xapp-"'
      );
    });

    it('should throw for missing GCP project ID', () => {
      const invalidConfig: Config = {
        slack: {
          botToken: 'xoxb-token',
          signingSecret: 'secret',
          appToken: 'xapp-token',
        },
        gcp: {
          projectId: '',
          location: 'us-central1',
        },
        gemini: {
          model: 'model',
        },
        maxContextMessages: 10,
      };

      expect(() => validateConfig(invalidConfig)).toThrow(
        'GCP_PROJECT_ID is required'
      );
    });
  });
});
