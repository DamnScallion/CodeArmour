// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from "vscode";
import * as path from 'path';
import { VulnerabilitiesPanel } from "./vulnerabilitiesPanel";
import { analyzeCode } from "./backendCommunication";
import { VulnerableFileType } from "./vulnerabilitiesPanel.models";

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {
  // Use the console to output diagnostic information (console.log) and errors (console.error)
  // This line of code will only be executed once when your extension is activated
  console.log(
    'Code Armour activated'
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

  async function findVulnerabilities(activeEditor: vscode.TextEditor): Promise<VulnerableFileType> {
    const code = activeEditor.document.getText();
    try {
      const vulnerabilities = await analyzeCode(code);
      const filePath = activeEditor.document.uri.fsPath;
      const workspaceFolder = vscode.workspace.getWorkspaceFolder(activeEditor.document.uri);
      if (!workspaceFolder) {
        return undefined;
      }
      const workspacePath = workspaceFolder.uri.fsPath;
      const relativePath = path.relative(workspacePath, filePath);
      return {name: relativePath, vulnerabilities}
    } catch (error) {
      console.error("Failed to analyze code:", error);
      return undefined;
    }
  }

  // Updates decoration on the error code. For now this is whatever is matching regEx. To be updated
  function updateDecorations(vulnerabilities: any[], activeEditor: vscode.TextEditor): void {
    const line_numbers = vulnerabilities.map(
      (vulnerability) => vulnerability[0],
    );

    const errorDecorations: vscode.DecorationOptions[] = [];
    line_numbers.forEach((line) => {
      const lineNumber = Number(line);
      const lineLength = activeEditor.document.lineAt(lineNumber).text.length;
      const range = new vscode.Range(lineNumber, 0, lineNumber, lineLength);
      const decoration = { range, hoverMessage: "Error Found" };
      errorDecorations.push(decoration);
    });
    activeEditor.setDecorations(decoration, errorDecorations);
  }

  // Updates decoration when active editor changes
  vscode.window.onDidChangeActiveTextEditor(
    async (editor) => {
      if (editor) {
        const vulnerableFile = await findVulnerabilities(editor);
        VulnerabilitiesPanel.updateVulnerableFile(vulnerableFile);
        if (vulnerableFile) {
          updateDecorations(vulnerableFile.vulnerabilities, editor);
        }
      }
    },
    null,
    context.subscriptions,
  );

  // Updates decoration when the document changes
  vscode.workspace.onDidChangeTextDocument(
    async (event) => {
      if (
        vscode.window.activeTextEditor &&
        event.document === vscode.window.activeTextEditor.document
      ) {
        const vulnerableFile = await findVulnerabilities(vscode.window.activeTextEditor);
        VulnerabilitiesPanel.updateVulnerableFile(vulnerableFile);
        if (vulnerableFile) {
          updateDecorations(vulnerableFile.vulnerabilities, vscode.window.activeTextEditor);
        }
      }
    },
    null,
    context.subscriptions,
  );

  // Updates decorations on initial extension activation
  if (vscode.window.activeTextEditor) {
    const activeEditor = vscode.window.activeTextEditor;
    findVulnerabilities(activeEditor).then(vulnerableFile => {
      if (vulnerableFile) {
        VulnerabilitiesPanel.updateVulnerableFile(vulnerableFile);
        updateDecorations(vulnerableFile.vulnerabilities, activeEditor);
      }
    });
  }
}

// This method is called when your extension is deactivated
export function deactivate() {}
