class ChatInterface {
    constructor(ide) {
        this.ide = ide;
        this.messages = [];
        this.initialize();
    }

    initialize() {
        this.setupEventListeners();
    }

    setupEventListeners() {
        const sendBtn = document.getElementById('ai-send');
        const input = document.getElementById('ai-input');
        
        if (sendBtn) {
            sendBtn.addEventListener('click', () => this.sendMessage());
        }
        
        if (input) {
            input.addEventListener('keypress', (e) => {
                if (e.key === 'Enter' && e.ctrlKey) {
                    this.sendMessage();
                }
            });
        }
    }

    async sendMessage() {
        const input = document.getElementById('ai-input');
        const message = input.value.trim();
        
        if (!message) return;
        
        input.value = '';
        this.addMessage('user', message);
        
        if (this.ide.amazonQ) {
            await this.ide.amazonQ.sendMessage(message);
        }
    }

    addMessage(sender, content) {
        this.messages.push({ sender, content, timestamp: new Date() });
        
        const container = document.getElementById('ai-messages');
        if (!container) return;
        
        const messageEl = document.createElement('div');
        messageEl.className = `ai-message ${sender}`;
        messageEl.innerHTML = `
            <div class="message-header">
                <span>${sender === 'user' ? 'You' : 'Amazon Q'}</span>
                <span>${new Date().toLocaleTimeString()}</span>
            </div>
            <div class="message-content">${this.formatContent(content)}</div>
        `;
        
        container.appendChild(messageEl);
        container.scrollTop = container.scrollHeight;
    }

    formatContent(content) {
        return content
            .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
            .replace(/`([^`]+)`/g, '<code>$1</code>')
            .replace(/\n/g, '<br>');
    }

    clearChat() {
        this.messages = [];
        const container = document.getElementById('ai-messages');
        if (container) {
            container.innerHTML = '';
        }
    }

    startNewChat() {
        this.clearChat();
        this.addMessage('system', 'New chat started. How can I help you?');
    }
}
