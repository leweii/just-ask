import { App } from '@slack/bolt';
import { MessageProcessor } from '../services/message-processor';

interface MessageEvent {
  type: string;
  channel: string;
  channel_type?: string;
  user?: string;
  text?: string;
  ts: string;
  thread_ts?: string;
  subtype?: string;
  bot_id?: string;
}

export function registerHandlers(app: App, messageProcessor: MessageProcessor): void {
  // 你的 Slack User ID（在 Slack 个人资料中查看，或者设为环境变量）
  const TARGET_USER_ID = process.env.TARGET_USER_ID || '';

  // 监听所有频道消息，筛选提及目标用户的消息
  app.message(async ({ message, client, say }) => {
    const msg = message as MessageEvent;

    // 忽略 bot 消息和子类型消息
    if (msg.subtype || msg.bot_id) {
      return;
    }

    const text = msg.text || '';

    // 检查是否提及了目标用户
    if (TARGET_USER_ID && text.includes(`<@${TARGET_USER_ID}>`)) {
      console.log('🔔 有人提及了你！');
      console.log(`  频道: ${msg.channel}`);
      console.log(`  发送者: ${msg.user}`);
      console.log(`  内容: ${text}`);
      console.log(`  时间戳: ${msg.ts}`);

      // 获取发送者信息
      try {
        const userInfo = await client.users.info({ user: msg.user || '' });
        console.log(`  发送者名称: ${userInfo.user?.real_name || userInfo.user?.name}`);
      } catch (e) {
        // ignore
      }

      // 可选：获取频道信息
      try {
        const channelInfo = await client.conversations.info({ channel: msg.channel });
        console.log(`  频道名称: #${channelInfo.channel?.name}`);
      } catch (e) {
        // ignore
      }

      // TODO: 在这里添加你想要的处理逻辑
      // 例如：保存到数据库、发送通知、用 AI 生成回复等
    }
  });

  // Handle app mentions in channels
  app.event('app_mention', async ({ event, client, say }) => {
    console.log('📩 Received app_mention event:', JSON.stringify(event, null, 2));
    const threadTs = event.thread_ts || event.ts;
    const channelId = event.channel;

    try {
      // Get bot user ID to remove mention from message
      const authResult = await client.auth.test();
      const botUserId = authResult.user_id as string;

      // Extract message text without mention
      const messageText = messageProcessor.extractMessageText(event.text, botUserId);

      if (!messageText) {
        await say({
          text: "Hi! How can I help you today?",
          thread_ts: threadTs,
        });
        return;
      }

      // Show typing indicator
      const typingMsg = await client.chat.postMessage({
        channel: channelId,
        thread_ts: threadTs,
        text: '_Thinking..._',
      });

      try {
        // Process the message
        const response = await messageProcessor.processMessage(
          messageText,
          channelId,
          threadTs
        );

        // Delete typing indicator and send response
        if (typingMsg.ts) {
          await client.chat.delete({
            channel: channelId,
            ts: typingMsg.ts,
          }).catch(() => {});
        }

        await say({
          text: response,
          thread_ts: threadTs,
        });
      } catch (error) {
        // Delete typing indicator on error
        if (typingMsg.ts) {
          await client.chat.delete({
            channel: channelId,
            ts: typingMsg.ts,
          }).catch(() => {});
        }
        throw error;
      }
    } catch (error) {
      console.error('Error handling app mention:', error);
      await say({
        text: "Sorry, I encountered an error processing your request. Please try again.",
        thread_ts: threadTs,
      });
    }
  });

  // Handle direct messages
  app.event('message', async ({ event, client, say }) => {
    console.log('📩 Received message event:', JSON.stringify(event, null, 2));
    const messageEvent = event as MessageEvent;

    // Only handle DMs (channel type 'im')
    if (messageEvent.channel_type !== 'im') {
      return;
    }

    // Ignore bot messages and message changes
    if (messageEvent.subtype || messageEvent.bot_id) {
      return;
    }

    const threadTs = messageEvent.thread_ts || messageEvent.ts;
    const channelId = messageEvent.channel;
    const messageText = messageEvent.text || '';

    if (!messageText.trim()) {
      return;
    }

    try {
      // Show typing indicator
      const typingMsg = await client.chat.postMessage({
        channel: channelId,
        thread_ts: threadTs,
        text: '_Thinking..._',
      });

      try {
        // Process the message
        const response = await messageProcessor.processMessage(
          messageText,
          channelId,
          threadTs
        );

        // Delete typing indicator
        if (typingMsg.ts) {
          await client.chat.delete({
            channel: channelId,
            ts: typingMsg.ts,
          }).catch(() => {});
        }

        await say({
          text: response,
          thread_ts: threadTs,
        });
      } catch (error) {
        // Delete typing indicator on error
        if (typingMsg.ts) {
          await client.chat.delete({
            channel: channelId,
            ts: typingMsg.ts,
          }).catch(() => {});
        }
        throw error;
      }
    } catch (error) {
      console.error('Error handling direct message:', error);
      await say({
        text: "Sorry, I encountered an error processing your request. Please try again.",
        thread_ts: threadTs,
      });
    }
  });
}
