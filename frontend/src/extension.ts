// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';
import { analyzeCode } from './backendCommunication';

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {

    // Use the console to output diagnostic information (console.log) and errors (console.error)
    // This line of code will only be executed once when your extension is activated
    console.log('Congratulations, your extension "hello-world-lint" is now active!');

    // Defining a text decoration style
    let decoration = vscode.window.createTextEditorDecorationType({
        borderWidth: '1px',
        borderStyle: 'solid',
        overviewRulerColor: 'red',
        overviewRulerLane: vscode.OverviewRulerLane.Right,
        light: {
            borderColor: 'red'
        },
        dark: {
            borderColor: 'red'
        }
    });

    // Updates decoration on the error code. For now this is whatever is matching regEx. To be updated 
    async function updateDecorations() {
        const activeEditor = vscode.window.activeTextEditor;
        if (!activeEditor) {
            return;
        }

        // const regEx = /class/g;
        // const text = activeEditor.document.getText();
        // const errorDecorations: vscode.DecorationOptions[] = [];
        // let match;
        // while (match = regEx.exec(text)) {
        //     const startPos = activeEditor.document.positionAt(match.index);
        //     const endPos = activeEditor.document.positionAt(match.index + match[0].length);
        //     const decoration = { range: new vscode.Range(startPos, endPos), hoverMessage: 'Error Found' };
        //     errorDecorations.push(decoration);
        // }

        const code = activeEditor.document.getText();
        // console.log(code);

        // const vulnerabilities = await analyzeCode(code);

        // const errorDecorations: vscode.DecorationOptions[] = vulnerabilities.map(vuln => {
        //     const startPos = new vscode.Position(vuln.line_num - 1, 0);
        //     const endPos = new vscode.Position(vuln.line_num - 1, activeEditor.document.lineAt(vuln.line_num - 1).range.end.character);
        //     return {
        //         range: new vscode.Range(startPos, endPos),
        //         hoverMessage: `Vulnerability: ${vuln.cwe_id}`
        //     };
        // });
        // activeEditor.setDecorations(decoration, errorDecorations);

        try {
            const vulnerabilities = await analyzeCode(code);
            const errorDecorations = vulnerabilities.map(vuln => {
                const startPos = new vscode.Position(vuln.line_num - 1, 0);
                const endPos = new vscode.Position(vuln.line_num - 1, activeEditor.document.lineAt(vuln.line_num - 1).range.end.character);
                return {
                    range: new vscode.Range(startPos, endPos),
                    hoverMessage: `Vulnerability: ${vuln.cwe_id}`
                };
            });
            activeEditor.setDecorations(decoration, errorDecorations);
        } catch (error) {
            console.error('Failed to analyze code:', error);
        }
    }


    // Updates decoration when active editor changes
    vscode.window.onDidChangeActiveTextEditor(editor => {
        if (editor) {
            updateDecorations();
        }
    }, null, context.subscriptions);

    // Updates decoration when the document changes
    vscode.workspace.onDidChangeTextDocument(event => {
        if (vscode.window.activeTextEditor && event.document === vscode.window.activeTextEditor.document) {
            updateDecorations();
        }
    }, null, context.subscriptions);

    // Updates decorations on initial extension activation
    if (vscode.window.activeTextEditor) {
        updateDecorations();
    }
}

// This method is called when your extension is deactivated
export function deactivate() { }
