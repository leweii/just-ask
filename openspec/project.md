# Project Context

## Purpose
A Slack integration application that connects Google Gemini LLM to Slack chatbot, enabling AI-powered conversations directly within Slack channels and direct messages.

## Tech Stack
- Node.js / TypeScript
- Slack Bolt SDK (for Slack app integration)
- Google Generative AI SDK (@google/generative-ai)
- Express.js (for webhook handling)

## Project Conventions

### Code Style
- Use TypeScript for type safety
- ESLint with recommended config
- Prettier for formatting
- Async/await for asynchronous operations

### Architecture Patterns
- Event-driven architecture for Slack events
- Service layer pattern for business logic
- Environment variables for configuration
- Modular structure separating Slack, Gemini, and core logic

### Testing Strategy
- Unit tests for service layer
- Integration tests for Slack event handling
- Mock external APIs in tests

### Git Workflow
- Feature branches from main
- Conventional commits (feat:, fix:, docs:, etc.)
- PR reviews before merge

## Domain Context
- Slack Bot responds to mentions (@bot) and direct messages
- Gemini processes user messages and generates responses
- Conversation context is maintained per thread/channel
- Rate limiting and error handling for API calls

## Important Constraints
- Slack API rate limits apply
- Gemini API quotas and pricing considerations
- Message length limits (Slack: 40,000 chars, Gemini: model-specific)
- OAuth tokens and API keys must be securely stored

## External Dependencies
- Slack API (Events API, Web API)
- Google Gemini API (gemini-2.0-flash or similar model)
- Environment for hosting (local dev, cloud deployment)
