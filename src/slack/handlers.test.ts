import { App } from '@slack/bolt';
import { registerHandlers } from './handlers';
import { MessageProcessor } from '../services/message-processor';

// Mock the MessageProcessor
jest.mock('../services/message-processor');

describe('registerHandlers', () => {
  let mockApp: jest.Mocked<App>;
  let mockMessageProcessor: jest.Mocked<MessageProcessor>;
  let appMentionHandler: Function;
  let messageHandler: Function;

  // Mock client methods
  const mockSay = jest.fn();
  const mockAuthTest = jest.fn();
  const mockPostMessage = jest.fn();
  const mockDelete = jest.fn();

  const mockClient = {
    auth: { test: mockAuthTest },
    chat: {
      postMessage: mockPostMessage,
      delete: mockDelete,
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();

    // Create mock App that captures event handlers
    mockApp = {
      event: jest.fn((eventName: string, handler: Function) => {
        if (eventName === 'app_mention') {
          appMentionHandler = handler;
        } else if (eventName === 'message') {
          messageHandler = handler;
        }
      }),
    } as unknown as jest.Mocked<App>;

    // Create mock MessageProcessor
    mockMessageProcessor = {
      extractMessageText: jest.fn(),
      processMessage: jest.fn(),
    } as unknown as jest.Mocked<MessageProcessor>;

    // Default mock implementations
    mockAuthTest.mockResolvedValue({ user_id: 'U_BOT_123' });
    mockPostMessage.mockResolvedValue({ ts: 'typing_ts_123' });
    mockDelete.mockResolvedValue({});
    mockSay.mockResolvedValue({});
  });

  describe('handler registration', () => {
    it('should register app_mention and message event handlers', () => {
      registerHandlers(mockApp, mockMessageProcessor);

      expect(mockApp.event).toHaveBeenCalledTimes(2);
      expect(mockApp.event).toHaveBeenCalledWith('app_mention', expect.any(Function));
      expect(mockApp.event).toHaveBeenCalledWith('message', expect.any(Function));
    });
  });

  describe('app_mention handler', () => {
    beforeEach(() => {
      registerHandlers(mockApp, mockMessageProcessor);
    });

    it('should process message and respond in thread', async () => {
      mockMessageProcessor.extractMessageText.mockReturnValue('Hello bot');
      mockMessageProcessor.processMessage.mockResolvedValue('Hello user!');

      const event = {
        text: '<@U_BOT_123> Hello bot',
        channel: 'C_CHANNEL_123',
        ts: 'msg_ts_123',
      };

      await appMentionHandler({ event, client: mockClient, say: mockSay });

      expect(mockAuthTest).toHaveBeenCalled();
      expect(mockMessageProcessor.extractMessageText).toHaveBeenCalledWith(
        '<@U_BOT_123> Hello bot',
        'U_BOT_123'
      );
      expect(mockMessageProcessor.processMessage).toHaveBeenCalledWith(
        'Hello bot',
        'C_CHANNEL_123',
        'msg_ts_123'
      );
      expect(mockSay).toHaveBeenCalledWith({
        text: 'Hello user!',
        thread_ts: 'msg_ts_123',
      });
    });

    it('should use thread_ts when message is in a thread', async () => {
      mockMessageProcessor.extractMessageText.mockReturnValue('Thread reply');
      mockMessageProcessor.processMessage.mockResolvedValue('Response');

      const event = {
        text: '<@U_BOT_123> Thread reply',
        channel: 'C_CHANNEL_123',
        ts: 'reply_ts_456',
        thread_ts: 'thread_ts_789',
      };

      await appMentionHandler({ event, client: mockClient, say: mockSay });

      expect(mockMessageProcessor.processMessage).toHaveBeenCalledWith(
        'Thread reply',
        'C_CHANNEL_123',
        'thread_ts_789'
      );
      expect(mockSay).toHaveBeenCalledWith({
        text: 'Response',
        thread_ts: 'thread_ts_789',
      });
    });

    it('should respond with greeting when message text is empty', async () => {
      mockMessageProcessor.extractMessageText.mockReturnValue('');

      const event = {
        text: '<@U_BOT_123>',
        channel: 'C_CHANNEL_123',
        ts: 'msg_ts_123',
      };

      await appMentionHandler({ event, client: mockClient, say: mockSay });

      expect(mockMessageProcessor.processMessage).not.toHaveBeenCalled();
      expect(mockSay).toHaveBeenCalledWith({
        text: 'Hi! How can I help you today?',
        thread_ts: 'msg_ts_123',
      });
    });

    it('should show and delete typing indicator during processing', async () => {
      mockMessageProcessor.extractMessageText.mockReturnValue('Question');
      mockMessageProcessor.processMessage.mockResolvedValue('Answer');

      const event = {
        text: '<@U_BOT_123> Question',
        channel: 'C_CHANNEL_123',
        ts: 'msg_ts_123',
      };

      await appMentionHandler({ event, client: mockClient, say: mockSay });

      expect(mockPostMessage).toHaveBeenCalledWith({
        channel: 'C_CHANNEL_123',
        thread_ts: 'msg_ts_123',
        text: '_Thinking..._',
      });
      expect(mockDelete).toHaveBeenCalledWith({
        channel: 'C_CHANNEL_123',
        ts: 'typing_ts_123',
      });
    });

    it('should delete typing indicator when processing fails', async () => {
      mockMessageProcessor.extractMessageText.mockReturnValue('Question');
      mockMessageProcessor.processMessage.mockRejectedValue(new Error('API Error'));

      const event = {
        text: '<@U_BOT_123> Question',
        channel: 'C_CHANNEL_123',
        ts: 'msg_ts_123',
      };

      await appMentionHandler({ event, client: mockClient, say: mockSay });

      expect(mockDelete).toHaveBeenCalledWith({
        channel: 'C_CHANNEL_123',
        ts: 'typing_ts_123',
      });
    });

    it('should send error message when processing fails', async () => {
      mockMessageProcessor.extractMessageText.mockReturnValue('Question');
      mockMessageProcessor.processMessage.mockRejectedValue(new Error('API Error'));

      const event = {
        text: '<@U_BOT_123> Question',
        channel: 'C_CHANNEL_123',
        ts: 'msg_ts_123',
      };

      await appMentionHandler({ event, client: mockClient, say: mockSay });

      expect(mockSay).toHaveBeenCalledWith({
        text: 'Sorry, I encountered an error processing your request. Please try again.',
        thread_ts: 'msg_ts_123',
      });
    });

    it('should handle typing indicator without ts gracefully', async () => {
      mockPostMessage.mockResolvedValue({}); // No ts in response
      mockMessageProcessor.extractMessageText.mockReturnValue('Question');
      mockMessageProcessor.processMessage.mockResolvedValue('Answer');

      const event = {
        text: '<@U_BOT_123> Question',
        channel: 'C_CHANNEL_123',
        ts: 'msg_ts_123',
      };

      await appMentionHandler({ event, client: mockClient, say: mockSay });

      expect(mockDelete).not.toHaveBeenCalled();
      expect(mockSay).toHaveBeenCalledWith({
        text: 'Answer',
        thread_ts: 'msg_ts_123',
      });
    });

    it('should continue if typing indicator deletion fails', async () => {
      mockDelete.mockRejectedValue(new Error('Delete failed'));
      mockMessageProcessor.extractMessageText.mockReturnValue('Question');
      mockMessageProcessor.processMessage.mockResolvedValue('Answer');

      const event = {
        text: '<@U_BOT_123> Question',
        channel: 'C_CHANNEL_123',
        ts: 'msg_ts_123',
      };

      await appMentionHandler({ event, client: mockClient, say: mockSay });

      expect(mockSay).toHaveBeenCalledWith({
        text: 'Answer',
        thread_ts: 'msg_ts_123',
      });
    });
  });

  describe('message handler (DMs)', () => {
    beforeEach(() => {
      registerHandlers(mockApp, mockMessageProcessor);
    });

    it('should process direct messages', async () => {
      mockMessageProcessor.processMessage.mockResolvedValue('DM response');

      const event = {
        type: 'message',
        channel: 'D_DM_123',
        channel_type: 'im',
        user: 'U_USER_123',
        text: 'Hello in DM',
        ts: 'dm_ts_123',
      };

      await messageHandler({ event, client: mockClient, say: mockSay });

      expect(mockMessageProcessor.processMessage).toHaveBeenCalledWith(
        'Hello in DM',
        'D_DM_123',
        'dm_ts_123'
      );
      expect(mockSay).toHaveBeenCalledWith({
        text: 'DM response',
        thread_ts: 'dm_ts_123',
      });
    });

    it('should ignore non-DM messages', async () => {
      const event = {
        type: 'message',
        channel: 'C_CHANNEL_123',
        channel_type: 'channel',
        text: 'Channel message',
        ts: 'msg_ts_123',
      };

      await messageHandler({ event, client: mockClient, say: mockSay });

      expect(mockMessageProcessor.processMessage).not.toHaveBeenCalled();
      expect(mockSay).not.toHaveBeenCalled();
    });

    it('should ignore messages with subtype', async () => {
      const event = {
        type: 'message',
        channel: 'D_DM_123',
        channel_type: 'im',
        text: 'Changed message',
        ts: 'msg_ts_123',
        subtype: 'message_changed',
      };

      await messageHandler({ event, client: mockClient, say: mockSay });

      expect(mockMessageProcessor.processMessage).not.toHaveBeenCalled();
      expect(mockSay).not.toHaveBeenCalled();
    });

    it('should ignore bot messages', async () => {
      const event = {
        type: 'message',
        channel: 'D_DM_123',
        channel_type: 'im',
        text: 'Bot message',
        ts: 'msg_ts_123',
        bot_id: 'B_BOT_123',
      };

      await messageHandler({ event, client: mockClient, say: mockSay });

      expect(mockMessageProcessor.processMessage).not.toHaveBeenCalled();
      expect(mockSay).not.toHaveBeenCalled();
    });

    it('should ignore empty messages', async () => {
      const event = {
        type: 'message',
        channel: 'D_DM_123',
        channel_type: 'im',
        text: '   ',
        ts: 'msg_ts_123',
      };

      await messageHandler({ event, client: mockClient, say: mockSay });

      expect(mockMessageProcessor.processMessage).not.toHaveBeenCalled();
      expect(mockSay).not.toHaveBeenCalled();
    });

    it('should handle messages with no text property', async () => {
      const event = {
        type: 'message',
        channel: 'D_DM_123',
        channel_type: 'im',
        ts: 'msg_ts_123',
      };

      await messageHandler({ event, client: mockClient, say: mockSay });

      expect(mockMessageProcessor.processMessage).not.toHaveBeenCalled();
      expect(mockSay).not.toHaveBeenCalled();
    });

    it('should use thread_ts when replying in a thread', async () => {
      mockMessageProcessor.processMessage.mockResolvedValue('Thread response');

      const event = {
        type: 'message',
        channel: 'D_DM_123',
        channel_type: 'im',
        text: 'Thread message',
        ts: 'reply_ts_456',
        thread_ts: 'thread_ts_789',
      };

      await messageHandler({ event, client: mockClient, say: mockSay });

      expect(mockMessageProcessor.processMessage).toHaveBeenCalledWith(
        'Thread message',
        'D_DM_123',
        'thread_ts_789'
      );
      expect(mockSay).toHaveBeenCalledWith({
        text: 'Thread response',
        thread_ts: 'thread_ts_789',
      });
    });

    it('should show and delete typing indicator during DM processing', async () => {
      mockMessageProcessor.processMessage.mockResolvedValue('Response');

      const event = {
        type: 'message',
        channel: 'D_DM_123',
        channel_type: 'im',
        text: 'Question',
        ts: 'dm_ts_123',
      };

      await messageHandler({ event, client: mockClient, say: mockSay });

      expect(mockPostMessage).toHaveBeenCalledWith({
        channel: 'D_DM_123',
        thread_ts: 'dm_ts_123',
        text: '_Thinking..._',
      });
      expect(mockDelete).toHaveBeenCalledWith({
        channel: 'D_DM_123',
        ts: 'typing_ts_123',
      });
    });

    it('should send error message when DM processing fails', async () => {
      mockMessageProcessor.processMessage.mockRejectedValue(new Error('API Error'));

      const event = {
        type: 'message',
        channel: 'D_DM_123',
        channel_type: 'im',
        text: 'Question',
        ts: 'dm_ts_123',
      };

      await messageHandler({ event, client: mockClient, say: mockSay });

      expect(mockSay).toHaveBeenCalledWith({
        text: 'Sorry, I encountered an error processing your request. Please try again.',
        thread_ts: 'dm_ts_123',
      });
    });

    it('should delete typing indicator when DM processing fails', async () => {
      mockMessageProcessor.processMessage.mockRejectedValue(new Error('API Error'));

      const event = {
        type: 'message',
        channel: 'D_DM_123',
        channel_type: 'im',
        text: 'Question',
        ts: 'dm_ts_123',
      };

      await messageHandler({ event, client: mockClient, say: mockSay });

      expect(mockDelete).toHaveBeenCalledWith({
        channel: 'D_DM_123',
        ts: 'typing_ts_123',
      });
    });

    it('should handle typing indicator without ts gracefully in DM', async () => {
      mockPostMessage.mockResolvedValue({}); // No ts in response
      mockMessageProcessor.processMessage.mockResolvedValue('Answer');

      const event = {
        type: 'message',
        channel: 'D_DM_123',
        channel_type: 'im',
        text: 'Question',
        ts: 'dm_ts_123',
      };

      await messageHandler({ event, client: mockClient, say: mockSay });

      expect(mockDelete).not.toHaveBeenCalled();
      expect(mockSay).toHaveBeenCalledWith({
        text: 'Answer',
        thread_ts: 'dm_ts_123',
      });
    });
  });
});
