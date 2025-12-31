# Change: Switch to Vertex AI

## Why
The Google Generative AI (Gemini) API is not available in certain geographic regions. Vertex AI provides broader regional availability and is the enterprise-grade option for accessing Gemini models through Google Cloud Platform.

## What Changes
- Replace `@google/generative-ai` SDK with `@google-cloud/vertexai`
- Update Gemini client to use Vertex AI authentication
- Add Google Cloud project configuration
- Support authentication via Application Default Credentials (ADC) or service account
- Update environment variables for GCP project and location

## Impact
- Affected specs: `slack-gemini-bot`
- Affected code:
  - `src/gemini/client.ts` - New Vertex AI client implementation
  - `src/config/index.ts` - New GCP configuration fields
  - `src/types/index.ts` - Updated config types
  - `.env.example` - New environment variables
  - `package.json` - Dependency change
