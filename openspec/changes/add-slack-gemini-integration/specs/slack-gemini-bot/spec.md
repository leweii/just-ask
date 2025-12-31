## ADDED Requirements

### Requirement: Slack Event Handling
The system SHALL receive and process Slack events for bot mentions and direct messages using the Slack Bolt SDK.

#### Scenario: Bot mentioned in channel
- **WHEN** a user mentions the bot with @bot in a channel message
- **THEN** the system SHALL extract the message text (excluding the mention)
- **AND** process it through the Gemini API
- **AND** reply in the same channel thread

#### Scenario: Direct message received
- **WHEN** a user sends a direct message to the bot
- **THEN** the system SHALL process the message through the Gemini API
- **AND** reply in the DM conversation

#### Scenario: Bot not mentioned
- **WHEN** a message is posted in a channel without mentioning the bot
- **THEN** the system SHALL ignore the message

---

### Requirement: Gemini API Integration
The system SHALL integrate with Google Gemini API to generate AI responses using the configured API key and model.

#### Scenario: Successful response generation
- **WHEN** a valid message is sent to Gemini API
- **THEN** the system SHALL return the generated text response
- **AND** the response time SHALL be reasonable (< 30 seconds)

#### Scenario: API error handling
- **WHEN** the Gemini API returns an error
- **THEN** the system SHALL log the error details
- **AND** return a user-friendly error message to Slack

#### Scenario: Rate limit exceeded
- **WHEN** the Gemini API rate limit is exceeded
- **THEN** the system SHALL implement exponential backoff
- **AND** retry the request up to 3 times
- **AND** inform the user if all retries fail

---

### Requirement: Conversation Context Management
The system SHALL maintain conversation context within Slack threads to enable multi-turn conversations.

#### Scenario: Threaded conversation
- **WHEN** a user replies in a thread with the bot
- **THEN** the system SHALL include previous messages from that thread as context
- **AND** the response SHALL be contextually aware of the conversation

#### Scenario: New conversation
- **WHEN** a user starts a new thread or DM
- **THEN** the system SHALL start with fresh context
- **AND** not include history from other conversations

#### Scenario: Context limit reached
- **WHEN** the conversation exceeds the maximum context length
- **THEN** the system SHALL keep the most recent messages
- **AND** drop older messages from context

---

### Requirement: Typing Indicator
The system SHALL show a typing indicator in Slack while processing the request to provide user feedback.

#### Scenario: Processing message
- **WHEN** the bot receives a message and starts processing
- **THEN** the system SHALL display a typing indicator in the channel/DM
- **AND** the indicator SHALL remain until the response is sent

---

### Requirement: Configuration Management
The system SHALL load configuration from environment variables and validate required credentials on startup.

#### Scenario: Valid configuration
- **WHEN** all required environment variables are set
- **THEN** the system SHALL start successfully
- **AND** connect to both Slack and Gemini APIs

#### Scenario: Missing credentials
- **WHEN** required environment variables are missing
- **THEN** the system SHALL fail to start
- **AND** log a clear error message indicating which variables are missing

#### Scenario: Invalid credentials
- **WHEN** provided API credentials are invalid
- **THEN** the system SHALL fail authentication
- **AND** log appropriate error details

---

### Requirement: Response Formatting
The system SHALL format Gemini responses appropriately for Slack display.

#### Scenario: Code blocks in response
- **WHEN** Gemini returns a response containing code
- **THEN** the system SHALL format code using Slack's code block syntax

#### Scenario: Long response
- **WHEN** Gemini returns a response exceeding Slack's message limit (40,000 chars)
- **THEN** the system SHALL truncate the response
- **AND** indicate that the response was truncated

#### Scenario: Markdown formatting
- **WHEN** Gemini returns markdown-formatted text
- **THEN** the system SHALL convert to Slack-compatible formatting
