class AWSExplorer {
    constructor() {
        this.apiBase = 'http://localhost:3000/api/aws';
    }

    async listS3Files(prefix = '') {
        const response = await fetch(`${this.apiBase}/s3/list?prefix=${prefix}`);
        return response.json();
    }

    async uploadToS3(key, content, metadata = {}) {
        const response = await fetch(`${this.apiBase}/s3/upload`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ key, content, metadata })
        });
        return response.json();
    }

    async downloadFromS3(key) {
        const response = await fetch(`${this.apiBase}/s3/download/${key}`);
        return response.json();
    }

    async generateCodeWithAI(prompt, context = '') {
        const response = await fetch(`${this.apiBase}/bedrock/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prompt, context })
        });
        return response.json();
    }

    async explainCode(code, language) {
        const response = await fetch(`${this.apiBase}/bedrock/explain`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code, language })
        });
        return response.json();
    }

    async optimizeCode(code, language) {
        const response = await fetch(`${this.apiBase}/bedrock/optimize`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ code, language })
        });
        return response.json();
    }

    async listLambdaFunctions() {
        const response = await fetch(`${this.apiBase}/lambda/list`);
        return response.json();
    }

    async invokeLambda(functionName, payload) {
        const response = await fetch(`${this.apiBase}/lambda/invoke`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ functionName, payload })
        });
        return response.json();
    }

    renderS3Browser() {
        return `
            <div class="aws-s3-browser">
                <div class="s3-toolbar">
                    <input type="text" id="s3-prefix" placeholder="Prefix filter...">
                    <button onclick="awsExplorer.refreshS3()">Refresh</button>
                    <button onclick="awsExplorer.showUploadDialog()">Upload</button>
                </div>
                <div id="s3-file-list" class="s3-file-list"></div>
            </div>
        `;
    }

    renderLambdaExplorer() {
        return `
            <div class="aws-lambda-explorer">
                <div class="lambda-toolbar">
                    <button onclick="awsExplorer.refreshLambda()">Refresh</button>
                </div>
                <div id="lambda-function-list" class="lambda-function-list"></div>
            </div>
        `;
    }

    async refreshS3() {
        const prefix = document.getElementById('s3-prefix')?.value || '';
        const result = await this.listS3Files(prefix);
        
        if (result.success) {
            const container = document.getElementById('s3-file-list');
            container.innerHTML = result.files.map(file => `
                <div class="s3-file-item">
                    <span class="file-key">${file.key}</span>
                    <span class="file-size">${this.formatSize(file.size)}</span>
                    <button onclick="awsExplorer.downloadFromS3('${file.key}')">Download</button>
                </div>
            `).join('');
        }
    }

    async refreshLambda() {
        const result = await this.listLambdaFunctions();
        
        if (result.success) {
            const container = document.getElementById('lambda-function-list');
            container.innerHTML = result.functions.map(fn => `
                <div class="lambda-function-item">
                    <span class="function-name">${fn.name}</span>
                    <span class="function-runtime">${fn.runtime}</span>
                    <button onclick="awsExplorer.showInvokeDialog('${fn.name}')">Invoke</button>
                </div>
            `).join('');
        }
    }

    formatSize(bytes) {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1048576) return (bytes / 1024).toFixed(1) + ' KB';
        return (bytes / 1048576).toFixed(1) + ' MB';
    }
}

const awsExplorer = new AWSExplorer();
