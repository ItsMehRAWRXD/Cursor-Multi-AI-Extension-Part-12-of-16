class CloudWatchManager {
    constructor() {
        this.logGroups = [];
        this.activeStream = null;
    }

    async listLogGroups() {
        const response = await fetch('/api/aws/cloudwatch/log-groups');
        const data = await response.json();
        this.logGroups = data.logGroups || [];
        return this.logGroups;
    }

    async listLogStreams(logGroupName) {
        const response = await fetch(`/api/aws/cloudwatch/log-streams?logGroup=${encodeURIComponent(logGroupName)}`);
        return response.json();
    }

    async getLogs(logGroupName, logStreamName, limit = 100) {
        const response = await fetch(`/api/aws/cloudwatch/logs?logGroup=${encodeURIComponent(logGroupName)}&logStream=${encodeURIComponent(logStreamName)}&limit=${limit}`);
        return response.json();
    }

    async tailLogs(logGroupName, logStreamName, callback) {
        this.activeStream = { logGroupName, logStreamName };
        const ws = new WebSocket(`ws://localhost:3000/ws/cloudwatch/tail?logGroup=${encodeURIComponent(logGroupName)}&logStream=${encodeURIComponent(logStreamName)}`);
        
        ws.onmessage = (event) => {
            const log = JSON.parse(event.data);
            callback(log);
        };

        return ws;
    }

    async getMetrics(namespace, metricName, dimensions = {}) {
        const response = await fetch('/api/aws/cloudwatch/metrics', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ namespace, metricName, dimensions })
        });
        return response.json();
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = CloudWatchManager;
}
