import { ContextManager } from './context-manager';

describe('ContextManager', () => {
  let contextManager: ContextManager;

  beforeEach(() => {
    contextManager = new ContextManager(5);
  });

  describe('getContext', () => {
    it('should return empty array for new conversation', () => {
      const context = contextManager.getContext('channel1', 'thread1');
      expect(context).toEqual([]);
    });

    it('should return messages for existing conversation', () => {
      contextManager.addMessage('channel1', 'thread1', 'user', 'Hello');
      contextManager.addMessage('channel1', 'thread1', 'model', 'Hi there!');

      const context = contextManager.getContext('channel1', 'thread1');

      expect(context).toEqual([
        { role: 'user', content: 'Hello' },
        { role: 'model', content: 'Hi there!' },
      ]);
    });
  });

  describe('addMessage', () => {
    it('should add message to context', () => {
      contextManager.addMessage('channel1', 'thread1', 'user', 'Test message');

      const context = contextManager.getContext('channel1', 'thread1');
      expect(context).toHaveLength(1);
      expect(context[0]).toEqual({ role: 'user', content: 'Test message' });
    });

    it('should maintain separate contexts for different threads', () => {
      contextManager.addMessage('channel1', 'thread1', 'user', 'Message 1');
      contextManager.addMessage('channel1', 'thread2', 'user', 'Message 2');

      const context1 = contextManager.getContext('channel1', 'thread1');
      const context2 = contextManager.getContext('channel1', 'thread2');

      expect(context1).toHaveLength(1);
      expect(context1[0].content).toBe('Message 1');
      expect(context2).toHaveLength(1);
      expect(context2[0].content).toBe('Message 2');
    });

    it('should maintain separate contexts for different channels', () => {
      contextManager.addMessage('channel1', 'thread1', 'user', 'Channel 1');
      contextManager.addMessage('channel2', 'thread1', 'user', 'Channel 2');

      const context1 = contextManager.getContext('channel1', 'thread1');
      const context2 = contextManager.getContext('channel2', 'thread1');

      expect(context1[0].content).toBe('Channel 1');
      expect(context2[0].content).toBe('Channel 2');
    });

    it('should trim messages when exceeding max limit', () => {
      const manager = new ContextManager(2); // Max 2 messages = 4 total (2 pairs)

      // Add 3 pairs (6 messages)
      for (let i = 1; i <= 3; i++) {
        manager.addMessage('ch', 'th', 'user', `User ${i}`);
        manager.addMessage('ch', 'th', 'model', `Model ${i}`);
      }

      const context = manager.getContext('ch', 'th');

      // Should keep only last 4 messages (2 pairs)
      expect(context).toHaveLength(4);
      expect(context[0].content).toBe('User 2');
      expect(context[1].content).toBe('Model 2');
      expect(context[2].content).toBe('User 3');
      expect(context[3].content).toBe('Model 3');
    });
  });

  describe('clearContext', () => {
    it('should clear context for specified thread', () => {
      contextManager.addMessage('channel1', 'thread1', 'user', 'Message');
      contextManager.clearContext('channel1', 'thread1');

      const context = contextManager.getContext('channel1', 'thread1');
      expect(context).toEqual([]);
    });

    it('should not affect other threads when clearing', () => {
      contextManager.addMessage('channel1', 'thread1', 'user', 'Thread 1');
      contextManager.addMessage('channel1', 'thread2', 'user', 'Thread 2');

      contextManager.clearContext('channel1', 'thread1');

      const context1 = contextManager.getContext('channel1', 'thread1');
      const context2 = contextManager.getContext('channel1', 'thread2');

      expect(context1).toEqual([]);
      expect(context2).toHaveLength(1);
    });
  });
});
