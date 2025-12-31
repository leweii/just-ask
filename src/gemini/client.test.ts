import { GeminiClient } from './client';
import { Config } from '../types';

// Mock the Vertex AI module
jest.mock('@google-cloud/vertexai', () => ({
  VertexAI: jest.fn().mockImplementation(() => ({
    getGenerativeModel: jest.fn().mockReturnValue({
      generateContent: jest.fn(),
    }),
  })),
}));

describe('GeminiClient', () => {
  let client: GeminiClient;
  let mockGenerateContent: jest.Mock;

  const mockConfig: Config = {
    slack: {
      botToken: 'xoxb-test',
      signingSecret: 'test-secret',
      appToken: 'xapp-test',
    },
    gcp: {
      projectId: 'test-project',
      location: 'us-central1',
    },
    gemini: {
      model: 'gemini-2.0-flash-001',
    },
    maxContextMessages: 10,
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // Get reference to mock
    const { VertexAI } = require('@google-cloud/vertexai');
    mockGenerateContent = jest.fn();
    VertexAI.mockImplementation(() => ({
      getGenerativeModel: () => ({
        generateContent: mockGenerateContent,
      }),
    }));

    client = new GeminiClient(mockConfig);
  });

  describe('generateResponse', () => {
    it('should return response text on successful API call', async () => {
      mockGenerateContent.mockResolvedValue({
        response: {
          candidates: [{
            content: {
              parts: [{ text: 'Hello! How can I help you?' }],
            },
          }],
        },
      });

      const result = await client.generateResponse('Hi there');

      expect(result).toBe('Hello! How can I help you?');
      expect(mockGenerateContent).toHaveBeenCalledTimes(1);
    });

    it('should include conversation history in request', async () => {
      mockGenerateContent.mockResolvedValue({
        response: {
          candidates: [{
            content: {
              parts: [{ text: 'I remember our conversation!' }],
            },
          }],
        },
      });

      const history = [
        { role: 'user' as const, content: 'Previous message' },
        { role: 'model' as const, content: 'Previous response' },
      ];

      await client.generateResponse('New message', history);

      expect(mockGenerateContent).toHaveBeenCalledWith({
        contents: [
          { role: 'user', parts: [{ text: 'Previous message' }] },
          { role: 'model', parts: [{ text: 'Previous response' }] },
          { role: 'user', parts: [{ text: 'New message' }] },
        ],
      });
    });

    it('should retry on transient failure', async () => {
      mockGenerateContent
        .mockRejectedValueOnce(new Error('Temporary error'))
        .mockResolvedValueOnce({
          response: {
            candidates: [{
              content: {
                parts: [{ text: 'Success after retry' }],
              },
            }],
          },
        });

      const result = await client.generateResponse('Test message');

      expect(result).toBe('Success after retry');
      expect(mockGenerateContent).toHaveBeenCalledTimes(2);
    });

    it('should throw after max retries exceeded', async () => {
      mockGenerateContent.mockRejectedValue(new Error('Persistent error'));

      await expect(client.generateResponse('Test')).rejects.toThrow(
        'Failed to generate response after 3 attempts'
      );

      expect(mockGenerateContent).toHaveBeenCalledTimes(3);
    });

    it('should throw on empty response', async () => {
      mockGenerateContent.mockResolvedValue({
        response: {
          candidates: [],
        },
      });

      await expect(client.generateResponse('Test')).rejects.toThrow(
        'Failed to generate response after 3 attempts'
      );
    });
  });
});
