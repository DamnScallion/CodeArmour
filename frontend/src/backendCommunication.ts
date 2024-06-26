import * as vscode from 'vscode';
import WebSocket from 'ws';

async function analyzeCode(code: string): Promise<any[]> {
    console.log(code);
    return new Promise((resolve, reject) => {
        const ws = new WebSocket('ws://localhost:8765');

        ws.on('open', () => {
            ws.send(code);
        });

        ws.on('message', (data) => {
            resolve(JSON.parse(data.toString()));
            ws.close();
        });

        ws.on('error', (error) => {
            reject(error);
        });
    });
}

export { analyzeCode };
