/**
 * AWS Resource Dependency Mapper - Hidden Power Feature
 * Visualize and analyze AWS resource dependencies in real-time
 */

class AWSDependencyMapper {
    constructor(ide) {
        this.ide = ide;
        this.dependencyGraph = new Map();
        this.resourceRegistry = new Map();
        this.dependencyCache = new Map();
        this.visualizationContainer = null;
        this.analysisResults = {
            circularDependencies: [],
            orphanedResources: [],
            highCoupling: [],
            optimizationSuggestions: []
        };
        
        this.awsServicePatterns = {
            'Lambda': {
                triggers: ['API Gateway', 'S3', 'DynamoDB', 'SNS', 'SQS', 'EventBridge'],
                dependencies: ['IAM', 'VPC', 'CloudWatch'],
                patterns: [/lambda/i, /serverless/i, /handler/i]
            },
            'S3': {
                triggers: ['Lambda', 'CloudFront'],
                dependencies: ['IAM', 'CloudTrail'],
                patterns: [/s3/i, /bucket/i, /storage/i]
            },
            'DynamoDB': {
                triggers: ['Lambda', 'API Gateway'],
                dependencies: ['IAM', 'CloudWatch'],
                patterns: [/dynamodb/i, /dynamo/i, /table/i]
            },
            'API Gateway': {
                triggers: ['Lambda', 'CloudFront'],
                dependencies: ['IAM', 'CloudWatch', 'Lambda'],
                patterns: [/apigateway/i, /api\s+gateway/i, /rest\s+api/i]
            },
            'CloudFormation': {
                triggers: [],
                dependencies: ['IAM', 'CloudWatch'],
                patterns: [/cloudformation/i, /cfn/i, /stack/i]
            },
            'IAM': {
                triggers: [],
                dependencies: [],
                patterns: [/iam/i, /role/i, /policy/i, /permission/i]
            },
            'VPC': {
                triggers: ['Lambda', 'EC2'],
                dependencies: ['IAM', 'CloudWatch'],
                patterns: [/vpc/i, /subnet/i, /security\s+group/i]
            },
            'CloudWatch': {
                triggers: ['Lambda', 'S3', 'DynamoDB'],
                dependencies: ['IAM'],
                patterns: [/cloudwatch/i, /log/i, /metric/i, /alarm/i]
            },
            'EventBridge': {
                triggers: ['Lambda', 'SNS'],
                dependencies: ['IAM'],
                patterns: [/eventbridge/i, /event\s+bridge/i, /event/i]
            },
            'Step Functions': {
                triggers: ['Lambda', 'API Gateway'],
                dependencies: ['IAM', 'CloudWatch'],
                patterns: [/step\s+functions/i, /stepfunctions/i, /workflow/i]
            },
            'SQS': {
                triggers: ['Lambda', 'SNS'],
                dependencies: ['IAM'],
                patterns: [/sqs/i, /queue/i, /message/i]
            },
            'SNS': {
                triggers: ['Lambda', 'SQS'],
                dependencies: ['IAM'],
                patterns: [/sns/i, /notification/i, /topic/i]
            },
            'RDS': {
                triggers: ['Lambda', 'EC2'],
                dependencies: ['VPC', 'IAM', 'CloudWatch'],
                patterns: [/rds/i, /database/i, /mysql/i, /postgres/i]
            },
            'EC2': {
                triggers: ['Lambda', 'Application Load Balancer'],
                dependencies: ['VPC', 'IAM', 'CloudWatch'],
                patterns: [/ec2/i, /instance/i, /ami/i]
            },
            'CloudFront': {
                triggers: ['S3', 'API Gateway'],
                dependencies: ['IAM'],
                patterns: [/cloudfront/i, /cdn/i, /distribution/i]
            }
        };
        
        this.initialize();
    }

    initialize() {
        console.log('AWS Dependency Mapper initialized - Hidden power feature activated');
        this.setupVisualizationInterface();
        this.startAnalysis();
        this.setupEventListeners();
    }

    setupVisualizationInterface() {
        // Create dependency visualization panel
        const panel = document.createElement('div');
        panel.id = 'aws-dependency-panel';
        panel.className = 'aws-dependency-panel hidden';
        
        panel.innerHTML = `
            <div class="dependency-header">
                <h3>AWS Resource Dependency Mapper</h3>
                <button class="close-dependency-mapper"><i class="fas fa-times"></i></button>
            </div>
            <div class="dependency-controls">
                <div class="control-group">
                    <button class="control-btn" id="analyze-dependencies">
                        <i class="fas fa-search"></i> Analyze
                    </button>
                    <button class="control-btn" id="visualize-dependencies">
                        <i class="fas fa-project-diagram"></i> Visualize
                    </button>
                    <button class="control-btn" id="export-dependencies">
                        <i class="fas fa-download"></i> Export
                    </button>
                </div>
                <div class="control-group">
                    <select id="dependency-filter">
                        <option value="all">All Resources</option>
                        <option value="high-coupling">High Coupling</option>
                        <option value="orphaned">Orphaned</option>
                        <option value="circular">Circular Dependencies</option>
                    </select>
                </div>
            </div>
            <div class="dependency-content">
                <div class="dependency-stats">
                    <div class="stat-item">
                        <span class="stat-label">Resources</span>
                        <span class="stat-value" id="resource-count">0</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">Dependencies</span>
                        <span class="stat-value" id="dependency-count">0</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">Circular</span>
                        <span class="stat-value" id="circular-count">0</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">Orphaned</span>
                        <span class="stat-value" id="orphaned-count">0</span>
                    </div>
                </div>
                <div class="dependency-visualization" id="dependency-visualization">
                    <!-- Visualization will be rendered here -->
                </div>
                <div class="dependency-analysis" id="dependency-analysis">
                    <!-- Analysis results will be shown here -->
                </div>
            </div>
        `;
        
        document.body.appendChild(panel);
        this.visualizationContainer = panel;
        this.setupDependencyEventListeners();
    }

    setupDependencyEventListeners() {
        const panel = this.visualizationContainer;
        
        // Close button
        panel.querySelector('.close-dependency-mapper').addEventListener('click', () => {
            this.hideDependencyMapper();
        });

        // Control buttons
        panel.querySelector('#analyze-dependencies').addEventListener('click', () => {
            this.analyzeDependencies();
        });

        panel.querySelector('#visualize-dependencies').addEventListener('click', () => {
            this.visualizeDependencies();
        });

        panel.querySelector('#export-dependencies').addEventListener('click', () => {
            this.exportDependencies();
        });

        // Filter dropdown
        panel.querySelector('#dependency-filter').addEventListener('change', (e) => {
            this.applyDependencyFilter(e.target.value);
        });
    }

    setupEventListeners() {
        // Listen for code changes to update dependencies
        if (this.ide.editor) {
            this.ide.editor.on('change', () => {
                this.scheduleDependencyUpdate();
            });
        }
    }

    startAnalysis() {
        // Initial analysis
        this.analyzeCurrentCode();
        
        // Set up periodic analysis
        setInterval(() => {
            this.analyzeCurrentCode();
        }, 30000); // Every 30 seconds
    }

    scheduleDependencyUpdate() {
        clearTimeout(this.analysisTimeout);
        this.analysisTimeout = setTimeout(() => {
            this.analyzeCurrentCode();
        }, 2000); // Debounce for 2 seconds
    }

    analyzeCurrentCode() {
        if (!this.ide.editor) return;
        
        const code = this.ide.editor.getValue();
        if (!code.trim()) return;
        
        const resources = this.extractAWSResources(code);
        this.updateResourceRegistry(resources);
        this.buildDependencyGraph(resources);
        this.analyzeDependencyPatterns();
        this.updateVisualization();
    }

    extractAWSResources(code) {
        const resources = [];
        const lines = code.split('\n');
        
        lines.forEach((line, lineNumber) => {
            Object.entries(this.awsServicePatterns).forEach(([service, config]) => {
                config.patterns.forEach(pattern => {
                    if (pattern.test(line)) {
                        const resource = {
                            service: service,
                            name: this.extractResourceName(line, service),
                            line: lineNumber + 1,
                            context: line.trim(),
                            dependencies: this.extractResourceDependencies(line, service),
                            type: this.determineResourceType(line, service)
                        };
                        
                        resources.push(resource);
                    }
                });
            });
        });
        
        return resources;
    }

    extractResourceName(line, service) {
        // Try to extract resource name from the line
        const patterns = {
            'Lambda': /function\s+(\w+)|lambda[:\s]+(\w+)/i,
            'S3': /bucket[:\s]+(\w+)|s3[:\s]+(\w+)/i,
            'DynamoDB': /table[:\s]+(\w+)|dynamodb[:\s]+(\w+)/i,
            'API Gateway': /api[:\s]+(\w+)|gateway[:\s]+(\w+)/i,
            'IAM': /role[:\s]+(\w+)|policy[:\s]+(\w+)/i
        };
        
        const pattern = patterns[service];
        if (pattern) {
            const match = line.match(pattern);
            if (match) {
                return match[1] || match[2] || `${service.toLowerCase()}-resource`;
            }
        }
        
        return `${service.toLowerCase()}-resource`;
    }

    extractResourceDependencies(line, service) {
        const dependencies = [];
        const serviceConfig = this.awsServicePatterns[service];
        
        if (serviceConfig.dependencies) {
            serviceConfig.dependencies.forEach(dep => {
                if (line.toLowerCase().includes(dep.toLowerCase())) {
                    dependencies.push(dep);
                }
            });
        }
        
        // Extract explicit dependencies from the code
        const explicitDeps = this.findExplicitDependencies(line);
        dependencies.push(...explicitDeps);
        
        return [...new Set(dependencies)]; // Remove duplicates
    }

    findExplicitDependencies(line) {
        const dependencies = [];
        
        // Look for common dependency patterns
        if (/require\s*\(['"]([^'"]+)['"]/.test(line)) {
            const match = line.match(/require\s*\(['"]([^'"]+)['"]/);
            if (match && match[1].includes('aws')) {
                dependencies.push(match[1]);
            }
        }
        
        if (/import.*from\s+['"]([^'"]+)['"]/.test(line)) {
            const match = line.match(/import.*from\s+['"]([^'"]+)['"]/);
            if (match && match[1].includes('aws')) {
                dependencies.push(match[1]);
            }
        }
        
        return dependencies;
    }

    determineResourceType(line, service) {
        // Determine if this is a definition, usage, or configuration
        if (/function|class|const|let|var/.test(line)) {
            return 'definition';
        } else if (/new\s+|create|instantiate/.test(line)) {
            return 'instantiation';
        } else if (/\.invoke|\.call|\.execute/.test(line)) {
            return 'usage';
        } else {
            return 'reference';
        }
    }

    updateResourceRegistry(resources) {
        resources.forEach(resource => {
            const key = `${resource.service}-${resource.name}`;
            if (!this.resourceRegistry.has(key)) {
                this.resourceRegistry.set(key, {
                    ...resource,
                    firstSeen: new Date().toISOString(),
                    usageCount: 0
                });
            } else {
                const existing = this.resourceRegistry.get(key);
                existing.usageCount++;
                existing.lastSeen = new Date().toISOString();
                existing.context = resource.context; // Update context
            }
        });
    }

    buildDependencyGraph(resources) {
        this.dependencyGraph.clear();
        
        resources.forEach(resource => {
            const key = `${resource.service}-${resource.name}`;
            const dependencies = [];
            
            // Add explicit dependencies
            resource.dependencies.forEach(dep => {
                dependencies.push({
                    service: dep,
                    type: 'explicit',
                    strength: 'strong'
                });
            });
            
            // Add inferred dependencies based on AWS service patterns
            const serviceConfig = this.awsServicePatterns[resource.service];
            if (serviceConfig.triggers) {
                serviceConfig.triggers.forEach(trigger => {
                    if (this.findServiceInCode(trigger)) {
                        dependencies.push({
                            service: trigger,
                            type: 'inferred',
                            strength: 'medium'
                        });
                    }
                });
            }
            
            this.dependencyGraph.set(key, {
                resource: resource,
                dependencies: dependencies,
                dependents: this.findDependents(key, resources)
            });
        });
    }

    findServiceInCode(serviceName) {
        if (!this.ide.editor) return false;
        
        const code = this.ide.editor.getValue();
        const servicePatterns = this.awsServicePatterns[serviceName];
        
        if (servicePatterns && servicePatterns.patterns) {
            return servicePatterns.patterns.some(pattern => pattern.test(code));
        }
        
        return false;
    }

    findDependents(resourceKey, resources) {
        const dependents = [];
        
        resources.forEach(resource => {
            if (resource.dependencies.includes(resourceKey.split('-')[0])) {
                dependents.push({
                    service: resource.service,
                    name: resource.name,
                    type: 'dependent'
                });
            }
        });
        
        return dependents;
    }

    analyzeDependencyPatterns() {
        this.analysisResults = {
            circularDependencies: this.findCircularDependencies(),
            orphanedResources: this.findOrphanedResources(),
            highCoupling: this.findHighCoupling(),
            optimizationSuggestions: this.generateOptimizationSuggestions()
        };
    }

    findCircularDependencies() {
        const circular = [];
        const visited = new Set();
        const recursionStack = new Set();
        
        const dfs = (node, path) => {
            if (recursionStack.has(node)) {
                // Found a cycle
                const cycleStart = path.indexOf(node);
                circular.push(path.slice(cycleStart));
                return;
            }
            
            if (visited.has(node)) return;
            
            visited.add(node);
            recursionStack.add(node);
            
            const nodeData = this.dependencyGraph.get(node);
            if (nodeData && nodeData.dependencies) {
                nodeData.dependencies.forEach(dep => {
                    dfs(dep.service, [...path, dep.service]);
                });
            }
            
            recursionStack.delete(node);
        };
        
        this.dependencyGraph.forEach((_, node) => {
            if (!visited.has(node)) {
                dfs(node, []);
            }
        });
        
        return circular;
    }

    findOrphanedResources() {
        const orphaned = [];
        
        this.dependencyGraph.forEach((nodeData, node) => {
            if (nodeData.dependencies.length === 0 && nodeData.dependents.length === 0) {
                orphaned.push({
                    resource: node,
                    reason: 'No dependencies or dependents found'
                });
            }
        });
        
        return orphaned;
    }

    findHighCoupling() {
        const highCoupling = [];
        
        this.dependencyGraph.forEach((nodeData, node) => {
            const totalConnections = nodeData.dependencies.length + nodeData.dependents.length;
            if (totalConnections > 5) { // Threshold for high coupling
                highCoupling.push({
                    resource: node,
                    connections: totalConnections,
                    dependencies: nodeData.dependencies.length,
                    dependents: nodeData.dependents.length
                });
            }
        });
        
        return highCoupling.sort((a, b) => b.connections - a.connections);
    }

    generateOptimizationSuggestions() {
        const suggestions = [];
        
        // Suggest consolidation for high coupling
        this.analysisResults.highCoupling.forEach(item => {
            suggestions.push({
                type: 'consolidation',
                resource: item.resource,
                suggestion: `Consider breaking down ${item.resource} - it has ${item.connections} connections`,
                impact: 'high',
                effort: 'medium'
            });
        });
        
        // Suggest cleanup for orphaned resources
        this.analysisResults.orphanedResources.forEach(item => {
            suggestions.push({
                type: 'cleanup',
                resource: item.resource,
                suggestion: `Remove or integrate ${item.resource} - it appears unused`,
                impact: 'low',
                effort: 'low'
            });
        });
        
        // Suggest resolution for circular dependencies
        this.analysisResults.circularDependencies.forEach(cycle => {
            suggestions.push({
                type: 'circular-dependency',
                resources: cycle,
                suggestion: `Break circular dependency: ${cycle.join(' -> ')}`,
                impact: 'high',
                effort: 'high'
            });
        });
        
        return suggestions;
    }

    analyzeDependencies() {
        this.analyzeCurrentCode();
        this.displayAnalysisResults();
    }

    displayAnalysisResults() {
        const container = document.getElementById('dependency-analysis');
        container.innerHTML = '';
        
        // Display circular dependencies
        if (this.analysisResults.circularDependencies.length > 0) {
            const circularSection = this.createAnalysisSection(
                'Circular Dependencies',
                this.analysisResults.circularDependencies,
                'circular'
            );
            container.appendChild(circularSection);
        }
        
        // Display orphaned resources
        if (this.analysisResults.orphanedResources.length > 0) {
            const orphanedSection = this.createAnalysisSection(
                'Orphaned Resources',
                this.analysisResults.orphanedResources,
                'orphaned'
            );
            container.appendChild(orphanedSection);
        }
        
        // Display high coupling
        if (this.analysisResults.highCoupling.length > 0) {
            const couplingSection = this.createAnalysisSection(
                'High Coupling',
                this.analysisResults.highCoupling,
                'coupling'
            );
            container.appendChild(couplingSection);
        }
        
        // Display optimization suggestions
        if (this.analysisResults.optimizationSuggestions.length > 0) {
            const suggestionsSection = this.createAnalysisSection(
                'Optimization Suggestions',
                this.analysisResults.optimizationSuggestions,
                'suggestions'
            );
            container.appendChild(suggestionsSection);
        }
    }

    createAnalysisSection(title, items, type) {
        const section = document.createElement('div');
        section.className = `analysis-section ${type}`;
        
        const header = document.createElement('h4');
        header.textContent = `${title} (${items.length})`;
        section.appendChild(header);
        
        items.forEach(item => {
            const itemElement = document.createElement('div');
            itemElement.className = 'analysis-item';
            
            if (type === 'circular') {
                itemElement.innerHTML = `
                    <div class="analysis-content">
                        <strong>Cycle detected:</strong> ${item.join(' → ')}
                    </div>
                `;
            } else if (type === 'orphaned') {
                itemElement.innerHTML = `
                    <div class="analysis-content">
                        <strong>Resource:</strong> ${item.resource}<br>
                        <small>${item.reason}</small>
                    </div>
                `;
            } else if (type === 'coupling') {
                itemElement.innerHTML = `
                    <div class="analysis-content">
                        <strong>Resource:</strong> ${item.resource}<br>
                        <small>Connections: ${item.connections}, Dependencies: ${item.dependencies}, Dependents: ${item.dependents}</small>
                    </div>
                `;
            } else if (type === 'suggestions') {
                itemElement.innerHTML = `
                    <div class="analysis-content">
                        <strong>${item.type.replace('-', ' ').toUpperCase()}:</strong> ${item.suggestion}<br>
                        <small>Impact: ${item.impact}, Effort: ${item.effort}</small>
                    </div>
                `;
            }
            
            section.appendChild(itemElement);
        });
        
        return section;
    }

    visualizeDependencies() {
        const container = document.getElementById('dependency-visualization');
        container.innerHTML = '';
        
        // Create a simple text-based visualization
        const visualization = document.createElement('div');
        visualization.className = 'dependency-graph';
        
        this.dependencyGraph.forEach((nodeData, node) => {
            const nodeElement = document.createElement('div');
            nodeElement.className = 'dependency-node';
            
            const resourceName = nodeData.resource.name;
            const service = nodeData.resource.service;
            
            nodeElement.innerHTML = `
                <div class="node-header">
                    <span class="service-badge ${service.toLowerCase()}">${service}</span>
                    <span class="resource-name">${resourceName}</span>
                </div>
                <div class="node-dependencies">
                    ${nodeData.dependencies.length > 0 ? 
                        `<div class="deps-label">Dependencies:</div>
                         <div class="deps-list">${nodeData.dependencies.map(dep => 
                             `<span class="dep-item ${dep.strength}">${dep.service}</span>`
                         ).join('')}</div>` : 
                        '<div class="no-deps">No dependencies</div>'
                    }
                </div>
                <div class="node-dependents">
                    ${nodeData.dependents.length > 0 ? 
                        `<div class="deps-label">Used by:</div>
                         <div class="deps-list">${nodeData.dependents.map(dep => 
                             `<span class="dep-item dependent">${dep.service}</span>`
                         ).join('')}</div>` : 
                        '<div class="no-deps">No dependents</div>'
                    }
                </div>
            `;
            
            visualization.appendChild(nodeElement);
        });
        
        container.appendChild(visualization);
    }

    applyDependencyFilter(filter) {
        const visualization = document.querySelector('.dependency-graph');
        if (!visualization) return;
        
        const nodes = visualization.querySelectorAll('.dependency-node');
        
        nodes.forEach(node => {
            let shouldShow = true;
            
            switch (filter) {
                case 'high-coupling':
                    const deps = node.querySelectorAll('.dep-item').length;
                    shouldShow = deps > 3;
                    break;
                    
                case 'orphaned':
                    const noDeps = node.querySelector('.no-deps');
                    shouldShow = noDeps && noDeps.textContent.includes('No dependencies') && 
                               node.querySelector('.no-deps:last-child').textContent.includes('No dependents');
                    break;
                    
                case 'circular':
                    // This would need more complex logic to detect circular dependencies in the visualization
                    shouldShow = true; // For now, show all
                    break;
                    
                case 'all':
                default:
                    shouldShow = true;
                    break;
            }
            
            node.style.display = shouldShow ? 'block' : 'none';
        });
    }

    updateVisualization() {
        this.updateStats();
        if (this.visualizationContainer && !this.visualizationContainer.classList.contains('hidden')) {
            this.visualizeDependencies();
        }
    }

    updateStats() {
        const resourceCount = this.resourceRegistry.size;
        const dependencyCount = Array.from(this.dependencyGraph.values())
            .reduce((sum, node) => sum + node.dependencies.length, 0);
        const circularCount = this.analysisResults.circularDependencies.length;
        const orphanedCount = this.analysisResults.orphanedResources.length;
        
        document.getElementById('resource-count').textContent = resourceCount;
        document.getElementById('dependency-count').textContent = dependencyCount;
        document.getElementById('circular-count').textContent = circularCount;
        document.getElementById('orphaned-count').textContent = orphanedCount;
    }

    exportDependencies() {
        const exportData = {
            timestamp: new Date().toISOString(),
            resources: Array.from(this.resourceRegistry.entries()).map(([key, resource]) => ({
                key: key,
                ...resource
            })),
            dependencies: Array.from(this.dependencyGraph.entries()).map(([key, node]) => ({
                resource: key,
                dependencies: node.dependencies,
                dependents: node.dependents
            })),
            analysis: this.analysisResults
        };
        
        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = `aws-dependencies-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.ide.showSuccess('Dependencies exported successfully');
    }

    toggleDependencyMapper() {
        const panel = document.getElementById('aws-dependency-panel');
        if (panel.classList.contains('hidden')) {
            this.showDependencyMapper();
        } else {
            this.hideDependencyMapper();
        }
    }

    showDependencyMapper() {
        const panel = document.getElementById('aws-dependency-panel');
        panel.classList.remove('hidden');
        
        // Perform initial analysis and visualization
        this.analyzeDependencies();
        this.visualizeDependencies();
    }

    hideDependencyMapper() {
        const panel = document.getElementById('aws-dependency-panel');
        panel.classList.add('hidden');
    }

    // Public API methods
    getDependencyGraph() {
        return this.dependencyGraph;
    }

    getResourceRegistry() {
        return this.resourceRegistry;
    }

    getAnalysisResults() {
        return this.analysisResults;
    }

    addResource(resource) {
        const key = `${resource.service}-${resource.name}`;
        this.resourceRegistry.set(key, {
            ...resource,
            firstSeen: new Date().toISOString(),
            usageCount: 1
        });
        this.analyzeCurrentCode();
    }

    removeResource(service, name) {
        const key = `${service}-${name}`;
        this.resourceRegistry.delete(key);
        this.dependencyGraph.delete(key);
        this.analyzeCurrentCode();
    }
}

// Export for use in main application
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AWSDependencyMapper;
}