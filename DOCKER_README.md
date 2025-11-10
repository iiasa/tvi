# TVI Docker Deployment

Quick start guide for deploying TVI using Docker.

## Prerequisites

- Docker 20.10+
- Docker Compose 2.0+
- 4GB+ RAM
- 10GB+ disk space

## Quick Start

1. **Clone and configure:**
   ```bash
   git clone <repository-url>
   cd tvi
   cp env.example .env
   # Edit .env with your settings
   ```

2. **Start services:**
   ```bash
   docker-compose up -d
   ```

3. **Check status:**
   ```bash
   docker-compose ps
   docker-compose logs -f tvi
   ```

4. **Seed super admin user:**
   ```bash
   # Using Docker Compose
   docker-compose --profile seed run --rm seed-admin
   
   # Or using npm script inside container
   docker-compose exec tvi npm run seed:admin
   
   # Or locally (if MongoDB is accessible)
   cd src/server && npm run seed:admin
   ```

5. **Access application:**
   Open http://localhost:3000 in your browser

## Configuration

Edit `.env` file to configure:
- MongoDB connection
- Tiles API URL
- Application port
- Other environment variables

See `env.example` for all available options.

## Development Mode

For development with live code reload:

```bash
docker-compose -f docker-compose.yml -f docker-compose.dev.yml up
```

## Documentation

For detailed documentation, see [docs/DOCKER_SETUP.md](docs/DOCKER_SETUP.md)

## Troubleshooting

- **Check logs:** `docker-compose logs -f`
- **Restart services:** `docker-compose restart`
- **Rebuild:** `docker-compose build --no-cache`
- **Clean up:** `docker-compose down -v`

## MongoDB Web Interface

Start Mongo Express (MongoDB web admin):

```bash
docker-compose --profile tools up -d mongo-express
```

Access at: http://localhost:8081
- Default username: `admin`
- Default password: `admin`

## Common Commands

```bash
# Start services
docker-compose up -d

# Start with MongoDB web interface
docker-compose --profile tools up -d

# Stop services
docker-compose down

# View logs
docker-compose logs -f tvi

# Access MongoDB shell
docker-compose exec mongodb mongosh tvi

# Rebuild application
docker-compose build tvi

# Check health
curl http://localhost:3000/api/health
```

