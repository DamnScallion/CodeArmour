// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from "vscode";
import { analyzeCode } from "./backendCommunication";
import { VulnerabilitiesPanel } from "./vulnerabilitiesPanel";

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {
  // Use the console to output diagnostic information (console.log) and errors (console.error)
  // This line of code will only be executed once when your extension is activated
  console.log(
    'Congratulations, your extension "hello-world-lint" is now active!',
  );

  // Defining a text decoration style
  let decoration = vscode.window.createTextEditorDecorationType({
    borderWidth: "1px",
    borderStyle: "solid",
    overviewRulerColor: "red",
    overviewRulerLane: vscode.OverviewRulerLane.Right,
    light: {
      borderColor: "red",
    },
    dark: {
      borderColor: "red",
    },
  });

  context.subscriptions.push(
    vscode.commands.registerCommand("extension.showVulnerabilities", () => {
      VulnerabilitiesPanel.createOrShow(context.extensionUri);
    }),
  );

  // Updates decoration on the error code. For now this is whatever is matching regEx. To be updated
  async function updateDecorations() {
    const activeEditor = vscode.window.activeTextEditor;
    if (!activeEditor) {
      return;
    }

    const code = activeEditor.document.getText();

    try {
      const vulnerabilities = await analyzeCode(code);
      console.log(vulnerabilities);
      const line_numbers = vulnerabilities.map(
        (vulnerability) => vulnerability[0],
      );
      const errorDecorations: vscode.DecorationOptions[] = [];
      console.log(line_numbers);
      line_numbers.forEach((line) => {
        const lineLength = activeEditor.document.lineAt(line).text.length;
        const range = new vscode.Range(line, 0, line, lineLength);
        const decoration = { range, hoverMessage: "Error Found" };
        errorDecorations.push(decoration);
      });
      activeEditor.setDecorations(decoration, errorDecorations);
    } catch (error) {
      console.error("Failed to analyze code:", error);
    }
  }

  // Updates decoration when active editor changes
  vscode.window.onDidChangeActiveTextEditor(
    (editor) => {
      if (editor) {
        updateDecorations();
      }
    },
    null,
    context.subscriptions,
  );

  // Updates decoration when the document changes
  vscode.workspace.onDidChangeTextDocument(
    (event) => {
      if (
        vscode.window.activeTextEditor &&
        event.document === vscode.window.activeTextEditor.document
      ) {
        updateDecorations();
      }
    },
    null,
    context.subscriptions,
  );

  // Updates decorations on initial extension activation
  if (vscode.window.activeTextEditor) {
    updateDecorations();
  }
}

// This method is called when your extension is deactivated
export function deactivate() {}
