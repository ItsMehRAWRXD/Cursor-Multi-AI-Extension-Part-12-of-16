class RefactorTools {
    constructor(ide) {
        this.ide = ide;
    }

    async extractMethod(selection) {
        const methodName = prompt('Method name:');
        if (!methodName) return;

        const code = selection.text;
        const newMethod = `function ${methodName}() {\n\t${code}\n}\n\n`;
        const call = `${methodName}();`;

        const editor = this.ide.editorManager.getActiveEditor();
        editor.replaceSelection(call);
        editor.insertText(newMethod, { line: 0, ch: 0 });
    }

    async extractVariable(selection) {
        const varName = prompt('Variable name:');
        if (!varName) return;

        const code = selection.text;
        const declaration = `const ${varName} = ${code};\n`;

        const editor = this.ide.editorManager.getActiveEditor();
        editor.insertText(declaration, selection.start);
        editor.replaceSelection(varName);
    }

    async renameSymbol(oldName, newName) {
        const editor = this.ide.editorManager.getActiveEditor();
        const content = editor.getValue();
        const regex = new RegExp(`\\b${oldName}\\b`, 'g');
        const newContent = content.replace(regex, newName);
        editor.setValue(newContent);
    }

    async inlineVariable(varName) {
        const editor = this.ide.editorManager.getActiveEditor();
        const content = editor.getValue();
        
        const declRegex = new RegExp(`const\\s+${varName}\\s*=\\s*([^;]+);`, 'g');
        const match = declRegex.exec(content);
        if (!match) return;

        const value = match[1];
        const useRegex = new RegExp(`\\b${varName}\\b`, 'g');
        const newContent = content.replace(declRegex, '').replace(useRegex, value);
        editor.setValue(newContent);
    }

    async convertToArrowFunction(selection) {
        const code = selection.text;
        const funcRegex = /function\s+(\w+)?\s*\(([^)]*)\)\s*{([^}]*)}/;
        const match = funcRegex.exec(code);
        
        if (match) {
            const [, name, params, body] = match;
            const arrow = name 
                ? `const ${name} = (${params}) => {${body}};`
                : `(${params}) => {${body}}`;
            
            const editor = this.ide.editorManager.getActiveEditor();
            editor.replaceSelection(arrow);
        }
    }

    async addImport(moduleName, imports) {
        const editor = this.ide.editorManager.getActiveEditor();
        const importStatement = `import { ${imports.join(', ')} } from '${moduleName}';\n`;
        editor.insertText(importStatement, { line: 0, ch: 0 });
    }

    async organizeImports() {
        const editor = this.ide.editorManager.getActiveEditor();
        const content = editor.getValue();
        const lines = content.split('\n');
        
        const imports = [];
        const code = [];
        
        lines.forEach(line => {
            if (line.trim().startsWith('import ')) {
                imports.push(line);
            } else {
                code.push(line);
            }
        });
        
        imports.sort();
        const newContent = [...imports, '', ...code].join('\n');
        editor.setValue(newContent);
    }
}

if (typeof module !== 'undefined') module.exports = RefactorTools;
