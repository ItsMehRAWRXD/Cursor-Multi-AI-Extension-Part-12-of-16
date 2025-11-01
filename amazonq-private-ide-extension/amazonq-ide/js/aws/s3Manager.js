class S3Manager {
    constructor() {
        this.buckets = [];
        this.currentBucket = null;
    }

    async listBuckets() {
        const response = await fetch('/api/aws/s3/buckets');
        const data = await response.json();
        this.buckets = data.buckets || [];
        return this.buckets;
    }

    async listFiles(bucket, prefix = '') {
        const response = await fetch(`/api/aws/s3/list?bucket=${bucket}&prefix=${prefix}`);
        return response.json();
    }

    async uploadFile(bucket, key, content, metadata = {}) {
        const response = await fetch('/api/aws/s3/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ bucket, key, content, metadata })
        });
        return response.json();
    }

    async downloadFile(bucket, key) {
        const response = await fetch(`/api/aws/s3/download?bucket=${bucket}&key=${key}`);
        return response.json();
    }

    async deleteFile(bucket, key) {
        const response = await fetch('/api/aws/s3/delete', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ bucket, key })
        });
        return response.json();
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = S3Manager;
}
