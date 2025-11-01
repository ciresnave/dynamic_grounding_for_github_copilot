import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';

export class SetupWizard {
    private context: vscode.ExtensionContext;
    private outputChannel: vscode.OutputChannel;

    constructor(context: vscode.ExtensionContext, outputChannel: vscode.OutputChannel) {
        this.context = context;
        this.outputChannel = outputChannel;
    }

    async run(): Promise<boolean> {
        this.outputChannel.appendLine('Starting API key setup wizard...');

        // Welcome message
        const proceed = await vscode.window.showInformationMessage(
            'Welcome to Dynamic Grounding! This wizard will help you set up your Google Gemini API key.',
            'Continue',
            'Cancel'
        );

        if (proceed !== 'Continue') {
            return false;
        }

        // Offer to open browser
        const openBrowser = await vscode.window.showInformationMessage(
            'You need a Google Gemini API key to use this extension. Would you like to open the API key page in your browser?',
            'Open Browser',
            'I Already Have a Key',
            'Cancel'
        );

        if (openBrowser === 'Cancel') {
            return false;
        }

        if (openBrowser === 'Open Browser') {
            await vscode.env.openExternal(vscode.Uri.parse('https://aistudio.google.com/app/apikey'));
            
            await vscode.window.showInformationMessage(
                'Please create an API key in the browser and come back to VS Code.',
                'OK'
            );
        }

        // Prompt for API key
        const apiKey = await vscode.window.showInputBox({
            prompt: 'Enter your Google Gemini API key',
            password: true,
            validateInput: (value: string) => {
                if (!value || value.trim().length === 0) {
                    return 'API key cannot be empty';
                }
                if (!value.startsWith('AIza')) {
                    return 'Google Gemini API keys typically start with "AIza"';
                }
                if (value.length < 30) {
                    return 'API key seems too short';
                }
                return undefined;
            }
        });

        if (!apiKey) {
            vscode.window.showWarningMessage('API key setup cancelled');
            return false;
        }

        // Test the API key
        const testSuccess = await this.testApiKey(apiKey);
        
        if (!testSuccess) {
            const retry = await vscode.window.showErrorMessage(
                'API key validation failed. Would you like to try again?',
                'Retry',
                'Cancel'
            );
            
            if (retry === 'Retry') {
                return this.run();
            }
            return false;
        }

        // Store the API key securely
        await this.context.secrets.store('dynamicGrounding.apiKey', apiKey);
        
        // Update MCP configuration to use the API key
        await this.updateMcpConfiguration(apiKey);
        
        this.outputChannel.appendLine('API key stored securely');
        vscode.window.showInformationMessage('✓ API key setup complete! Dynamic Grounding is ready to use.');
        
        return true;
    }

    private async testApiKey(apiKey: string): Promise<boolean> {
        this.outputChannel.appendLine('Testing API key...');

        return await vscode.window.withProgress(
            {
                location: vscode.ProgressLocation.Notification,
                title: 'Testing API key...',
                cancellable: false
            },
            async () => {
                try {
                    // Make a simple API request to validate the key
                    const response = await fetch(
                        'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent',
                        {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'x-goog-api-key': apiKey,
                            },
                            body: JSON.stringify({
                                contents: [{
                                    parts: [{
                                        text: 'Test'
                                    }]
                                }]
                            })
                        }
                    );

                    if (response.ok) {
                        this.outputChannel.appendLine('API key validation successful');
                        return true;
                    } else {
                        const error = await response.text();
                        this.outputChannel.appendLine(`API key validation failed: ${error}`);
                        return false;
                    }
                } catch (error) {
                    const errorMessage = error instanceof Error ? error.message : String(error);
                    this.outputChannel.appendLine(`API key validation error: ${errorMessage}`);
                    return false;
                }
            }
        );
    }

    private async updateMcpConfiguration(apiKey: string): Promise<void> {
        try {
            // Determine MCP config path based on platform
            const mcpConfigPath = process.platform === 'win32'
                ? path.join(process.env.APPDATA!, 'Code', 'User', 'mcp.json')
                : process.platform === 'darwin'
                ? path.join(os.homedir(), 'Library', 'Application Support', 'Code', 'User', 'mcp.json')
                : path.join(os.homedir(), '.config', 'Code', 'User', 'mcp.json');

            let mcpConfig: any = { servers: {}, inputs: [] };

            // Read existing config if it exists
            if (fs.existsSync(mcpConfigPath)) {
                const configContent = fs.readFileSync(mcpConfigPath, 'utf8');
                mcpConfig = JSON.parse(configContent);
            }

            // Ensure servers object exists
            if (!mcpConfig.servers) {
                mcpConfig.servers = {};
            }

            // Update or create dynamic-grounding server config
            const binaryName = process.platform === 'win32' 
                ? 'dynamic_grounding_for_github_copilot.exe' 
                : 'dynamic_grounding_for_github_copilot';
            
            mcpConfig.servers['dynamic-grounding'] = {
                type: 'stdio',
                command: binaryName,
                args: [],
                env: {
                    GEMINI_API_KEY: apiKey
                }
            };

            // Ensure directory exists
            const configDir = path.dirname(mcpConfigPath);
            if (!fs.existsSync(configDir)) {
                fs.mkdirSync(configDir, { recursive: true });
            }

            // Write updated config
            fs.writeFileSync(mcpConfigPath, JSON.stringify(mcpConfig, null, 2), 'utf8');
            
            this.outputChannel.appendLine(`MCP configuration updated at ${mcpConfigPath}`);
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : String(error);
            this.outputChannel.appendLine(`Failed to update MCP configuration: ${errorMessage}`);
            // Non-fatal - API key is still stored in secrets
        }
    }
}
