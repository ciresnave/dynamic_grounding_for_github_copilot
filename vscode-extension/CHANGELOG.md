# Changelog

All notable changes to the Dynamic Grounding for GitHub Copilot extension will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

## [Unreleased]

## [0.1.0] - 2025-11-01

### Added

- Initial release of Dynamic Grounding extension
- Automatic MCP server binary download for Windows, macOS, and Linux
- Interactive setup wizard for Google Gemini API key configuration
- Secure API key storage using VS Code Secret Storage
- Commands:
  - `Dynamic Grounding: Setup API Key` - Configure your Gemini API key
  - `Dynamic Grounding: View API Quota` - Check remaining API quota
  - `Dynamic Grounding: Clear API Key` - Remove stored API key
  - `Dynamic Grounding: Restart MCP Server` - Restart the background server
  - `Dynamic Grounding: Check for Updates` - Check for newer versions
- Configuration settings:
  - `dynamicGrounding.autoStart` - Auto-start server on VS Code launch
  - `dynamicGrounding.serverPath` - Custom server binary path
  - `dynamicGrounding.logLevel` - Logging verbosity control
  - `dynamicGrounding.showQuotaWarnings` - Quota warning notifications
- Integration with GitHub Copilot via Model Context Protocol (MCP)
- Output channel for server logs and diagnostics

### Changed

- No previous version exists

### Security

- API keys encrypted using VS Code Secret Storage
- Keys synchronized securely with Settings Sync if enabled
- No plain text storage of sensitive data
- Secure communication with Google Gemini API over HTTPS

[Unreleased]: https://github.com/ciresnave/dynamic_grounding_for_github_copilot/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/ciresnave/dynamic_grounding_for_github_copilot/releases/tag/v0.1.0
