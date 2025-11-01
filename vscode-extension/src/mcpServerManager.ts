import * as vscode from 'vscode';
import * as child_process from 'child_process';

export class MCPServerManager {
    private process: child_process.ChildProcess | undefined;
    private serverPath: string;
    private apiKey: string;
    private outputChannel: vscode.OutputChannel;

    constructor(serverPath: string, apiKey: string, outputChannel: vscode.OutputChannel) {
        this.serverPath = serverPath;
        this.apiKey = apiKey;
        this.outputChannel = outputChannel;
    }

    async start(): Promise<void> {
        if (this.process) {
            this.outputChannel.appendLine('Server already running');
            return;
        }

        this.outputChannel.appendLine(`Starting MCP server: ${this.serverPath}`);

        try {
            this.process = child_process.spawn(this.serverPath, [], {
                env: {
                    ...process.env,
                    GEMINI_API_KEY: this.apiKey,
                },
                stdio: ['pipe', 'pipe', 'pipe'],
            });

            this.process.stdout?.on('data', (data: Buffer) => {
                this.outputChannel.appendLine(`[stdout] ${data.toString()}`);
            });

            this.process.stderr?.on('data', (data: Buffer) => {
                this.outputChannel.appendLine(`[stderr] ${data.toString()}`);
            });

            this.process.on('error', (error: Error) => {
                this.outputChannel.appendLine(`Process error: ${error.message}`);
                vscode.window.showErrorMessage(`MCP server error: ${error.message}`);
            });

            this.process.on('exit', (code: number | null, signal: string | null) => {
                this.outputChannel.appendLine(`Process exited with code ${code} and signal ${signal}`);
                this.process = undefined;
                
                if (code !== 0 && code !== null) {
                    vscode.window.showWarningMessage(`MCP server exited unexpectedly (code ${code})`);
                }
            });

            // Wait a bit to ensure server started successfully
            await new Promise(resolve => setTimeout(resolve, 1000));

            if (!this.process || this.process.exitCode !== null) {
                throw new Error('Server failed to start');
            }

            this.outputChannel.appendLine('MCP server started successfully');
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            this.outputChannel.appendLine(`Failed to start server: ${errorMessage}`);
            throw error;
        }
    }

    stop(): void {
        if (!this.process) {
            this.outputChannel.appendLine('Server not running');
            return;
        }

        this.outputChannel.appendLine('Stopping MCP server...');
        this.process.kill();
        this.process = undefined;
        this.outputChannel.appendLine('MCP server stopped');
    }

    isRunning(): boolean {
        return this.process !== undefined && this.process.exitCode === null;
    }

    async sendRequest(method: string, params: any): Promise<any> {
        if (!this.isRunning()) {
            throw new Error('Server is not running');
        }

        // TODO: Implement JSON-RPC communication over stdio
        // This is a placeholder for MCP protocol communication
        this.outputChannel.appendLine(`Sending request: ${method}`);
        
        return {
            success: true,
            method,
            params,
        };
    }
}
