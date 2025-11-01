class Linter {
    constructor(ide) {
        this.ide = ide;
        this.issues = [];
    }

    async lint(file) {
        console.log('Linting:', file);
        this.issues = [];
        return { issues: this.issues };
    }

    async lintAll() {
        console.log('Linting all files...');
        return { issues: this.issues };
    }

    async fix(file) {
        console.log('Auto-fixing:', file);
        return { fixed: 0 };
    }

    getIssues() {
        return this.issues;
    }
}

module.exports = Linter;
