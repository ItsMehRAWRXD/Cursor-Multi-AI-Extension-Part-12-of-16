class ContextManager {
    constructor() {
        this.openFiles = new Map();
        this.recentEdits = [];
        this.maxRecentEdits = 50;
    }

    addFile(path, content) {
        this.openFiles.set(path, {
            content,
            lastModified: Date.now(),
            language: this.detectLanguage(path)
        });
    }

    updateFile(path, content) {
        if (this.openFiles.has(path)) {
            this.openFiles.get(path).content = content;
            this.openFiles.get(path).lastModified = Date.now();
        }
    }

    trackEdit(path, change) {
        this.recentEdits.push({
            path,
            change,
            timestamp: Date.now()
        });
        if (this.recentEdits.length > this.maxRecentEdits) {
            this.recentEdits.shift();
        }
    }

    getContext(currentFile) {
        const context = {
            currentFile: this.openFiles.get(currentFile),
            relatedFiles: this.findRelatedFiles(currentFile),
            recentEdits: this.recentEdits.slice(-10)
        };
        return context;
    }

    findRelatedFiles(path) {
        const related = [];
        const currentLang = this.detectLanguage(path);
        
        for (const [filePath, file] of this.openFiles) {
            if (filePath !== path && file.language === currentLang) {
                related.push({ path: filePath, content: file.content });
            }
        }
        return related.slice(0, 5);
    }

    detectLanguage(path) {
        const ext = path.split('.').pop();
        const langMap = {
            js: 'javascript', ts: 'typescript', py: 'python',
            java: 'java', cpp: 'cpp', c: 'c', go: 'go',
            rb: 'ruby', php: 'php', cs: 'csharp'
        };
        return langMap[ext] || 'text';
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = ContextManager;
}
