# Slack-Gemini Bot

A Slack chatbot powered by Google Gemini via Vertex AI. Interact with AI directly in Slack channels and direct messages.

## Features

- Respond to @mentions in channels
- Handle direct messages
- Maintain conversation context within threads
- Automatic retry on API failures
- Typing indicator while processing

## Prerequisites

- Node.js 18+
- Slack App with Bot Token
- Google Cloud Project with Vertex AI API enabled

## GCP Setup

### 1. Create/Select a GCP Project

```bash
# Create a new project (or use existing)
gcloud projects create my-slack-bot --name="Slack Gemini Bot"

# Set as active project
gcloud config set project my-slack-bot
```

### 2. Enable Vertex AI API

```bash
gcloud services enable aiplatform.googleapis.com
```

### 3. Authenticate for Local Development

```bash
# Login with your Google account
gcloud auth application-default login
```

This creates credentials at `~/.config/gcloud/application_default_credentials.json` that the SDK uses automatically.

### 4. (Production) Use a Service Account

For production deployments:

```bash
# Create service account
gcloud iam service-accounts create slack-bot-sa \
  --display-name="Slack Bot Service Account"

# Grant Vertex AI User role
gcloud projects add-iam-policy-binding my-slack-bot \
  --member="serviceAccount:slack-bot-sa@my-slack-bot.iam.gserviceaccount.com" \
  --role="roles/aiplatform.user"

# Create and download key
gcloud iam service-accounts keys create key.json \
  --iam-account=slack-bot-sa@my-slack-bot.iam.gserviceaccount.com

# Set environment variable
export GOOGLE_APPLICATION_CREDENTIALS="./key.json"
```

## Slack App Setup

1. Go to [Slack API](https://api.slack.com/apps) and create a new app
2. Under **OAuth & Permissions**, add these Bot Token Scopes:
   - `app_mentions:read`
   - `chat:write`
   - `im:history`
   - `im:read`
   - `im:write`
3. Install the app to your workspace and copy the **Bot User OAuth Token** (`xoxb-...`)
4. Under **Basic Information**, copy the **Signing Secret**
5. Enable **Socket Mode** and create an App-Level Token with `connections:write` scope (`xapp-...`)
6. Under **Event Subscriptions**, enable events and subscribe to:
   - `app_mention`
   - `message.im`

## Installation

```bash
npm install
```

## Configuration

Copy the example environment file and fill in your credentials:

```bash
cp .env.example .env
```

Edit `.env`:

```env
# Slack
SLACK_BOT_TOKEN=xoxb-your-bot-token
SLACK_SIGNING_SECRET=your-signing-secret
SLACK_APP_TOKEN=xapp-your-app-token

# GCP / Vertex AI
GCP_PROJECT_ID=your-gcp-project-id
GCP_LOCATION=us-central1

# Gemini model (optional)
GEMINI_MODEL=gemini-2.0-flash-001
MAX_CONTEXT_MESSAGES=10
```

## Running

Development mode:
```bash
npm run dev
```

Production:
```bash
npm run build
npm start
```

You should see:
```
Starting Slack-Gemini Bot...
Configuration loaded successfully
Vertex AI initialized: project=your-project, location=us-central1, model=gemini-2.0-flash-001
Slack-Gemini Bot is running on port 3000
Listening for mentions and direct messages...
```

## Usage

- **In channels**: Mention the bot with `@YourBotName your message`
- **Direct messages**: Just send a message to the bot

The bot maintains conversation context within threads, so you can have multi-turn conversations.

## Project Structure

```
src/
├── app.ts                 # Main entry point
├── config/
│   └── index.ts          # Configuration loader
├── gemini/
│   └── client.ts         # Vertex AI Gemini client
├── services/
│   ├── context-manager.ts # Conversation history
│   └── message-processor.ts # Message handling
├── slack/
│   └── handlers.ts       # Slack event handlers
└── types/
    └── index.ts          # TypeScript types
```

## Testing

```bash
npm test
```

## Troubleshooting

### "Could not load the default credentials"
Run `gcloud auth application-default login` to authenticate.

### "Permission denied" on Vertex AI
Ensure your account/service account has the `roles/aiplatform.user` role.

### "Model not found"
Check that `GEMINI_MODEL` is a valid model ID. Available models:
- `gemini-2.0-flash-001`
- `gemini-1.5-pro-001`
- `gemini-1.5-flash-001`

## License

ISC
