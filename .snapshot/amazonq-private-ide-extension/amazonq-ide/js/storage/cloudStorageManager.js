class CloudStorageManager {
    constructor() {
        this.providers = new Map();
        this.activeConnections = new Map();
        this.syncQueue = [];
    }

    registerProvider(name, provider) {
        this.providers.set(name, provider);
    }

    async connectProvider(providerName, credentials) {
        const provider = this.providers.get(providerName);
        if (!provider) throw new Error(`Provider ${providerName} not supported`);
        
        const connection = await provider.authenticate(credentials);
        this.activeConnections.set(providerName, connection);
        
        return {
            success: true,
            provider: providerName,
            user: connection.userInfo,
            quota: connection.quota
        };
    }

    async syncWorkspace(providerName, workspacePath, options = {}) {
        const provider = this.providers.get(providerName);
        const connection = this.activeConnections.get(providerName);
        
        if (!connection) throw new Error(`Not connected to ${providerName}`);
        
        return await provider.syncWorkspace(workspacePath, {
            direction: options.direction || 'bidirectional',
            excludePatterns: options.excludePatterns || ['.git', 'node_modules'],
            compression: options.compression || true
        });
    }

    async downloadFromUrl(url, targetPath, options = {}) {
        const urlInfo = this.parseCloudUrl(url);
        
        if (urlInfo.provider) {
            const provider = this.providers.get(urlInfo.provider);
            return await provider.downloadFromShare(url, targetPath, options);
        } else {
            return await this.downloadFromDirectUrl(url, targetPath, options);
        }
    }

    parseCloudUrl(url) {
        const patterns = {
            dropbox: /dropbox\.com\/s\/([a-zA-Z0-9]+)/,
            googledrive: /drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/,
            github: /github\.com\/([^\/]+)\/([^\/]+)\/archive/
        };

        for (const [provider, pattern] of Object.entries(patterns)) {
            if (pattern.test(url)) {
                return { provider, url };
            }
        }

        return { provider: null, url };
    }

    async downloadFromDirectUrl(url, targetPath, options) {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`Download failed: ${response.statusText}`);
        
        const content = await response.arrayBuffer();
        const fs = require('fs').promises;
        await fs.writeFile(targetPath, Buffer.from(content));
        
        return { success: true, path: targetPath, size: content.byteLength };
    }

    getConnectionStatus(providerName) {
        return this.activeConnections.has(providerName);
    }

    disconnectProvider(providerName) {
        this.activeConnections.delete(providerName);
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = CloudStorageManager;
}
