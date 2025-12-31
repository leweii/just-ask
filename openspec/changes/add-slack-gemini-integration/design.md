# Design: Slack-Gemini Integration

## Context
Building a Slack bot that integrates with Google Gemini LLM to provide AI-powered responses. The user has existing Slack OAuth tokens and a Gemini API key ready for use.

### Stakeholders
- Development team implementing the integration
- End users interacting with the bot in Slack
- Platform administrators managing credentials

## Goals / Non-Goals

### Goals
- Seamless integration between Slack and Gemini
- Support for channel mentions and direct messages
- Maintain conversation context within threads
- Robust error handling for API failures
- Simple deployment and configuration

### Non-Goals
- Multi-workspace support (single workspace for now)
- Persistent conversation storage (in-memory only initially)
- Custom model fine-tuning
- Rich media generation (images, etc.)

## Decisions

### Decision 1: Use Slack Bolt SDK
**What**: Use the official Slack Bolt SDK for Node.js
**Why**:
- Official SDK with best practices built-in
- Handles OAuth, event subscriptions, and retries
- Well-documented with active community

**Alternatives considered**:
- Raw Slack Web API - More control but more boilerplate
- Third-party libraries - Less maintained, fewer features

### Decision 2: Use Google Generative AI SDK
**What**: Use @google/generative-ai npm package
**Why**:
- Official SDK for Gemini API
- Supports streaming, chat, and multi-turn conversations
- Type-safe with TypeScript support

**Alternatives considered**:
- REST API directly - More complex, manual error handling
- LangChain - Overkill for simple integration

### Decision 3: In-Memory Conversation Context
**What**: Store conversation history in memory per thread
**Why**:
- Simple implementation for MVP
- No database dependency
- Sufficient for short conversations

**Alternatives considered**:
- Redis - Adds complexity, needed for scaling later
- SQLite - Persistent but adds maintenance overhead

### Decision 4: Socket Mode vs Events API
**What**: Use Socket Mode for development, Events API for production
**Why**:
- Socket Mode requires no public URL (great for local dev)
- Events API is more scalable for production
- Bolt SDK supports both seamlessly

## Architecture

```
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Slack     │────>│  Bolt App   │────>│   Gemini    │
│  Workspace  │<────│  (Handler)  │<────│    API      │
└─────────────┘     └─────────────┘     └─────────────┘
                           │
                    ┌──────┴──────┐
                    │   Context   │
                    │   Manager   │
                    └─────────────┘
```

### Component Responsibilities
- **Bolt App**: Receives Slack events, routes to handlers
- **Message Handler**: Processes incoming messages, coordinates response
- **Gemini Client**: Wraps API calls, manages model configuration
- **Context Manager**: Maintains conversation history per thread

## Risks / Trade-offs

### Risk: API Rate Limits
**Impact**: Users may experience delays or failures during high usage
**Mitigation**:
- Implement exponential backoff
- Add rate limit headers monitoring
- Queue requests if necessary

### Risk: In-Memory Context Loss
**Impact**: Context lost on restart
**Mitigation**:
- Accept for MVP (conversations are typically short)
- Document limitation
- Plan Redis integration for future

### Risk: Message Length Limits
**Impact**: Long Gemini responses may exceed Slack limits
**Mitigation**:
- Truncate with "..." and thread continuation
- Split into multiple messages if needed

## Configuration

### Required Environment Variables
```
SLACK_BOT_TOKEN=xoxb-...
SLACK_SIGNING_SECRET=...
SLACK_APP_TOKEN=xapp-...  # For Socket Mode
GEMINI_API_KEY=...
```

### Optional Configuration
```
GEMINI_MODEL=gemini-2.0-flash  # Default model
MAX_CONTEXT_MESSAGES=10        # History limit
```

## Migration Plan
Not applicable - greenfield project.

## Open Questions
1. Should we support slash commands in addition to mentions?
2. What model parameters (temperature, max tokens) should be configurable?
3. Should we add admin commands for clearing context?
