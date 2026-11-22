# UniPilot AI – Environment Setup Guide

Act as a senior full-stack developer and technical documentation writer.

Create ENVIRONMENT_SETUP.md for the UniPilot AI project.

Before writing, inspect and follow these existing files:
- PROJECT.md
- REQUIREMENTS.md
- AGENTS.md
- ARCHITECTURE.md
- TECH_STACK.md
- DESIGN_SYSTEM.md
- DATABASE_SCHEMA.md
- API_DOCUMENTATION.md
- SECURITY.md
- AI_AGENT_DESIGN.md
- FOLDER_STRUCTURE.md
- DEVELOPMENT_ROADMAP.md
- IMPLEMENTATION_RULES.md
- AGENT_WORKFLOW.md
- ERROR_HANDLING.md

Do not contradict these documents.

## 1. Development Environment

Document the required development environment for a Windows developer using:
- Windows 10/11.
- PowerShell.
- Visual Studio Code or Antigravity IDE.
- Node.js.
- npm.
- MongoDB.

Do not invent version numbers. Recommend stable compatible versions and explain how to verify installed versions.

## 2. Prerequisites

Explain installation and verification of:
- Node.js and npm.
- Git.
- MongoDB local installation or MongoDB Atlas.
- Code editor.
- Browser.
- Required development tools.

Include PowerShell commands to verify installations.

## 3. Project Initialization

Explain how to initialize the frontend and backend according to TECH_STACK.md and FOLDER_STRUCTURE.md.

Do not introduce alternative frameworks.

## 4. Frontend Setup

Document:
- Dependency installation.
- Development server.
- Environment configuration.
- Build command.
- Frontend testing command.

Use commands matching the selected package manager.

## 5. Backend Setup

Document:
- Dependency installation.
- MongoDB configuration.
- Express server configuration.
- Environment variables.
- Development server.
- Backend testing.

## 6. Database Setup

Explain:
- MongoDB local setup.
- MongoDB Atlas setup.
- Database connection configuration.
- Database connection verification.
- Safe handling of database credentials.

## 7. AI Environment Setup

Explain the setup requirements for:
- LangChain.js.
- LangGraph.js.
- Provider adapters.
- PDF and PPT processing.
- Audio/video processing.

Explain that LLM provider API keys are supplied individually by students through the BYOK settings page.

Do not place student API keys in the shared development environment.

## 8. Environment Variables

Explain the purpose of each variable defined in .env.example.

Never include real credentials.

## 9. Running the Project

Document the exact commands required to start frontend and backend.

Explain expected local development URLs only after the actual configuration is established.

## 10. Common Errors

Include troubleshooting for:
- Node/npm installation.
- Port conflicts.
- MongoDB connection.
- Missing environment variables.
- Dependency installation.
- Frontend/backend communication.

## 11. Security Warnings

Never commit .env files.
Never expose secrets.
Never store API keys in frontend code.

Create only ENVIRONMENT_SETUP.md. Do not install packages or implement application features.