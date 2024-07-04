// This script will be run within the webview itself
// It cannot access the main VS Code APIs directly.

(function () {
  const vscode = acquireVsCodeApi();

  function renderVulnerabilities(file) {
    const filenameContainer = document.getElementById('vulnerabilitiesFilename');
    filenameContainer.innerHTML = `<h2>${file.name}</h2>`;
    
    const vulnerabilitiesContainer = document.getElementById('vulnerabilitiesContainer');
    vulnerabilitiesContainer.innerHTML = file.vulnerabilities.map(vulnerability => `
      <details>
        <summary>Line: ${vulnerability[0]}</summary>
        <p>${vulnerability[1]}</p>
        <p>CWE-ID: ${vulnerability[2]}</p>
      </details>
    `).join('');
  }

  // Handle messages sent from the extension to the webview
  window.addEventListener('message', event => {
      const message = event.data; 
      switch (message.command) {
          case 'updateVulnerabilities':
              renderVulnerabilities(message.content);
              break;
      }
  });
}());