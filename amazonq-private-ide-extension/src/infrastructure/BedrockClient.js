const { BedrockRuntimeClient, InvokeModelCommand } = require('@aws-sdk/client-bedrock-runtime');
const { fromNodeProviderChain } = require('@aws-sdk/credential-providers');
const BaseService = require('../core/BaseService');

class BedrockClient extends BaseService {
    constructor(dependencies) {
        super(dependencies);
        this.client = null;
        this.region = this.config.awsRegion || 'us-east-1';
        this.modelId = this.config.modelId || 'anthropic.claude-3-haiku-20240307-v1:0';
    }

    async initialize() {
        this.client = new BedrockRuntimeClient({
            region: this.region,
            credentials: fromNodeProviderChain({
                timeout: this.config.timeout || 30000,
                maxRetries: 3
            })
        });
        this.log('info', 'BedrockClient initialized', { region: this.region, modelId: this.modelId });
    }

    async invoke(messages, options = {}) {
        if (!this.client) await this.initialize();

        const command = new InvokeModelCommand({
            modelId: options.modelId || this.modelId,
            contentType: 'application/json',
            accept: 'application/json',
            body: JSON.stringify({
                anthropic_version: "bedrock-2023-05-31",
                max_tokens: options.maxTokens || this.config.maxTokens || 2000,
                temperature: options.temperature || this.config.temperature || 0.1,
                messages: messages
            })
        });

        return await this.executeWithRetry(async () => {
            const response = await this.client.send(command);
            const result = JSON.parse(new TextDecoder().decode(response.body));
            this.emit('bedrock:response', { tokens: result.usage });
            return result.content[0].text;
        });
    }

    async testConnection() {
        return await this.invoke([{ role: "user", content: "Test" }], { maxTokens: 10 });
    }
}

module.exports = BedrockClient;
