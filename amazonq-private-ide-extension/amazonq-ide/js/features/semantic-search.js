class SemanticSearch {
    constructor(ide) {
        this.ide = ide;
        this.index = [];
        this.initialize();
    }

    initialize() {
        document.addEventListener('keydown', (e) => {
            if (e.ctrlKey && e.shiftKey && e.key === 'F') {
                e.preventDefault();
                this.showSearchPanel();
            }
        });
    }

    async indexFiles(files) {
        this.index = [];
        files.forEach(file => {
            if (file.type === 'file') {
                this.index.push({
                    path: file.path,
                    name: file.name,
                    content: file.content || ''
                });
            }
        });
    }

    search(query) {
        const results = [];
        const lowerQuery = query.toLowerCase();
        
        this.index.forEach(file => {
            const score = this.calculateRelevance(file, lowerQuery);
            if (score > 0) {
                results.push({ ...file, score });
            }
        });
        
        return results.sort((a, b) => b.score - a.score);
    }

    calculateRelevance(file, query) {
        let score = 0;
        
        if (file.name.toLowerCase().includes(query)) score += 10;
        if (file.path.toLowerCase().includes(query)) score += 5;
        if (file.content.toLowerCase().includes(query)) score += 1;
        
        return score;
    }

    showSearchPanel() {
        const panel = document.createElement('div');
        panel.className = 'search-panel';
        panel.innerHTML = `
            <div class="search-content">
                <input type="text" id="semantic-search-input" placeholder="Search files...">
                <div id="search-results"></div>
                <button class="close-search">Close</button>
            </div>
        `;
        
        document.body.appendChild(panel);
        
        const input = panel.querySelector('#semantic-search-input');
        const resultsDiv = panel.querySelector('#search-results');
        
        input.addEventListener('input', (e) => {
            const results = this.search(e.target.value);
            resultsDiv.innerHTML = results.map(r => `
                <div class="search-result" data-path="${r.path}">
                    <span>${r.name}</span>
                    <span>${r.path}</span>
                </div>
            `).join('');
            
            resultsDiv.querySelectorAll('.search-result').forEach(el => {
                el.addEventListener('click', () => {
                    this.ide.fileManager.openFile({ path: el.dataset.path });
                    panel.remove();
                });
            });
        });
        
        panel.querySelector('.close-search').addEventListener('click', () => {
            panel.remove();
        });
        
        input.focus();
    }
}
