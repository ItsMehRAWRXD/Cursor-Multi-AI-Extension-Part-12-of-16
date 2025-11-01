class AdvancedChatInterface {
    constructor() {
        this.messages = [];
        this.currentProvider = 'amazonq';
        this.apiEndpoint = 'http://localhost:3000/api/chat';
        this.ws = null;
        this.initWebSocket();
    }

    initWebSocket() {
        this.ws = new WebSocket('ws://localhost:3000');
        this.ws.onmessage = (event) => {
            this.addMessage('system', event.data);
        };
    }

    async sendMessage(content) {
        const message = {
            id: Date.now(),
            role: 'user',
            content,
            timestamp: new Date().toISOString(),
            provider: this.currentProvider
        };

        this.messages.push(message);
        this.renderMessage(message);

        try {
            const response = await fetch(`${this.apiEndpoint}/message`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: content, provider: this.currentProvider })
            });

            const data = await response.json();
            const aiMessage = {
                id: Date.now() + 1,
                role: 'assistant',
                content: data.response,
                timestamp: data.timestamp,
                provider: this.currentProvider
            };

            this.messages.push(aiMessage);
            this.renderMessage(aiMessage);
        } catch (error) {
            this.addMessage('error', `Failed to send message: ${error.message}`);
        }
    }

    addMessage(role, content) {
        const message = {
            id: Date.now(),
            role,
            content,
            timestamp: new Date().toISOString(),
            provider: this.currentProvider
        };
        this.messages.push(message);
        this.renderMessage(message);
    }

    renderMessage(message) {
        const container = document.getElementById('chat-messages');
        if (!container) return;

        const messageEl = document.createElement('div');
        messageEl.className = `chat-message chat-message-${message.role}`;
        messageEl.innerHTML = `
            <div class="message-header">
                <span class="message-role">${message.role}</span>
                <span class="message-time">${new Date(message.timestamp).toLocaleTimeString()}</span>
            </div>
            <div class="message-content">${this.formatContent(message.content)}</div>
            <div class="message-actions">
                <button onclick="advancedChat.copyMessage(${message.id})">Copy</button>
                <button onclick="advancedChat.exportMessage(${message.id})">Export</button>
            </div>
        `;
        container.appendChild(messageEl);
        container.scrollTop = container.scrollHeight;
    }

    formatContent(content) {
        return content
            .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\n/g, '<br>');
    }

    copyMessage(id) {
        const message = this.messages.find(m => m.id === id);
        if (message) {
            navigator.clipboard.writeText(message.content);
        }
    }

    exportMessage(id) {
        const message = this.messages.find(m => m.id === id);
        if (message) {
            const blob = new Blob([JSON.stringify(message, null, 2)], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `message-${id}.json`;
            a.click();
        }
    }

    exportChat() {
        const blob = new Blob([JSON.stringify(this.messages, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `chat-export-${Date.now()}.json`;
        a.click();
    }

    clearChat() {
        this.messages = [];
        const container = document.getElementById('chat-messages');
        if (container) container.innerHTML = '';
    }

    switchProvider(provider) {
        this.currentProvider = provider;
        document.querySelectorAll('.provider-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.provider === provider);
        });
    }

    searchMessages(query) {
        return this.messages.filter(m => 
            m.content.toLowerCase().includes(query.toLowerCase())
        );
    }

    render() {
        return `
            <div class="advanced-chat">
                <div class="chat-header">
                    <div class="provider-selector">
                        <button class="provider-btn active" data-provider="amazonq" onclick="advancedChat.switchProvider('amazonq')">Amazon Q</button>
                        <button class="provider-btn" data-provider="copilot" onclick="advancedChat.switchProvider('copilot')">Copilot</button>
                        <button class="provider-btn" data-provider="cursor" onclick="advancedChat.switchProvider('cursor')">Cursor</button>
                    </div>
                    <div class="chat-actions">
                        <input type="text" id="chat-search" placeholder="Search messages..." onkeyup="advancedChat.handleSearch(event)">
                        <button onclick="advancedChat.exportChat()">Export</button>
                        <button onclick="advancedChat.clearChat()">Clear</button>
                    </div>
                </div>
                <div id="chat-messages" class="chat-messages"></div>
                <div class="chat-input">
                    <textarea id="chat-input-field" placeholder="Type your message..." onkeydown="advancedChat.handleKeyDown(event)"></textarea>
                    <button onclick="advancedChat.handleSend()">Send</button>
                </div>
            </div>
        `;
    }

    handleKeyDown(event) {
        if (event.key === 'Enter' && !event.shiftKey) {
            event.preventDefault();
            this.handleSend();
        }
    }

    handleSend() {
        const input = document.getElementById('chat-input-field');
        if (input && input.value.trim()) {
            this.sendMessage(input.value.trim());
            input.value = '';
        }
    }

    handleSearch(event) {
        const query = event.target.value;
        if (query) {
            const results = this.searchMessages(query);
            document.querySelectorAll('.chat-message').forEach(el => {
                const id = parseInt(el.dataset.id);
                el.style.display = results.some(r => r.id === id) ? 'block' : 'none';
            });
        } else {
            document.querySelectorAll('.chat-message').forEach(el => {
                el.style.display = 'block';
            });
        }
    }
}

const advancedChat = new AdvancedChatInterface();
