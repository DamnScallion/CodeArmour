// The module 'vscode' contains the VS Code extensibility API
// Import the module and reference it with the alias vscode in your code below
import * as vscode from "vscode";
import { VulnerabilitiesPanel } from "./vulnerabilitiesPanel";
import { VulnerableFileType } from "./vulnerabilitiesPanel.models";
import { DebugTypes, debugMessage } from "./VulDiagnostic.model";
import { VulDiagnostic } from "./VulDiagnostic";
import { Progress, ProgressStages, downloadEngine } from "./common";
import { promisify } from "util";
import { exec } from "child_process";

const execAsync = promisify(exec);

// modules
export const axios = require("axios");
export const fs = require("fs");
export const path = require("path");
export const fsa = require("fs/promises");
// const formdata = require('form-data');
export const extract = require("extract-zip");
export const parser = require("xml2js");

const parentDir = path.resolve(__dirname, "..");
export const progressEmitter = new Progress();
let statusBarItem: vscode.StatusBarItem;
let lock = false;
const TYPE_WAIT_DELAY = 1500;
export let cweXMLFile: string = path.join(
  __dirname,
  "..",
  "resources",
  "cwec_v4.8.xml",
);

// This method is called when your extension is activated
// Your extension is activated the very first time the command is executed
export function activate(context: vscode.ExtensionContext) {
  // Use the console to output diagnostic information (console.log) and errors (console.error)
  // This line of code will only be executed once when your extension is activated
  console.log("Code Armour activated");
  debugMessage(DebugTypes.info, "Code Armour activated");
  debugMessage(DebugTypes.info, __dirname);

  const diagnosticCollection =
    vscode.languages.createDiagnosticCollection("Code Armour");
  context.subscriptions.push(diagnosticCollection);

  let diagnosticsQueue: VulDiagnostic[] = [];

  progressEmitter.on("init", async (stage: ProgressStages) => {
    switch (stage) {
      case ProgressStages.extensionInitStart:
        // Download models and CWE list if not found

        if (!lock) {
          lock = true;

          let hasError = true;
          while (hasError) {
            await init()
              .then(() => {
                hasError = false;
              })
              .catch((err) => {
                debugMessage(DebugTypes.error, err);
                debugMessage(
                  DebugTypes.info,
                  "Error occured during initialisation. Retrying...",
                );
              });
          }
          lock = false;
        } else {
          debugMessage(
            DebugTypes.info,
            "Extension initialisation already in progress",
          );
        }
        progressEmitter.emit("init", ProgressStages.analysisStart);
        break;
      case ProgressStages.analysisStart:
        if (!lock) {
          if (vscode.window.activeTextEditor?.document) {
            // If there are duplicate requests, only show the result of the last request
            if (diagnosticsQueue.length > 0) {
              diagnosticsQueue.forEach((element) => {
                element.ignore = true;
              });
            }
            const vulDiagnostic = new VulDiagnostic(
              vscode.window.activeTextEditor?.document,
            );
            diagnosticsQueue.push(vulDiagnostic);

            await vulDiagnostic
              .analysisSequence(diagnosticCollection)
              .then(() => {
                diagnosticsQueue.forEach((item, index) => {
                  if (item === vulDiagnostic) {
                    diagnosticsQueue.splice(index, 1);
                  }
                });
              })
              .catch((err) => {
                debugMessage(DebugTypes.error, "Error occured during analysis");
                progressEmitter.emit("end", ProgressStages.error);
              });
          } else {
            debugMessage(DebugTypes.info, "No active text editor");
            progressEmitter.emit("end", ProgressStages.noDocument);
            break;
          }
        } else {
          debugMessage(DebugTypes.info, "Analysis already in progress");
        }
        break;
    }
  });

  // // Defining a text decoration style
  // let decoration = vscode.window.createTextEditorDecorationType({
  //   borderWidth: "1px",
  //   borderStyle: "solid",
  //   overviewRulerColor: "red",
  //   overviewRulerLane: vscode.OverviewRulerLane.Right,
  //   light: {
  //     borderColor: "red",
  //   },
  //   dark: {
  //     borderColor: "red",
  //   },
  // });

  context.subscriptions.push(
    vscode.commands.registerCommand("extension.showVulnerabilities", () => {
      VulnerabilitiesPanel.createOrShow(context.extensionUri);
    }),
  );

//   debugMessage(DebugTypes.info, `Context ${context.subscriptions}`);

  vscode.languages.registerHoverProvider('cpp', {
    provideHover(document, position, token) {
      const range = document.getWordRangeAtPosition(position);
      const word = document.getText(range);
      
      const markdownString = new vscode.MarkdownString(`[Open CodeArmour](command:extension.showVulnerabilities "Open CodeArmour")`);
      markdownString.isTrusted = true;
      
      return new vscode.Hover(markdownString, range);
    }
  });

  // async function findVulnerabilities(
  //   activeEditor: vscode.TextEditor,
  // ): Promise<VulnerableFileType> {
  //   const code = activeEditor.document.getText();
  //   try {
  //     const vulnerabilities = await analyzeCode(code);
  //     const filePath = activeEditor.document.uri.fsPath;
  //     const workspaceFolder = vscode.workspace.getWorkspaceFolder(
  //       activeEditor.document.uri,
  //     );
  //     if (!workspaceFolder) {
  //       return undefined;
  //     }
  //     const workspacePath = workspaceFolder.uri.fsPath;
  //     const relativePath = path.relative(workspacePath, filePath);
  //     return { name: relativePath, vulnerabilities };
  //   } catch (error) {
  //     console.error("Failed to analyze code:", error);
  //     return undefined;
  //   }
  // }

  // // Updates decoration on the error code. For now this is whatever is matching regEx. To be updated
  // function updateDecorations(
  //   vulnerabilities: any[],
  //   activeEditor: vscode.TextEditor,
  // ): void {
  //   const line_numbers = vulnerabilities.map(
  //     (vulnerability) => vulnerability[0],
  //   );

  //   const errorDecorations: vscode.DecorationOptions[] = [];
  //   line_numbers.forEach((line) => {
  //     const lineNumber = Number(line);
  //     const lineLength = activeEditor.document.lineAt(lineNumber).text.length;
  //     const range = new vscode.Range(lineNumber, 0, lineNumber, lineLength);
  //     const decoration = { range, hoverMessage: "Error Found" };
  //     errorDecorations.push(decoration);
  //   });
  //   activeEditor.setDecorations(decoration, errorDecorations);
  // }

  // When text document is modified
  let pause: NodeJS.Timeout;
  vscode.workspace.onDidChangeTextDocument((e) => {
    if (e.contentChanges.length > 0) {
      clearTimeout(pause);

      pause = setTimeout(() => {
        debugMessage(
          DebugTypes.info,
          "Typing stopped for " + TYPE_WAIT_DELAY + "ms",
        );

        progressEmitter.emit("init", ProgressStages.extensionInitStart);
      }, TYPE_WAIT_DELAY);
    }
  });

  // When user changes settings
  vscode.workspace.onDidChangeConfiguration((e) => {
    debugMessage(DebugTypes.info, "Configuration Changed");
    progressEmitter.emit("init", ProgressStages.extensionInitStart);
  });

  // When user changes document
  vscode.window.onDidChangeActiveTextEditor((e) => {
    debugMessage(DebugTypes.info, "Active text editor changed");
    if (e?.document.languageId === "cpp") {
      progressEmitter.emit("init", ProgressStages.extensionInitStart);
    }
  });

  //   // Updates decoration when active editor changes
  //   vscode.window.onDidChangeActiveTextEditor(
  //     async (editor) => {
  //       if (editor) {
  //         const vulnerableFile = await findVulnerabilities(editor);
  //         VulnerabilitiesPanel.updateVulnerableFile(vulnerableFile);
  //         if (vulnerableFile) {
  //           updateDecorations(vulnerableFile.vulnerabilities, editor);
  //         }
  //       }
  //     },
  //     null,
  //     context.subscriptions,
  //   );

  //   // Updates decoration when the document changes
  //   vscode.workspace.onDidChangeTextDocument(
  //     async (event) => {
  //       if (
  //         vscode.window.activeTextEditor &&
  //         event.document === vscode.window.activeTextEditor.document
  //       ) {
  //         const vulnerableFile = await findVulnerabilities(
  //           vscode.window.activeTextEditor,
  //         );
  //         VulnerabilitiesPanel.updateVulnerableFile(vulnerableFile);
  //         if (vulnerableFile) {
  //           updateDecorations(
  //             vulnerableFile.vulnerabilities,
  //             vscode.window.activeTextEditor,
  //           );
  //         }
  //       }
  //     },
  //     null,
  //     context.subscriptions,
  //   );

  //   // Updates decorations on initial extension activation
  //   if (vscode.window.activeTextEditor) {
  //     const activeEditor = vscode.window.activeTextEditor;
  //     findVulnerabilities(activeEditor).then((vulnerableFile) => {
  //       if (vulnerableFile) {
  //         VulnerabilitiesPanel.updateVulnerableFile(vulnerableFile);
  //         updateDecorations(vulnerableFile.vulnerabilities, activeEditor);
  //       }
  //     });
  //   }
}

/**
 * Initialises the extension by downloading the models and CWE list if not found locally
 * Also verifies the submodule is initialized and updated, and checks the tokenizer presence
 * @returns Promise that resolves when models and CWE list are loaded, rejects if error occurs
 */
async function init() {
  const start = new Date().getTime();

  debugMessage(DebugTypes.info, "Config loaded, checking model and CWE list presence");

  var downloadCandidates = [downloadCWEXML(), downloadModels(), downloadSubmodule()];  

  await Promise.all(downloadCandidates)  
    .then(() => {  
      var end = new Date().getTime();  
      debugMessage(  
        DebugTypes.info,  
        "Initialisation took " + (end - start) + "ms",  
      );  
      debugMessage(DebugTypes.info, "Model, CWE list and submodule successfully loaded");  
      return Promise.resolve();  
    })  
    .catch((err) => {  
      debugMessage(DebugTypes.error, err);  
      return Promise.reject(err);  
    });  
}

/**
 * Verifies and updates the submodule if necessary
 */
async function downloadSubmodule() {
  const tokenizerPath = path.join(
    __dirname,
    "..",
    "resources",
    "inference-common",
    "tokenizer"
  );

  try {
    await checkTokenizerPresence(tokenizerPath);
    debugMessage(DebugTypes.info, "Tokenizer files already present, skipping submodule update");
  } catch (err) {
    debugMessage(DebugTypes.info, "Tokenizer files not found, initializing and updating submodule...");

    const repoRoot = await findGitRoot(__dirname);
    if (!repoRoot) {
      throw new Error("Git repository root not found");
    }

    await execAsync("git submodule init", { cwd: repoRoot });
    await execAsync("git submodule update", { cwd: repoRoot });

    try {
      await checkTokenizerPresence(tokenizerPath);
    } catch (err) {
      debugMessage(DebugTypes.error, "Error verifying tokenizer after submodule update: " + err);
      throw err;
    }
  }
  debugMessage(DebugTypes.info, "Submodule verified and tokenizer present");
}

/**
 * Finds the root of the Git repository by looking for the .git directory
 * @param dir Directory to start the search from
 * @returns Promise that resolves with the path to the Git root directory
 */
async function findGitRoot(dir: string): Promise<string | null> {
  const gitDir = path.join(dir, ".git");
  if (fs.existsSync(gitDir)) {
    return dir;
  }

  const parentDir = path.dirname(dir);
  if (parentDir === dir) {
    return null;
  }

  return findGitRoot(parentDir);
}

/**
 * Checks if the tokenizer files are present in the submodule
 * @param tokenizerPath Path to the tokenizer directory
 */
async function checkTokenizerPresence(tokenizerPath: string) {
  if (!fs.existsSync(tokenizerPath)) {
    throw new Error(`Tokenizer directory not found at ${tokenizerPath}`);
  }

  const requiredFiles = ["special_tokens_map.json", "vocab.json", "tokenizer_config.json"];
  for (const file of requiredFiles) {
    if (!fs.existsSync(path.join(tokenizerPath, file))) {
      throw new Error(`Required tokenizer file ${file} not found in ${tokenizerPath}`);
    }
  }

  debugMessage(DebugTypes.info, "Tokenizer files verified");
}

/**
 * Checks for presence of cwe list zip/xml file and downloads if not present
 * @returns Promise that resolves when CWE list is loaded
 */
async function downloadCWEXML() {
  // const zipDownloadDir = (config.downloadPaths.cweXML === ".") ? parentDir + "/" + config.downloadPaths.cweXML : config.downloadPaths.cweXML;
  const zipDownloadDir = parentDir + "/resources";
  // const zipPath = path.resolve(zipDownloadDir, config.subDir, 'cwec_latest.xml.zip');
  const zipPath = path.resolve(zipDownloadDir, "cwec_latest.xml.zip");
  // const extractTarget = path.resolve(zipDownloadDir, config.subDir);
  const extractTarget = path.resolve(zipDownloadDir);

  // Create subdirectory if specified and doesn't exist
  // if (config.subDir && !fs.existsSync(extractTarget)) {
  // 	fs.mkdirSync(path.join(zipDownloadDir, config.subDir), (err: any) => {
  // 		if (err) {
  // 			return console.error(err);
  // 		}
  // 		debugMessage(DebugTypes.info, "Directory created successfully at " + extractTarget);
  // 	}
  // 	);
  // }

  var files = fs
    .readdirSync(extractTarget)
    .filter((file: string) => file.endsWith(".xml"))
    .filter((file: string) => file.includes("cwec"));

  // Download if no xml file found
  if (!fs.existsSync(zipPath) || files.length === 0) {
    // If zip file doesn't exist or no xml files found
    debugMessage(
      DebugTypes.info,
      "cwec_latest.xml.zip not found, downloading...",
    );
    await downloadEngine(
      fs.createWriteStream(zipPath),
      "https://cwe.mitre.org/data/xml/cwec_latest.xml.zip",
    )
      .then(() => {
        debugMessage(DebugTypes.info, "cwec_latest.xml.zip downloaded");
      })
      .catch((err) => {
        debugMessage(
          DebugTypes.error,
          "Error occured while downloading cwec_latest.xml.zip",
        );
        return Promise.reject(err);
      });
  } else if (files.length > 0) {
    // If xml file found
    debugMessage(
      DebugTypes.info,
      "xml file already exists, skipping download...",
    );
    files = fs
      .readdirSync(extractTarget)
      .filter((file: string) => file.endsWith(".xml"))
      .filter((file: string) => file.includes("cwec"));
    // config.cweXMLFile = path.resolve(zipDownloadDir, config.subDir, files[0]);
    cweXMLFile = path.resolve(zipDownloadDir, files[0]);
    return Promise.resolve();
  }

  // Extract zip file
  debugMessage(DebugTypes.info, "Extracting cwec_latest.xml.zip");

  await extract(zipPath, { dir: extractTarget })
    .then(() => {
      debugMessage(
        DebugTypes.info,
        "cwec_latest.xml.zip extracted at " + extractTarget.toString(),
      );
      files = fs
        .readdirSync(extractTarget)
        .filter((file: string) => file.endsWith(".xml"))
        .filter((file: string) => file.includes("cwec"));
      // config.cweXMLFile = path.resolve(zipDownloadDir, config.subDir, files[0]);
      cweXMLFile = path.resolve(zipDownloadDir, files[0]);
      return Promise.resolve();
    })
    .catch((err: any) => {
      debugMessage(
        DebugTypes.error,
        "Error occured while extracting cwec_latest.xml.zip",
      );
      return Promise.reject(err);
    });
}
/**
 * Check if the model is downloaded and download if not
 */
async function downloadModels() {
  // const modelPath = (config.downloadPaths.lineModel === ".")? parentDir + "/" + config.downloadPaths.lineMode: config.downloadPaths.lineMode;

  let modelPath = parentDir + "/resources/models";

  if (!fs.existsSync(path.join(modelPath))) {
    fs.mkdirSync(path.join(modelPath), { recursive: true }, (err: any) => {
      if (err) {
        return console.error(err);
      }
      debugMessage(
        DebugTypes.info,
        "Directory created successfully at " + path.join(modelPath),
      );
    });
  }

  // const lineModelPath = path.resolve(modelPath, config.resSubDir,'line_model.onnx');
  const lineModelPath = path.resolve(modelPath, "line_model.onnx");
  // const sevModelPath = path.resolve(modelPath,config.resSubDir ,'sev_model.onnx');
  const sevModelPath = path.resolve(modelPath, "sev_model.onnx");
  // const cweModelPath = path.resolve(modelPath,config.resSubDir ,'cwe_model.onnx');
  const cweModelPath = path.resolve(modelPath, "cwe_model.onnx");

  // const localInferenceData = path.resolve(modelPath, config.resSubDir, 'local-inference-data.zip');
  const localInferenceData = path.resolve(
    modelPath,
    "local-inference-data.zip",
  );

  // Create subdirectory if specified and doesn't exist
  // if(config.resSubDir && !fs.existsSync(path.join(modelPath, config.resSubDir))){
  // 	fs.mkdirSync(path.join(modelPath, config.resSubDir), (err: any) => {
  // 		if (err) {
  // 			return console.error(err);
  // 		}
  // 		debugMessage(DebugTypes.info, "Directory created successfully at " + (path.join(modelPath, config.resSubDir)));
  // 	}
  // 	);
  // }

  var downloads = [];

  // const extractTarget = path.resolve(modelPath, config.resSubDir);
  const extractTarget = path.resolve(modelPath);

  if (!fs.existsSync(lineModelPath)) {
    debugMessage(DebugTypes.info, "line_model not found, downloading...");
    downloads.push(
      downloadEngine(
        fs.createWriteStream(lineModelPath),
        "https://object-store.rc.nectar.org.au/v1/AUTH_bec3bd546fd54995896239e9ff3d4c4f/AIBugHunterModels/models/line_model.onnx",
      ),
    );
  } else {
    debugMessage(
      DebugTypes.info,
      "line_model found at " + lineModelPath + ", skipping download...",
    );
  }

  if (!fs.existsSync(sevModelPath)) {
    debugMessage(DebugTypes.info, "sev_model not found, downloading...");
    downloads.push(
      downloadEngine(
        fs.createWriteStream(sevModelPath),
        "https://object-store.rc.nectar.org.au/v1/AUTH_bec3bd546fd54995896239e9ff3d4c4f/AIBugHunterModels/models/sev_model.onnx",
      ),
    );
  } else {
    debugMessage(
      DebugTypes.info,
      "sev_model found at " + sevModelPath + ", skipping download...",
    );
  }

  if (!fs.existsSync(cweModelPath)) {
    debugMessage(DebugTypes.info, "cwe_model not found, downloading...");
    downloads.push(
      downloadEngine(
        fs.createWriteStream(cweModelPath),
        "https://object-store.rc.nectar.org.au/v1/AUTH_bec3bd546fd54995896239e9ff3d4c4f/AIBugHunterModels/models/cwe_model.onnx",
      ),
    );
  } else {
    debugMessage(
      DebugTypes.info,
      "cwe_model found at " + cweModelPath + ", skipping download...",
    );
  }

  await Promise.all(downloads)
    .then(() => {
      debugMessage(DebugTypes.info, "Completed model initialization");
      return Promise.resolve();
    })
    .catch((err) => {
      debugMessage(DebugTypes.error, "Error occured while downloading models");
      return Promise.reject(err);
    });
}
// This method is called when your extension is deactivated
export function deactivate() {}
