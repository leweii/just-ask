import { MessageProcessor } from './message-processor';
import { GeminiClient } from '../gemini/client';
import { ContextManager } from './context-manager';

// Mock dependencies
jest.mock('../gemini/client');
jest.mock('./context-manager');

describe('MessageProcessor', () => {
  let processor: MessageProcessor;
  let mockGeminiClient: jest.Mocked<GeminiClient>;
  let mockContextManager: jest.Mocked<ContextManager>;

  beforeEach(() => {
    jest.clearAllMocks();

    mockGeminiClient = {
      generateResponse: jest.fn(),
    } as unknown as jest.Mocked<GeminiClient>;

    mockContextManager = {
      getContext: jest.fn().mockReturnValue([]),
      addMessage: jest.fn(),
    } as unknown as jest.Mocked<ContextManager>;

    processor = new MessageProcessor(mockGeminiClient, mockContextManager);
  });

  describe('extractMessageText', () => {
    it('should remove bot mention from message', () => {
      const result = processor.extractMessageText(
        '<@U12345> Hello bot!',
        'U12345'
      );
      expect(result).toBe('Hello bot!');
    });

    it('should handle multiple mentions', () => {
      const result = processor.extractMessageText(
        '<@U12345> <@U12345> Double mention',
        'U12345'
      );
      expect(result).toBe('Double mention');
    });

    it('should preserve other user mentions', () => {
      const result = processor.extractMessageText(
        '<@U12345> Hey <@U99999>!',
        'U12345'
      );
      expect(result).toBe('Hey <@U99999>!');
    });

    it('should handle message with no mention', () => {
      const result = processor.extractMessageText('Plain message', 'U12345');
      expect(result).toBe('Plain message');
    });

    it('should trim whitespace', () => {
      const result = processor.extractMessageText(
        '<@U12345>   Lots of space   ',
        'U12345'
      );
      expect(result).toBe('Lots of space');
    });
  });

  describe('processMessage', () => {
    it('should get context and generate response', async () => {
      const history = [{ role: 'user' as const, content: 'Previous' }];
      mockContextManager.getContext.mockReturnValue(history);
      mockGeminiClient.generateResponse.mockResolvedValue('Bot response');

      const result = await processor.processMessage(
        'Hello',
        'channel1',
        'thread1'
      );

      expect(mockContextManager.getContext).toHaveBeenCalledWith(
        'channel1',
        'thread1'
      );
      expect(mockGeminiClient.generateResponse).toHaveBeenCalledWith(
        'Hello',
        history
      );
      expect(result).toBe('Bot response');
    });

    it('should add user and model messages to context', async () => {
      mockGeminiClient.generateResponse.mockResolvedValue('Response');

      await processor.processMessage('User input', 'ch', 'th');

      expect(mockContextManager.addMessage).toHaveBeenCalledTimes(2);
      expect(mockContextManager.addMessage).toHaveBeenNthCalledWith(
        1,
        'ch',
        'th',
        'user',
        'User input'
      );
      expect(mockContextManager.addMessage).toHaveBeenNthCalledWith(
        2,
        'ch',
        'th',
        'model',
        'Response'
      );
    });

    it('should format code blocks for Slack', async () => {
      mockGeminiClient.generateResponse.mockResolvedValue(
        '```javascript\nconst x = 1;\n```'
      );

      const result = await processor.processMessage('Show code', 'ch', 'th');

      expect(result).toBe('```\nconst x = 1;\n```');
    });

    it('should truncate long responses', async () => {
      const longResponse = 'A'.repeat(50000);
      mockGeminiClient.generateResponse.mockResolvedValue(longResponse);

      const result = await processor.processMessage('Long', 'ch', 'th');

      expect(result.length).toBeLessThan(50000);
      expect(result).toContain('... (response truncated)');
    });

    it('should propagate errors from Gemini client', async () => {
      mockGeminiClient.generateResponse.mockRejectedValue(
        new Error('API Error')
      );

      await expect(
        processor.processMessage('Test', 'ch', 'th')
      ).rejects.toThrow('API Error');
    });
  });
});
