// This script will be run within the webview itself
// It cannot access the main VS Code APIs directly.

(function () {
  const vscode = acquireVsCodeApi();

  function renderVulnerabilities(file) {
    const filenameContainer = document.getElementById("vulnerabilitiesFilename");
    const vulnerabilitiesFound = file.vulnerabilities.length > 0;
    const vulnerabilitiesFoundMessage = vulnerabilitiesFound
      ? `${file.vulnerabilities.length} vulnerabilities found.`
      : "No vulnerabilities found.";

    filenameContainer.innerHTML = `<h2>${file.name}</h2><p class="vulnerabilitiesFound">${vulnerabilitiesFoundMessage}</p>`;

    const vulnerabilitiesContainer = document.getElementById("vulnerabilities");
    vulnerabilitiesContainer.innerHTML = file.vulnerabilities
      .map(
        (vulnerability) => `
        <details class="vulnerabilityContainer">
            <summary class="vulnerabilityTitle">
                Function: ${vulnerability.functionName} | Line: ${vulnerability.line} | ${vulnerability.title}
                <span class="expand-icon"></span>
            </summary>
            <div class="vulnerabilityContent">
                <p>${vulnerability.description}</p>
                <p>CWE-ID: ${vulnerability.cweId}</p>
                <p>Generated Description: ${vulnerability.generatedDesc}</p>
            </div>
        </details>
    `
      )
      .join("");
  }

  // Handle messages sent from the extension to the webview
  window.addEventListener("message", (event) => {
    const message = event.data;
    switch (message.command) {
      case "updateVulnerabilities":
        renderVulnerabilities(message.content);
        break;
    }
  });
})();
