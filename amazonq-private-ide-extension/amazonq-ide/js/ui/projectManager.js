class ProjectManager {
    constructor() {
        this.projects = [];
        this.currentProject = null;
        this.apiEndpoint = 'http://localhost:3000/api/projects';
        this.loadProjects();
    }

    async loadProjects() {
        try {
            const response = await fetch(this.apiEndpoint);
            const data = await response.json();
            this.projects = data.projects;
            this.render();
        } catch (error) {
            console.error('Failed to load projects:', error);
        }
    }

    async createProject(name, path, type) {
        try {
            const response = await fetch(this.apiEndpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, path, type })
            });
            const data = await response.json();
            if (data.success) {
                this.projects.push(data.project);
                this.render();
                return data.project;
            }
        } catch (error) {
            console.error('Failed to create project:', error);
        }
    }

    async deleteProject(id) {
        try {
            const response = await fetch(`${this.apiEndpoint}/${id}`, {
                method: 'DELETE'
            });
            const data = await response.json();
            if (data.success) {
                this.projects = this.projects.filter(p => p.id !== id);
                if (this.currentProject?.id === id) {
                    this.currentProject = null;
                }
                this.render();
            }
        } catch (error) {
            console.error('Failed to delete project:', error);
        }
    }

    async openProject(id) {
        try {
            const response = await fetch(`${this.apiEndpoint}/${id}`);
            const project = await response.json();
            this.currentProject = project;
            this.render();
            return project;
        } catch (error) {
            console.error('Failed to open project:', error);
        }
    }

    showCreateDialog() {
        const dialog = document.getElementById('project-dialog');
        if (dialog) {
            dialog.style.display = 'block';
        }
    }

    hideCreateDialog() {
        const dialog = document.getElementById('project-dialog');
        if (dialog) {
            dialog.style.display = 'none';
        }
    }

    handleCreate() {
        const name = document.getElementById('project-name').value;
        const path = document.getElementById('project-path').value;
        const type = document.getElementById('project-type').value;
        
        if (name && path && type) {
            this.createProject(name, path, type);
            this.hideCreateDialog();
            document.getElementById('project-name').value = '';
            document.getElementById('project-path').value = '';
        }
    }

    render() {
        const container = document.getElementById('project-list');
        if (!container) return;

        container.innerHTML = this.projects.map(project => `
            <div class="project-item ${this.currentProject?.id === project.id ? 'active' : ''}" data-id="${project.id}">
                <div class="project-info" onclick="projectManager.openProject('${project.id}')">
                    <div class="project-name">${project.name}</div>
                    <div class="project-path">${project.path}</div>
                    <div class="project-meta">
                        <span class="project-type">${project.type}</span>
                        <span class="project-date">${new Date(project.created).toLocaleDateString()}</span>
                    </div>
                </div>
                <button class="project-delete" onclick="projectManager.deleteProject('${project.id}')">Delete</button>
            </div>
        `).join('');
    }

    renderUI() {
        return `
            <div class="project-manager">
                <div class="project-header">
                    <h3>Projects</h3>
                    <button onclick="projectManager.showCreateDialog()">New Project</button>
                </div>
                <div id="project-list" class="project-list"></div>
                <div id="project-dialog" class="project-dialog" style="display:none;">
                    <div class="dialog-content">
                        <h3>Create New Project</h3>
                        <input type="text" id="project-name" placeholder="Project Name">
                        <input type="text" id="project-path" placeholder="Project Path">
                        <select id="project-type">
                            <option value="node">Node.js</option>
                            <option value="python">Python</option>
                            <option value="react">React</option>
                            <option value="vue">Vue</option>
                            <option value="angular">Angular</option>
                            <option value="aws">AWS</option>
                        </select>
                        <div class="dialog-actions">
                            <button onclick="projectManager.handleCreate()">Create</button>
                            <button onclick="projectManager.hideCreateDialog()">Cancel</button>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }
}

const projectManager = new ProjectManager();
