# Tasks: Switch to Vertex AI

## 1. Dependencies
- [x] 1.1 Remove `@google/generative-ai` package
- [x] 1.2 Install `@google-cloud/vertexai` package

## 2. Configuration
- [x] 2.1 Add GCP project ID to config
- [x] 2.2 Add GCP location to config
- [x] 2.3 Update `.env.example` with new variables
- [x] 2.4 Update config validation

## 3. Gemini Client
- [x] 3.1 Rewrite client to use Vertex AI SDK
- [x] 3.2 Update authentication method
- [x] 3.3 Maintain same public interface
- [x] 3.4 Keep retry logic

## 4. Testing
- [x] 4.1 Update Gemini client tests for new SDK
- [x] 4.2 Verify all tests pass

## 5. Documentation
- [x] 5.1 Update README with GCP setup instructions
- [x] 5.2 Document authentication options (ADC vs service account)
