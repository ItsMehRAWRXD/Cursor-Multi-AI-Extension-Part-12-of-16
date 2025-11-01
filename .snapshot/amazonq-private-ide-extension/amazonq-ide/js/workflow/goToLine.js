class GoToLine {
    constructor(ide) {
        this.ide = ide;
    }

    initialize() {
        this.setupShortcut();
        this.createDialog();
    }

    setupShortcut() {
        document.addEventListener('keydown', (e) => {
            if ((e.ctrlKey || e.metaKey) && e.key === 'g') {
                e.preventDefault();
                this.show();
            }
        });
    }

    createDialog() {
        const dialog = document.createElement('div');
        dialog.id = 'goto-line';
        dialog.className = 'goto-line hidden';
        dialog.innerHTML = `
            <input type="number" id="goto-line-input" placeholder="Line number...">
        `;
        document.body.appendChild(dialog);

        const input = document.getElementById('goto-line-input');
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                this.goToLine(parseInt(input.value));
            } else if (e.key === 'Escape') {
                this.hide();
            }
        });

        dialog.addEventListener('click', (e) => {
            if (e.target === dialog) this.hide();
        });
    }

    goToLine(line) {
        if (line && this.ide.editorManager) {
            this.ide.goToLine(line);
        }
        this.hide();
    }

    show() {
        const dialog = document.getElementById('goto-line');
        const editor = this.ide.editorManager?.getActiveEditor();
        if (!editor) return;

        const position = editor.getPosition();
        const input = document.getElementById('goto-line-input');
        
        dialog.classList.remove('hidden');
        input.value = position.lineNumber;
        input.select();
        input.focus();
    }

    hide() {
        const dialog = document.getElementById('goto-line');
        dialog.classList.add('hidden');
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = GoToLine;
}
