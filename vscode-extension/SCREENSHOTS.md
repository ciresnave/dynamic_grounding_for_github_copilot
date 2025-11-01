# VS Code Marketplace Screenshots Guide

To maximize installs and user engagement, the VS Code Marketplace listing should include high-quality screenshots that demonstrate key features.

## Required Screenshots (Minimum 3)

### 1. Setup Wizard in Action ⭐ **CRITICAL**
**What to capture:**
- Command Palette open showing "Dynamic Grounding: Setup API Key"
- The setup wizard prompts (API key input dialog)
- Success message after setup

**Why it's important:**
- Shows users how easy setup is
- Demonstrates the first-time user experience
- Reduces support questions about installation

**How to capture:**
1. Open Command Palette (`Ctrl+Shift+P`)
2. Type "Dynamic Grounding: Setup"
3. Take screenshot of the input dialog
4. Take screenshot of success message

### 2. Tools in Action with GitHub Copilot ⭐ **CRITICAL**
**What to capture:**
- GitHub Copilot Chat window open
- A natural language query being processed
- The response showing Gemini AI analysis
- Quota status in the response

**Why it's important:**
- Shows the core value proposition
- Demonstrates integration with GitHub Copilot
- Shows the quality of AI responses

**How to capture:**
1. Open Copilot Chat
2. Ask a question about your codebase (e.g., "search for error handling patterns")
3. Wait for response
4. Take screenshot showing query and response

### 3. Commands and Features ⭐ **CRITICAL**
**What to capture:**
- Command Palette showing all Dynamic Grounding commands
- List of available commands with descriptions

**Why it's important:**
- Shows all features at a glance
- Helps users discover commands
- Professional presentation

**How to capture:**
1. Open Command Palette
2. Type "Dynamic Grounding"
3. Take screenshot of command list

## Optional Screenshots (Highly Recommended)

### 4. Output Panel / Logs
**What to capture:**
- Output panel showing "Dynamic Grounding" channel
- Server startup logs showing successful connection
- API key loaded message
- "MCP server started with 4 tools" message

**Why it's valuable:**
- Shows transparency and debugging capability
- Reassures technical users
- Demonstrates logging features

### 5. Configuration Settings
**What to capture:**
- VS Code Settings UI showing Dynamic Grounding settings
- All four settings visible:
  - autoStart
  - serverPath  
  - logLevel
  - showQuotaWarnings

**Why it's valuable:**
- Shows customization options
- Appeals to power users
- Demonstrates polish and completeness

### 6. Quota Status Display
**What to capture:**
- A tool response showing quota usage
- Example: "Gemini API Quota: 13.3% used (RPM: 2/15, RPD: 2/1500)"

**Why it's valuable:**
- Shows transparency about API usage
- Demonstrates quota tracking feature
- Helps users understand free tier limits

## Screenshot Best Practices

### Technical Requirements
- **Format**: PNG (preferred) or JPG
- **Max file size**: 5MB per image
- **Recommended resolution**: 1280x720 or higher
- **Aspect ratio**: 16:9 or similar

### Visual Quality
- **Use a clean theme**: Consider light theme for better readability
- **Clear font size**: Ensure text is readable when scaled down
- **Crop appropriately**: Remove unnecessary UI elements
- **Highlight important parts**: Use arrows or boxes if needed
- **Consistent style**: Use same theme/font size across all screenshots

### Content Guidelines
- **Show real usage**: Use actual working examples, not mock data
- **Blur sensitive info**: Remove any API keys or personal data
- **Include context**: Show enough UI to understand what's happening
- **Demonstrate value**: Each screenshot should show a specific benefit

## Screenshot Descriptions

When uploading to VS Code Marketplace, add captions:

1. **Setup Wizard**: "Easy 3-step setup wizard with automatic browser opening"
2. **In Action**: "Natural language codebase search powered by Google Gemini AI"
3. **Commands**: "Rich command palette integration with 5 commands"
4. **Logs**: "Transparent logging for debugging and monitoring"
5. **Settings**: "Flexible configuration options for power users"
6. **Quota**: "Real-time API quota tracking to stay within limits"

## Tools Needed

- **Windows**: Snipping Tool or Snip & Sketch (Win+Shift+S)
- **macOS**: Screenshot app (Cmd+Shift+4)
- **Linux**: GNOME Screenshot or Spectacle
- **Optional**: Image editing tool for annotations (Paint, Preview, GIMP)

## Final Checklist

Before uploading screenshots:
- [ ] All text is readable when zoomed out
- [ ] No API keys or sensitive data visible
- [ ] Consistent theme across all screenshots
- [ ] Filenames are descriptive (e.g., `01-setup-wizard.png`)
- [ ] Images are optimized (compressed) but still high quality
- [ ] Each screenshot shows a different feature
- [ ] Screenshots are in order of user journey (setup → usage)

## Example Screenshot Sequence

1. `01-setup-wizard.png` - Initial setup experience
2. `02-copilot-integration.png` - Tool being used with Copilot
3. `03-command-palette.png` - Available commands
4. `04-server-logs.png` - Output panel with logs
5. `05-settings.png` - Configuration options

## After Creating Screenshots

1. Place them in `vscode-extension/screenshots/` directory
2. Reference them in `vscode-extension/package.json`:
   ```json
   "galleryBanner": {
     "color": "#1e1e1e",
     "theme": "dark"
   },
   "screenshots": [
     {
       "path": "screenshots/01-setup-wizard.png"
     },
     ...
   ]
   ```
3. Test the .vsix package to ensure images load correctly

---

**Note**: You cannot create these screenshots as an AI assistant, but this guide provides everything needed to create professional, effective marketplace screenshots that will drive installs and engagement.
