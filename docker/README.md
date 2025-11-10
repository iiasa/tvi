# Docker Deployment Files

This directory contains Docker-related files for TVI deployment.

## Files

- `Dockerfile` - Main application Docker image definition
- `docker-compose.yml` - Production Docker Compose configuration
- `docker-compose.dev.yml` - Development override configuration
- `.dockerignore` - Files to exclude from Docker build context
- `env.example` - Environment variables template

## Quick Start

1. Copy environment file:
   ```bash
   cp env.example .env
   ```

2. Edit `.env` with your configuration

3. Start services:
   ```bash
   docker-compose up -d
   ```

## Documentation

For detailed setup instructions, see:
- [DOCKER_README.md](../DOCKER_README.md) - Quick start guide
- [docs/DOCKER_SETUP.md](../docs/DOCKER_SETUP.md) - Comprehensive deployment guide

