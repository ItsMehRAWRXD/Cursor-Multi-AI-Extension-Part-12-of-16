class QuickOpen {
    constructor(ide) {
        this.ide = ide;
        this.recentFiles = [];
        this.fileIndex = new Map();
    }

    initialize() {
        this.setupShortcut();
        this.createDialog();
        this.indexFiles();
    }

    setupShortcut() {
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'p') {
                e.preventDefault();
                this.show();
            }
        });
    }

    createDialog() {
        const dialog = document.createElement('div');
        dialog.id = 'quick-open';
        dialog.className = 'quick-open hidden';
        dialog.innerHTML = `
            <input type="text" id="quick-open-input" placeholder="Type to search files...">
            <div id="quick-open-results"></div>
        `;
        document.body.appendChild(dialog);

        const input = document.getElementById('quick-open-input');
        input.addEventListener('input', (e) => this.search(e.target.value));
        input.addEventListener('keydown', (e) => this.handleKeydown(e));
        
        dialog.addEventListener('click', (e) => {
            if (e.target === dialog) this.hide();
        });
    }

    async indexFiles() {
        const response = await fetch('/api/files');
        const data = await response.json();
        this.buildIndex(data.files, '');
    }

    buildIndex(files, prefix) {
        files.forEach(file => {
            const path = prefix ? `${prefix}/${file.name}` : file.name;
            if (file.type === 'file') {
                this.fileIndex.set(path, file);
            } else if (file.children) {
                this.buildIndex(file.children, path);
            }
        });
    }

    search(query) {
        if (!query) {
            this.showRecent();
            return;
        }

        const results = Array.from(this.fileIndex.keys())
            .filter(path => path.toLowerCase().includes(query.toLowerCase()))
            .slice(0, 10);

        this.renderResults(results);
    }

    showRecent() {
        this.renderResults(this.recentFiles.slice(0, 10));
    }

    renderResults(results) {
        const container = document.getElementById('quick-open-results');
        container.innerHTML = results.map((path, i) => `
            <div class="quick-open-item ${i === 0 ? 'selected' : ''}" data-path="${path}">
                ${path}
            </div>
        `).join('');

        container.querySelectorAll('.quick-open-item').forEach(item => {
            item.addEventListener('click', () => this.openFile(item.dataset.path));
        });
    }

    handleKeydown(e) {
        const results = document.getElementById('quick-open-results');
        const selected = results.querySelector('.selected');

        if (e.key === 'ArrowDown') {
            e.preventDefault();
            const next = selected?.nextElementSibling;
            if (next) {
                selected.classList.remove('selected');
                next.classList.add('selected');
            }
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            const prev = selected?.previousElementSibling;
            if (prev) {
                selected.classList.remove('selected');
                prev.classList.add('selected');
            }
        } else if (e.key === 'Enter') {
            e.preventDefault();
            if (selected) this.openFile(selected.dataset.path);
        } else if (e.key === 'Escape') {
            this.hide();
        }
    }

    async openFile(path) {
        this.addToRecent(path);
        await this.ide.openFile(path);
        this.hide();
    }

    addToRecent(path) {
        this.recentFiles = [path, ...this.recentFiles.filter(p => p !== path)].slice(0, 20);
    }

    show() {
        const dialog = document.getElementById('quick-open');
        dialog.classList.remove('hidden');
        document.getElementById('quick-open-input').focus();
    }

    hide() {
        const dialog = document.getElementById('quick-open');
        dialog.classList.add('hidden');
        document.getElementById('quick-open-input').value = '';
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = QuickOpen;
}
