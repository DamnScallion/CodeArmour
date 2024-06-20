// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from 'vscode';

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {

	// Use the console to output diagnostic information (console.log) and errors (console.error)
	// This line of code will only be executed once when your extension is activated
	console.log('Congratulations, your extension "hello-world-lint" is now active!');
    let activeEditor = vscode.window.activeTextEditor;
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

    function updateDecorations() {
        if (!activeEditor) {
            return;
        }
        
        const regEx = /class/g;
        const text = activeEditor.document.getText();
        const errorDecorations: vscode.DecorationOptions[] = [];
        let match;
        while (match = regEx.exec(text)) {
            const startPos = activeEditor.document.positionAt(match.index);
            const endPos = activeEditor.document.positionAt(match.index + match[0].length);
            const decoration = { range: new vscode.Range(startPos, endPos), hoverMessage: 'Error Found' };
            errorDecorations.push(decoration);
        }
        activeEditor.setDecorations(decoration, errorDecorations);
    }

    if (activeEditor) {
        updateDecorations();
    }

	updateDecorations();
	// The command has been defined in the package.json file
	// Now provide the implementation of the command with registerCommand
	// The commandId parameter must match the command field in package.json
	const disposable = vscode.commands.registerCommand('hello-world-lint.helloWorld', () => {
		// The code you place here will be executed every time your command is executed
		// Display a message box to the user
		vscode.window.showInformationMessage('Hello World from hello-world-lint!');
	});

	const highlight = vscode.commands.registerCommand('highlight', () => {
		vscode.window.showInformationMessage('HIGHLIGHTING STARTED...');
	});

	context.subscriptions.push(disposable);
}

// This method is called when your extension is deactivated
export function deactivate() {}
