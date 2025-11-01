class SmartClipboard {
    constructor(ide) {
        this.ide = ide;
        this.history = [];
        this.maxHistory = 50;
        this.initialize();
    }

    initialize() {
        document.addEventListener('copy', (e) => this.handleCopy(e));
        document.addEventListener('cut', (e) => this.handleCut(e));
    }

    handleCopy(e) {
        const text = window.getSelection().toString();
        if (text) {
            this.add(text);
        }
    }

    handleCut(e) {
        const text = window.getSelection().toString();
        if (text) {
            this.add(text);
        }
    }

    add(text) {
        this.history.unshift({
            text,
            timestamp: new Date(),
            language: this.detectLanguage(text)
        });
        
        if (this.history.length > this.maxHistory) {
            this.history.pop();
        }
    }

    detectLanguage(text) {
        if (text.includes('function') || text.includes('const')) return 'javascript';
        if (text.includes('def ') || text.includes('import ')) return 'python';
        return 'text';
    }

    showClipboardHistory() {
        const modal = document.createElement('div');
        modal.className = 'clipboard-modal';
        modal.innerHTML = `
            <div class="clipboard-content">
                <h3>Clipboard History</h3>
                <div class="clipboard-list">
                    ${this.history.map((item, i) => `
                        <div class="clipboard-item" data-index="${i}">
                            <span>${item.text.substring(0, 50)}...</span>
                            <span>${item.language}</span>
                        </div>
                    `).join('')}
                </div>
                <button class="close-clipboard">Close</button>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        modal.querySelector('.close-clipboard').addEventListener('click', () => {
            modal.remove();
        });
        
        modal.querySelectorAll('.clipboard-item').forEach(item => {
            item.addEventListener('click', () => {
                const index = parseInt(item.dataset.index);
                navigator.clipboard.writeText(this.history[index].text);
                modal.remove();
            });
        });
    }

    search(query) {
        return this.history.filter(item => 
            item.text.toLowerCase().includes(query.toLowerCase())
        );
    }

    clear() {
        this.history = [];
    }
}
