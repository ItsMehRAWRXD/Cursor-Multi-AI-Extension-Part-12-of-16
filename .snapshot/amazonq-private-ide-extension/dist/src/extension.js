const DependencyContainer = require('./core/DependencyContainer');
const CodeContext = require('./domain/CodeContext');
const AmazonQCoPilot = require('./copilot');

class AmazonQExtension {
    constructor(ide) {
        this.ide = ide;
        this.container = null;
        this.chatPanel = null;
        this.outputChannel = null;
        this.statusBarItem = null;
        this.copilot = null;
        
        this.initialize();
    }

    async initialize() {
        try {
            this.outputChannel = this.ide.window.createOutputChannel('Amazon Q');
            
            this.statusBarItem = this.ide.window.createStatusBarItem('right', 100);
            this.statusBarItem.text = '$(robot) Amazon Q';
            this.statusBarItem.tooltip = 'Amazon Q Assistant - Click to open chat';
            this.statusBarItem.command = 'amazonq.openChat';
            this.statusBarItem.show();

            const config = this.ide.workspace.getConfiguration('amazonq');
            this.container = new DependencyContainer(config);
            
            // Initialize Co-Pilot if enabled
            if (config.get('copilot.enabled', true)) {
                await this.initializeCoPilot();
            }
            
            this.registerCommands();
            this.setupEventListeners();
            
            this.ide.window.showInformationMessage('Amazon Q Extension activated!', 'Test Connection')
                .then(async (selection) => {
                    if (selection === 'Test Connection') {
                        await this.testConnection();
                    }
                });
                
        } catch (error) {
            this.outputChannel.appendLine(`Initialization error: ${error.message}`);
            this.ide.window.showErrorMessage(`Amazon Q initialization failed: ${error.message}`);
        }
    }

    async initializeCoPilot() {
        try {
            const config = this.ide.workspace.getConfiguration('amazonq');
            const bedrockClient = this.container.get('bedrockClient');
            
            this.copilot = new AmazonQCoPilot(this.ide, bedrockClient);
            await this.copilot.initialize();
            
            this.outputChannel.appendLine('Amazon Q Co-Pilot initialized successfully');
            this.statusBarItem.text = '$(robot) Amazon Q Co-Pilot';
            this.statusBarItem.tooltip = 'Amazon Q Co-Pilot - Real-time code completion enabled';
            
        } catch (error) {
            this.outputChannel.appendLine(`Co-Pilot initialization error: ${error.message}`);
            this.ide.window.showWarningMessage(`Amazon Q Co-Pilot initialization failed: ${error.message}`);
        }
    }

    setupEventListeners() {
        const eventBus = this.container.get('eventBus');
        
        eventBus.on('bedrock:response', (data) => {
            this.outputChannel.appendLine(`Tokens used: ${JSON.stringify(data.tokens)}`);
        });

        eventBus.on('conversation:message', (data) => {
            this.outputChannel.appendLine(`Message added: ${data.conversationId}`);
        });
    }

    async testConnection() {
        await this.ide.window.withProgress({
            location: 'notification',
            title: 'Testing Amazon Q connection...',
            cancellable: false
        }, async () => {
            try {
                const bedrockClient = this.container.get('bedrockClient');
                await bedrockClient.testConnection();
                
                this.statusBarItem.text = '$(robot) Amazon Q ✓';
                this.statusBarItem.backgroundColor = 'green';
                this.ide.window.showInformationMessage('Amazon Q connection successful!');
                
            } catch (error) {
                this.statusBarItem.text = '$(robot) Amazon Q ✗';
                this.statusBarItem.backgroundColor = 'red';
                
                let errorMessage = 'Connection test failed: ';
                if (error.name === 'CredentialsProviderError') {
                    errorMessage += 'AWS credentials not configured.';
                } else if (error.name === 'AccessDeniedException') {
                    errorMessage += 'Access denied. Check AWS permissions.';
                } else if (error.name === 'ThrottlingException') {
                    errorMessage += 'Request throttled. Try again later.';
                } else {
                    errorMessage += error.message;
                }
                
                this.ide.window.showErrorMessage(errorMessage);
            }
        });
    }

    registerCommands() {
        const commands = [
            this.ide.commands.registerCommand('amazonq.askQuestion', () => this.askQuestion()),
            this.ide.commands.registerCommand('amazonq.explainCode', () => this.explainCode()),
            this.ide.commands.registerCommand('amazonq.optimizeCode', () => this.optimizeCode()),
            this.ide.commands.registerCommand('amazonq.debugCode', () => this.debugCode()),
            this.ide.commands.registerCommand('amazonq.generateTests', () => this.generateTests()),
            this.ide.commands.registerCommand('amazonq.addComments', () => this.addComments()),
            this.ide.commands.registerCommand('amazonq.openChat', () => this.openChat()),
            this.ide.commands.registerCommand('amazonq.awsBestPractices', () => this.awsBestPractices()),
            this.ide.commands.registerCommand('amazonq.securityReview', () => this.securityReview()),
            // Co-Pilot specific commands
            this.ide.commands.registerCommand('amazonq.acceptSuggestion', () => this.acceptSuggestion()),
            this.ide.commands.registerCommand('amazonq.copilot.toggle', () => this.toggleCoPilot()),
            this.ide.commands.registerCommand('amazonq.copilot.clearCache', () => this.clearCoPilotCache()),
            this.ide.commands.registerCommand('amazonq.copilot.performance', () => this.showCoPilotPerformance())
        ];

        return commands;
    }

    async askQuestion() {
        const question = await this.ide.window.showInputBox({
            prompt: 'What would you like to ask Amazon Q?',
            placeholder: 'e.g., How do I optimize this Lambda function?',
            ignoreFocusOut: true
        });

        if (!question) return;

        await this.ide.window.withProgress({
            location: 'notification',
            title: 'Amazon Q is thinking...',
            cancellable: false
        }, async () => {
            try {
                const amazonQService = this.container.get('amazonQService');
                const response = await amazonQService.ask(question);
                this.showResponse(response, 'General Question');
            } catch (error) {
                this.ide.window.showErrorMessage(`Error: ${error.message}`);
            }
        });
    }

    async explainCode() {
        const editor = this.ide.window.activeTextEditor;
        if (!editor) {
            this.ide.window.showErrorMessage('No active editor found');
            return;
        }

        const selection = editor.selection;
        const selectedText = editor.document.getText(selection);
        
        if (!selectedText) {
            this.ide.window.showErrorMessage('Please select some code first');
            return;
        }

        await this.ide.window.withProgress({
            location: 'notification',
            title: 'Analyzing code...',
            cancellable: false
        }, async () => {
            try {
                const codeContext = new CodeContext(
                    selectedText,
                    editor.document.languageId,
                    editor.document.fileName,
                    selection
                );
                
                const amazonQService = this.container.get('amazonQService');
                const question = `Explain this code in detail, focusing on AWS best practices:`;
                const response = await amazonQService.ask(question, codeContext);
                
                this.showResponse(response, 'Code Explanation');
            } catch (error) {
                this.ide.window.showErrorMessage(`Error: ${error.message}`);
            }
        });
    }

    async optimizeCode() {
        const editor = this.ide.window.activeTextEditor;
        if (!editor) return;

        const selection = editor.selection;
        const selectedText = editor.document.getText(selection);
        if (!selectedText) return;

        await this.ide.window.withProgress({
            location: 'notification',
            title: 'Optimizing code...',
            cancellable: false
        }, async () => {
            try {
                const codeContext = new CodeContext(
                    selectedText,
                    editor.document.languageId,
                    editor.document.fileName,
                    selection
                );
                
                const amazonQService = this.container.get('amazonQService');
                const question = `Optimize this code for performance and AWS best practices:`;
                const response = await amazonQService.ask(question, codeContext);
                
                this.showResponse(response, 'Code Optimization');
            } catch (error) {
                this.ide.window.showErrorMessage(`Error: ${error.message}`);
            }
        });
    }

    async debugCode() {
        const editor = this.ide.window.activeTextEditor;
        if (!editor) return;

        const selection = editor.selection;
        const selectedText = editor.document.getText(selection);
        if (!selectedText) return;

        await this.ide.window.withProgress({
            location: 'notification',
            title: 'Debugging code...',
            cancellable: false
        }, async () => {
            try {
                const codeContext = new CodeContext(
                    selectedText,
                    editor.document.languageId,
                    editor.document.fileName,
                    selection
                );
                
                const amazonQService = this.container.get('amazonQService');
                const question = `Debug this code. Find bugs, errors, and security issues:`;
                const response = await amazonQService.ask(question, codeContext);
                
                this.showResponse(response, 'Code Debugging');
            } catch (error) {
                this.ide.window.showErrorMessage(`Error: ${error.message}`);
            }
        });
    }

    async generateTests() {
        const editor = this.ide.window.activeTextEditor;
        if (!editor) return;

        const selection = editor.selection;
        const selectedText = editor.document.getText(selection);
        if (!selectedText) return;

        await this.ide.window.withProgress({
            location: 'notification',
            title: 'Generating tests...',
            cancellable: false
        }, async () => {
            try {
                const codeContext = new CodeContext(
                    selectedText,
                    editor.document.languageId,
                    editor.document.fileName,
                    selection
                );
                
                const amazonQService = this.container.get('amazonQService');
                const question = `Generate comprehensive unit tests for this code:`;
                const response = await amazonQService.ask(question, codeContext);
                
                this.showResponse(response, 'Generated Tests');
            } catch (error) {
                this.ide.window.showErrorMessage(`Error: ${error.message}`);
            }
        });
    }

    async addComments() {
        const editor = this.ide.window.activeTextEditor;
        if (!editor) return;

        const selection = editor.selection;
        const selectedText = editor.document.getText(selection);
        if (!selectedText) return;

        await this.ide.window.withProgress({
            location: 'notification',
            title: 'Adding comments...',
            cancellable: false
        }, async () => {
            try {
                const codeContext = new CodeContext(
                    selectedText,
                    editor.document.languageId,
                    editor.document.fileName,
                    selection
                );
                
                const amazonQService = this.container.get('amazonQService');
                const question = `Add detailed comments to this code:`;
                const response = await amazonQService.ask(question, codeContext);
                
                this.showResponse(response, 'Commented Code');
            } catch (error) {
                this.ide.window.showErrorMessage(`Error: ${error.message}`);
            }
        });
    }

    async awsBestPractices() {
        const editor = this.ide.window.activeTextEditor;
        if (!editor) return;

        const selection = editor.selection;
        const selectedText = editor.document.getText(selection);
        if (!selectedText) return;

        await this.ide.window.withProgress({
            location: 'notification',
            title: 'Analyzing AWS best practices...',
            cancellable: false
        }, async () => {
            try {
                const codeContext = new CodeContext(
                    selectedText,
                    editor.document.languageId,
                    editor.document.fileName,
                    selection
                );
                
                const amazonQService = this.container.get('amazonQService');
                const question = `Review this code for AWS best practices and suggest improvements:`;
                const response = await amazonQService.ask(question, codeContext);
                
                this.showResponse(response, 'AWS Best Practices');
            } catch (error) {
                this.ide.window.showErrorMessage(`Error: ${error.message}`);
            }
        });
    }

    async securityReview() {
        const editor = this.ide.window.activeTextEditor;
        if (!editor) return;

        const selection = editor.selection;
        const selectedText = editor.document.getText(selection);
        if (!selectedText) return;

        await this.ide.window.withProgress({
            location: 'notification',
            title: 'Performing security review...',
            cancellable: false
        }, async () => {
            try {
                const codeContext = new CodeContext(
                    selectedText,
                    editor.document.languageId,
                    editor.document.fileName,
                    selection
                );
                
                const amazonQService = this.container.get('amazonQService');
                const question = `Perform a security review of this code and identify vulnerabilities:`;
                const response = await amazonQService.ask(question, codeContext);
                
                this.showResponse(response, 'Security Review');
            } catch (error) {
                this.ide.window.showErrorMessage(`Error: ${error.message}`);
            }
        });
    }

    async openChat() {
        if (this.chatPanel) {
            this.chatPanel.reveal();
            return;
        }

        this.chatPanel = this.ide.window.createWebviewPanel(
            'amazonqChat',
            'Amazon Q Chat',
            'beside',
            { enableScripts: true, retainContextWhenHidden: true }
        );

        this.chatPanel.webview.html = this.getChatHtml();
        
        this.chatPanel.webview.onDidReceiveMessage(async (message) => {
            if (message.command === 'sendMessage') {
                try {
                    const amazonQService = this.container.get('amazonQService');
                    const response = await amazonQService.ask(message.text);
                    this.chatPanel.webview.postMessage({ command: 'response', text: response });
                } catch (error) {
                    this.chatPanel.webview.postMessage({ command: 'error', text: error.message });
                }
            }
        });

        this.chatPanel.onDidDispose(() => {
            this.chatPanel = null;
        });
    }

    getChatHtml() {
        return `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: system-ui; padding: 20px; background: #1e1e1e; color: #d4d4d4; }
                    #messages { height: 500px; overflow-y: auto; border: 1px solid #444; padding: 10px; margin-bottom: 10px; background: #252526; }
                    .message { margin: 10px 0; padding: 10px; border-radius: 5px; }
                    .user { background: #0e639c; text-align: right; }
                    .assistant { background: #1e1e1e; }
                    #input { width: calc(100% - 80px); padding: 10px; background: #3c3c3c; border: 1px solid #444; color: #d4d4d4; }
                    button { padding: 10px 20px; background: #0e639c; color: white; border: none; cursor: pointer; }
                    button:hover { background: #1177bb; }
                </style>
            </head>
            <body>
                <div id="messages"></div>
                <input type="text" id="input" placeholder="Ask Amazon Q...">
                <button onclick="send()">Send</button>
                <script>
                    const vscode = acquireVsCodeApi();
                    const messages = document.getElementById('messages');
                    const input = document.getElementById('input');

                    function send() {
                        const text = input.value.trim();
                        if (!text) return;
                        
                        addMessage('user', text);
                        vscode.postMessage({ command: 'sendMessage', text });
                        input.value = '';
                    }

                    function addMessage(role, text) {
                        const div = document.createElement('div');
                        div.className = 'message ' + role;
                        div.textContent = text;
                        messages.appendChild(div);
                        messages.scrollTop = messages.scrollHeight;
                    }

                    window.addEventListener('message', event => {
                        const message = event.data;
                        if (message.command === 'response') {
                            addMessage('assistant', message.text);
                        } else if (message.command === 'error') {
                            addMessage('assistant', 'Error: ' + message.text);
                        }
                    });

                    input.addEventListener('keypress', (e) => {
                        if (e.key === 'Enter') send();
                    });
                </script>
            </body>
            </html>
        `;
    }

    showResponse(response, title) {
        const panel = this.ide.window.createWebviewPanel(
            'amazonqResponse',
            title,
            'beside',
            { enableScripts: true }
        );
        
        panel.webview.html = `
            <!DOCTYPE html>
            <html>
            <head>
                <style>
                    body { font-family: system-ui; padding: 20px; line-height: 1.6; background: #1e1e1e; color: #d4d4d4; }
                    pre { background: #252526; padding: 15px; border-radius: 5px; overflow-x: auto; border: 1px solid #444; }
                    code { background: #3c3c3c; padding: 2px 6px; border-radius: 3px; }
                </style>
            </head>
            <body>${this.markdownToHtml(response)}</body>
            </html>
        `;
    }

    // Co-Pilot specific methods
    acceptSuggestion() {
        // This is called when user accepts a suggestion
        // The actual implementation depends on IDE's inline completion API
        console.log('Amazon Q suggestion accepted');
    }

    async toggleCoPilot() {
        const config = this.ide.workspace.getConfiguration('amazonq');
        const currentEnabled = config.get('copilot.enabled', true);
        const newEnabled = !currentEnabled;
        
        await config.update('copilot.enabled', newEnabled, true);
        
        if (newEnabled && !this.copilot) {
            await this.initializeCoPilot();
            this.ide.window.showInformationMessage('Amazon Q Co-Pilot enabled');
        } else if (!newEnabled && this.copilot) {
            this.copilot.dispose();
            this.copilot = null;
            this.statusBarItem.text = '$(robot) Amazon Q';
            this.statusBarItem.tooltip = 'Amazon Q Assistant - Co-Pilot disabled';
            this.ide.window.showInformationMessage('Amazon Q Co-Pilot disabled');
        }
    }

    clearCoPilotCache() {
        if (this.copilot) {
            this.copilot.clearCache();
            this.ide.window.showInformationMessage('Amazon Q Co-Pilot cache cleared');
        } else {
            this.ide.window.showWarningMessage('Amazon Q Co-Pilot is not enabled');
        }
    }

    showCoPilotPerformance() {
        if (this.copilot) {
            const metrics = this.copilot.getPerformanceMetrics();
            const message = `Amazon Q Co-Pilot Performance:
• Average completion time: ${metrics.avgCompletionTime.toFixed(2)}ms
• Cache hit rate: ${metrics.cacheHitRate.toFixed(2)}%
• Total requests: ${metrics.totalRequests}
• Cache size: ${metrics.cacheSize}`;
            
            this.ide.window.showInformationMessage(message);
        } else {
            this.ide.window.showWarningMessage('Amazon Q Co-Pilot is not enabled');
        }
    }

    markdownToHtml(text) {
        return text
            .replace(/```(\w+)?\n([\s\S]*?)```/g, '<pre><code>$2</code></pre>')
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/\n/g, '<br>');
    }

    dispose() {
        if (this.copilot) {
            this.copilot.dispose();
        }
        if (this.outputChannel) {
            this.outputChannel.dispose();
        }
        if (this.statusBarItem) {
            this.statusBarItem.dispose();
        }
        if (this.chatPanel) {
            this.chatPanel.dispose();
        }
        if (this.container) {
            this.container.dispose();
        }
    }
}

function activate(context) {
    const extension = new AmazonQExtension(context);
    context.subscriptions.push(extension);
    return extension;
}

function deactivate() {
    console.log('Amazon Q Extension deactivated');
}

module.exports = { activate, deactivate };
