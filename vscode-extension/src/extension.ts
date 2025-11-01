import * as vscode from 'vscode';
import * as path from 'path';
import * as fs from 'fs';
import * as os from 'os';
import { MCPServerManager } from './mcpServerManager';
import { SetupWizard } from './setupWizard';

let serverManager: MCPServerManager | undefined;
let outputChannel: vscode.OutputChannel;

export async function activate(context: vscode.ExtensionContext) {
    outputChannel = vscode.window.createOutputChannel('Dynamic Grounding');
    outputChannel.appendLine('Dynamic Grounding extension activating...');

    // Register commands
    context.subscriptions.push(
        vscode.commands.registerCommand('dynamicGrounding.setup', () => runSetupWizard(context)),
        vscode.commands.registerCommand('dynamicGrounding.viewQuota', () => viewQuota()),
        vscode.commands.registerCommand('dynamicGrounding.clearApiKey', () => clearApiKey(context)),
        vscode.commands.registerCommand('dynamicGrounding.restart', () => restartServer(context)),
        vscode.commands.registerCommand('dynamicGrounding.checkUpdate', () => checkForUpdates())
    );

    // Check if server binary exists
    const serverPath = await findServerBinary(context);
    if (!serverPath) {
        const choice = await vscode.window.showWarningMessage(
            'Dynamic Grounding MCP server not found. Would you like to install it now?',
            'Install Now',
            'Later'
        );
        
        if (choice === 'Install Now') {
            const installed = await installServer(context);
            if (!installed) {
                outputChannel.appendLine('MCP server installation incomplete - extension will retry on next activation');
                return;
            }
        } else {
            outputChannel.appendLine('MCP server installation deferred');
            return;
        }
    }

    // Check if API key is configured
    const apiKey = await context.secrets.get('dynamicGrounding.apiKey');
    if (!apiKey) {
        const choice = await vscode.window.showInformationMessage(
            'Dynamic Grounding requires a Google Gemini API key. Would you like to set it up now?',
            'Setup Now',
            'Later'
        );
        
        if (choice === 'Setup Now') {
            await runSetupWizard(context);
        } else {
            outputChannel.appendLine('API key setup deferred');
            return;
        }
    }

    // Auto-start server if configured
    const config = vscode.workspace.getConfiguration('dynamicGrounding');
    if (config.get<boolean>('autoStart', true)) {
        await startServer(context);
    }

    outputChannel.appendLine('Dynamic Grounding extension activated successfully');
}

export function deactivate() {
    if (serverManager) {
        serverManager.stop();
    }
    outputChannel.appendLine('Dynamic Grounding extension deactivated');
}

async function findServerBinary(context: vscode.ExtensionContext): Promise<string | undefined> {
    const config = vscode.workspace.getConfiguration('dynamicGrounding');
    const customPath = config.get<string>('serverPath');
    
    if (customPath && fs.existsSync(customPath)) {
        return customPath;
    }

    const isWindows = process.platform === 'win32';
    const binaryName = isWindows ? 'dynamic_grounding_for_github_copilot.exe' : 'dynamic_grounding_for_github_copilot';

    // Try common installation locations
    const possiblePaths = [
        // Extension global storage (downloaded binary)
        path.join(context.globalStorageUri.fsPath, 'bin', binaryName),
        // Cargo install location
        path.join(process.env.HOME || process.env.USERPROFILE || '', '.cargo', 'bin', binaryName),
        // Extension bundled location (for future use)
        path.join(context.extensionPath, 'bin', binaryName),
    ];

    for (const p of possiblePaths) {
        if (fs.existsSync(p)) {
            return p;
        }
    }

    return undefined;
}

async function installServer(context: vscode.ExtensionContext): Promise<boolean> {
    // Try to download binary first, fall back to cargo if that fails
    const downloaded = await downloadServerBinary(context);
    
    if (downloaded) {
        return true;
    }

    // If download failed, offer cargo installation
    const choice = await vscode.window.showWarningMessage(
        'Failed to download pre-built binary. Would you like to install via Cargo instead?',
        'Install via Cargo',
        'Cancel'
    );

    if (choice === 'Install via Cargo') {
        const terminal = vscode.window.createTerminal('Dynamic Grounding Install');
        terminal.sendText('cargo install dynamic_grounding_for_github_copilot');
        terminal.show();
        
        vscode.window.showInformationMessage(
            'Installation started in terminal. Please wait for it to complete, then reload VS Code.'
        );
        return false;
    }

    return false;
}

async function downloadServerBinary(context: vscode.ExtensionContext): Promise<boolean> {
    return await vscode.window.withProgress(
        {
            location: vscode.ProgressLocation.Notification,
            title: 'Downloading MCP server binary...',
            cancellable: false
        },
        async (progress) => {
            try {
                // Determine platform and architecture
                const platform = process.platform;
                const arch = process.arch;
                
                let assetName: string;
                if (platform === 'win32' && arch === 'x64') {
                    assetName = 'dynamic_grounding_for_github_copilot-windows-x64.exe';
                } else if (platform === 'darwin' && arch === 'x64') {
                    assetName = 'dynamic_grounding_for_github_copilot-darwin-x64';
                } else if (platform === 'darwin' && arch === 'arm64') {
                    assetName = 'dynamic_grounding_for_github_copilot-darwin-arm64';
                } else if (platform === 'linux' && arch === 'x64') {
                    assetName = 'dynamic_grounding_for_github_copilot-linux-x64';
                } else if (platform === 'linux' && arch === 'arm64') {
                    assetName = 'dynamic_grounding_for_github_copilot-linux-arm64';
                } else {
                    throw new Error(`Unsupported platform: ${platform}-${arch}`);
                }

                progress.report({ message: 'Fetching latest release...' });

                // Get latest release from GitHub
                const response = await fetch(
                    'https://api.github.com/repos/ciresnave/dynamic_grounding_for_github_copilot/releases/latest'
                );

                if (!response.ok) {
                    throw new Error(`Failed to fetch release info: ${response.statusText}`);
                }

                const release: any = await response.json();
                const asset = release.assets.find((a: any) => a.name === assetName);

                if (!asset) {
                    throw new Error(`Binary not found for ${platform}-${arch}`);
                }

                progress.report({ message: 'Downloading binary...' });

                // Download the binary
                const binaryResponse = await fetch(asset.browser_download_url);
                if (!binaryResponse.ok) {
                    throw new Error(`Failed to download binary: ${binaryResponse.statusText}`);
                }

                const buffer = Buffer.from(await binaryResponse.arrayBuffer());

                // Create bin directory in extension storage
                const binDir = path.join(context.globalStorageUri.fsPath, 'bin');
                if (!fs.existsSync(binDir)) {
                    fs.mkdirSync(binDir, { recursive: true });
                }

                // Write binary to disk
                const binaryPath = path.join(binDir, platform === 'win32' ? 'dynamic_grounding_for_github_copilot.exe' : 'dynamic_grounding_for_github_copilot');
                fs.writeFileSync(binaryPath, buffer);

                // Make executable on Unix systems
                if (platform !== 'win32') {
                    fs.chmodSync(binaryPath, 0o755);
                }

                progress.report({ message: 'Installation complete!' });

                outputChannel.appendLine(`Binary downloaded successfully to: ${binaryPath}`);
                vscode.window.showInformationMessage('✓ MCP server installed successfully!');

                return true;
            } catch (error) {
                const errorMessage = error instanceof Error ? error.message : String(error);
                outputChannel.appendLine(`Failed to download binary: ${errorMessage}`);
                return false;
            }
        }
    );
}

async function startServer(context: vscode.ExtensionContext) {
    const serverPath = await findServerBinary(context);
    if (!serverPath) {
        vscode.window.showErrorMessage('MCP server binary not found');
        return;
    }

    const apiKey = await context.secrets.get('dynamicGrounding.apiKey');
    if (!apiKey) {
        vscode.window.showErrorMessage('API key not configured. Please run setup first.');
        return;
    }

    try {
        serverManager = new MCPServerManager(serverPath, apiKey, outputChannel);
        await serverManager.start();
        
        // Register with GitHub Copilot
        await registerWithCopilot(context);
        
        vscode.window.showInformationMessage('Dynamic Grounding MCP server started successfully');
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        outputChannel.appendLine(`Failed to start server: ${errorMessage}`);
        vscode.window.showErrorMessage(`Failed to start MCP server: ${errorMessage}`);
    }
}

async function registerWithCopilot(context: vscode.ExtensionContext) {
    outputChannel.appendLine('Registering MCP server with GitHub Copilot...');
    
    try {
        const serverPath = await findServerBinary(context);
        if (!serverPath) {
            throw new Error('Server binary not found');
        }

        // Get workspace configuration
        const workspaceFolder = vscode.workspace.workspaceFolders?.[0];
        if (!workspaceFolder) {
            outputChannel.appendLine('No workspace folder found - skipping MCP registration');
            return;
        }

        // Create .vscode directory if it doesn't exist
        const vscodePath = path.join(workspaceFolder.uri.fsPath, '.vscode');
        if (!fs.existsSync(vscodePath)) {
            fs.mkdirSync(vscodePath, { recursive: true });
        }

        // Write MCP configuration
        const mcpConfigPath = path.join(vscodePath, 'mcp.json');
        const mcpConfig = {
            mcpServers: {
                'dynamic-grounding': {
                    command: serverPath,
                    args: [],
                    env: {
                        // API key will be provided by extension via environment
                    },
                    description: 'Google Gemini AI for codebase search and analysis'
                }
            }
        };

        fs.writeFileSync(mcpConfigPath, JSON.stringify(mcpConfig, null, 2));
        outputChannel.appendLine(`MCP configuration written to ${mcpConfigPath}`);
        
        // Also add to workspace settings for GitHub Copilot
        const config = vscode.workspace.getConfiguration('github.copilot');
        await config.update('mcp.servers', {
            'dynamic-grounding': {
                command: serverPath,
                args: [],
                description: 'Google Gemini AI for codebase search and analysis'
            }
        }, vscode.ConfigurationTarget.Workspace);
        
        outputChannel.appendLine('MCP server registered with GitHub Copilot');
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        outputChannel.appendLine(`Failed to register MCP server: ${errorMessage}`);
        // Non-fatal - server can still work without registration
    }
}

async function runSetupWizard(context: vscode.ExtensionContext) {
    const wizard = new SetupWizard(context, outputChannel);
    const success = await wizard.run();
    
    if (success) {
        // Start server after successful setup
        if (!serverManager) {
            await startServer(context);
        }
    }
}

async function viewQuota() {
    if (!serverManager) {
        vscode.window.showWarningMessage('MCP server is not running');
        return;
    }

    // TODO: Implement quota viewing
    vscode.window.showInformationMessage('Quota viewing not yet implemented');
}

async function removeMcpConfiguration() {
    try {
        // Determine MCP config path based on platform
        const mcpConfigPath = process.platform === 'win32'
            ? path.join(process.env.APPDATA!, 'Code', 'User', 'mcp.json')
            : process.platform === 'darwin'
            ? path.join(os.homedir(), 'Library', 'Application Support', 'Code', 'User', 'mcp.json')
            : path.join(os.homedir(), '.config', 'Code', 'User', 'mcp.json');

        if (!fs.existsSync(mcpConfigPath)) {
            return; // Nothing to remove
        }

        // Read existing config
        const configContent = fs.readFileSync(mcpConfigPath, 'utf8');
        const mcpConfig = JSON.parse(configContent);

        // Remove dynamic-grounding server config
        if (mcpConfig.servers && mcpConfig.servers['dynamic-grounding']) {
            delete mcpConfig.servers['dynamic-grounding'];
            
            // Write updated config
            fs.writeFileSync(mcpConfigPath, JSON.stringify(mcpConfig, null, 2), 'utf8');
            
            outputChannel.appendLine('MCP configuration removed');
        }
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        outputChannel.appendLine(`Failed to remove MCP configuration: ${errorMessage}`);
        // Non-fatal
    }
}

async function clearApiKey(context: vscode.ExtensionContext) {
    const choice = await vscode.window.showWarningMessage(
        'Are you sure you want to clear the stored API key?',
        'Yes',
        'No'
    );

    if (choice === 'Yes') {
        await context.secrets.delete('dynamicGrounding.apiKey');
        
        // Also remove from MCP configuration
        await removeMcpConfiguration();
        
        if (serverManager) {
            serverManager.stop();
            serverManager = undefined;
        }

        vscode.window.showInformationMessage('API key cleared. Please run setup again to use the extension.');
    }
}

async function restartServer(context: vscode.ExtensionContext) {
    if (serverManager) {
        serverManager.stop();
        serverManager = undefined;
    }

    await startServer(context);
}

async function checkForUpdates() {
    vscode.window.showInformationMessage('Update checking not yet implemented');
}
