# Multi-AI Aggregator Integration

## Overview

The ChatGPT Copilot extension now includes Multi-AI Aggregator integration, allowing you to query multiple AI services simultaneously.

## Features


1. **Query Multiple AIs**: Ask ChatGPT, Claude, Gemini, Kimi, and Amazon Q at once

2. **Amazon Q Direct**: Query Amazon Q specifically

3. **Consensus Responses**: Get aggregated answers from multiple AIs

4. **Best Answer Selection**: Automatically identifies the best response

## Prerequisites

The Multi-AI Aggregator server must be running:

```

cd "D:\Open Development\Multi-AI-Aggregator"
node multi-ai-aggregator.js

```

Or use the batch file:

```

START_MULTI_AI_AGGREGATOR.bat

```

Server runs on: `http://localhost:3003`

## Commands

### Query Multiple AIs

- Command: `ChatGPT: Query Multiple AIs (Aggregator)`

- Queries all available AI services

- Returns consensus answer with individual responses

### Query Amazon Q

- Command: `ChatGPT: Query Amazon Q`

- Queries Amazon Q specifically via AWS Bedrock

- Faster than querying all AIs

## Usage


1. Start the Multi-AI Aggregator server

2. Open Command Palette (Ctrl+Shift+P)

3. Type "ChatGPT: Query Multiple AIs"

4. Enter your question

5. View aggregated results in markdown

## Configuration

No additional configuration needed. The extension automatically connects to:

- Aggregator URL: `http://localhost:3003`

## Available Providers


- ChatGPT (OpenAI)

- Claude (Anthropic)

- Gemini (Google)

- Kimi

- Amazon Q (AWS Bedrock)

## Error Handling

If aggregator is not running:

- Extension shows error message

- Prompts to start the aggregator server

- Falls back to single AI mode

## Integration Architecture

```

VS Code Extension
    ↓
MultiAIAggregator Class
    ↓
HTTP API (localhost:3003)
    ↓
Multi-AI Aggregator Server
    ↓
Multiple AI Services

```

## Benefits


- Get multiple perspectives on coding questions

- Compare different AI approaches

- Higher confidence in answers

- Fallback if one AI fails

- Best answer selection
