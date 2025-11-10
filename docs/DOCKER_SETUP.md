# TVI Docker Deployment Guide

This guide explains how to deploy the TVI (Temporal Visual Inspection) application using Docker and Docker Compose.

## Prerequisites

- Docker Engine 20.10 or higher
- Docker Compose 2.0 or higher
- At least 4GB of available RAM
- At least 10GB of available disk space

## Quick Start

### 1. Clone the Repository

```bash
git clone <repository-url>
cd tvi
```

### 2. Configure Environment Variables

Copy the example environment file and customize it:

```bash
cp env.example .env
```

Edit `.env` with your configuration:

```bash
# Application Configuration
NODE_ENV=prod
APP_PORT=3000

# MongoDB Configuration
MONGO_HOST=mongodb
MONGO_PORT=27017
MONGO_DATABASE=tvi

# Tiles API Configuration
TILES_API_URL=http://tiles-api:8080

# Planet API Credentials (optional)
PLANET_CREDENTIALS=your-planet-api-key

# GDAL Temporary Directory
IMG_GDAL_TMP_DIR=/tmp
```

### 3. Build and Start Services

```bash
docker-compose up -d
```

This will:
- Build the TVI application image
- Start MongoDB container
- Start TVI application container
- Create necessary volumes for data persistence

### 4. Seed Super Admin User

Create the initial super-admin user:

```bash
# Using default credentials (admin/admin123)
docker-compose --profile seed run --rm seed-admin

# Or with custom credentials
ADMIN_USERNAME=admin ADMIN_PASSWORD=yourpassword docker-compose --profile seed run --rm seed-admin

# Or using npm script inside container
docker-compose exec tvi npm run seed:admin
```

See [SEED_ADMIN.md](SEED_ADMIN.md) for more options.

### 5. Verify Installation

Check if containers are running:

```bash
docker-compose ps
```

Check application logs:

```bash
docker-compose logs -f tvi
```

Access the application at: `http://localhost:3000`

## Configuration Details

### Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `NODE_ENV` | Node environment (dev/prod) | `prod` | No |
| `APP_PORT` | Application port | `3000` | No |
| `MONGO_HOST` | MongoDB hostname | `mongodb` | Yes |
| `MONGO_PORT` | MongoDB port | `27017` | Yes |
| `MONGO_DATABASE` | MongoDB database name | `tvi` | Yes |
| `TILES_API_URL` | Tiles API base URL | `http://tiles-api:8080` | Yes |
| `PLANET_CREDENTIALS` | Planet API credentials | - | No |
| `IMG_GDAL_TMP_DIR` | GDAL temporary directory | `/tmp` | No |

### Volumes

The following volumes are created for data persistence:

- `mongodb-data`: MongoDB database files
- `mongodb-config`: MongoDB configuration files
- `tvi-storage`: Application image storage (`/STORAGE/tvi-imgs`)

Local volumes (mounted from host):
- `./src/server/log`: Application logs
- `./src/server/images`: Application images

### Ports

- `3000`: TVI application (configurable via `APP_PORT`)
- `27017`: MongoDB (configurable via `MONGO_PORT`)

## Production Deployment

### 1. Security Considerations

#### Change Default Passwords

If using the default admin user, change the password:

```bash
docker-compose exec mongodb mongosh tvi
```

```javascript
db.users.update(
  { username: "admin" },
  { $set: { password: "your-secure-password" } }
)
```

#### Use Environment-Specific Secrets

Never commit `.env` files to version control. Use Docker secrets or a secrets management service in production.

#### Network Security

- Use a reverse proxy (nginx, Traefik) in front of the application
- Enable HTTPS/TLS
- Restrict MongoDB port exposure to internal networks only
- Use Docker networks to isolate services

### 2. Resource Limits

Add resource limits to `docker-compose.yml`:

```yaml
services:
  tvi:
    deploy:
      resources:
        limits:
          cpus: '2'
          memory: 2G
        reservations:
          cpus: '1'
          memory: 1G
  mongodb:
    deploy:
      resources:
        limits:
          cpus: '1'
          memory: 2G
        reservations:
          cpus: '0.5'
          memory: 1G
```

### 3. Health Checks

Health checks are configured by default. Monitor container health:

```bash
docker-compose ps
```

### 4. Logging

Configure log rotation in `docker-compose.yml`:

```yaml
services:
  tvi:
    logging:
      driver: "json-file"
      options:
        max-size: "10m"
        max-file: "3"
```

### 5. Backup Strategy

#### MongoDB Backup

Create a backup script:

```bash
#!/bin/bash
docker-compose exec -T mongodb mongodump --archive --db=tvi > backup-$(date +%Y%m%d-%H%M%S).archive
```

Restore from backup:

```bash
docker-compose exec -T mongodb mongorestore --archive < backup-YYYYMMDD-HHMMSS.archive
```

#### Volume Backup

```bash
docker run --rm -v tvi_mongodb-data:/data -v $(pwd):/backup alpine tar czf /backup/mongodb-backup.tar.gz /data
```

## Development Setup

### 1. Development Mode

For development, use:

```bash
NODE_ENV=dev docker-compose up
```

This will:
- Use development configuration
- Enable hot-reload (if configured)
- Show more verbose logging

### 2. Mount Source Code

For live code changes, modify `docker-compose.yml`:

```yaml
services:
  tvi:
    volumes:
      - ./src:/app/src
      - ./src/server/node_modules:/app/node_modules
```

**Note**: This may impact performance. Use only for development.

### 3. Access MongoDB Shell

```bash
docker-compose exec mongodb mongosh tvi
```

## Troubleshooting

### Container Won't Start

1. Check logs:
   ```bash
   docker-compose logs tvi
   ```

2. Verify environment variables:
   ```bash
   docker-compose config
   ```

3. Check MongoDB connectivity:
   ```bash
   docker-compose exec tvi ping mongodb
   ```

### MongoDB Connection Issues

1. Verify MongoDB is running:
   ```bash
   docker-compose ps mongodb
   ```

2. Check MongoDB logs:
   ```bash
   docker-compose logs mongodb
   ```

3. Test connection:
   ```bash
   docker-compose exec mongodb mongosh --eval "db.adminCommand('ping')"
   ```

### Application Errors

1. Check application logs:
   ```bash
   docker-compose logs -f tvi
   ```

2. Verify environment variables are set:
   ```bash
   docker-compose exec tvi env | grep MONGO
   ```

3. Check file permissions:
   ```bash
   docker-compose exec tvi ls -la /app/log
   ```

### Performance Issues

1. Monitor resource usage:
   ```bash
   docker stats
   ```

2. Check MongoDB indexes:
   ```bash
   docker-compose exec mongodb mongosh tvi --eval "db.getCollectionNames().forEach(c => printjson(db[c].getIndexes()))"
   ```

3. Review application logs for slow queries

### Port Already in Use

If port 3000 is already in use:

1. Change the port in `.env`:
   ```bash
   APP_PORT=3001
   ```

2. Restart services:
   ```bash
   docker-compose down
   docker-compose up -d
   ```

## Maintenance

### Update Application

```bash
# Pull latest changes
git pull

# Rebuild and restart
docker-compose build --no-cache tvi
docker-compose up -d
```

### Clean Up

Remove stopped containers and unused images:

```bash
docker-compose down
docker system prune -a
```

**Warning**: This will remove unused images. Use with caution.

### View Logs

```bash
# All services
docker-compose logs -f

# Specific service
docker-compose logs -f tvi

# Last 100 lines
docker-compose logs --tail=100 tvi
```

## MongoDB Web Interface (Mongo Express)

Mongo Express is included as an optional service for managing MongoDB through a web interface.

### Start Mongo Express

```bash
# Start with tools profile
docker-compose --profile tools up -d mongo-express

# Or start all services including tools
docker-compose --profile tools up -d
```

### Access Mongo Express

Open http://localhost:8081 in your browser.

Default credentials:
- Username: `admin` (set via `MONGO_EXPRESS_USERNAME`)
- Password: `admin` (set via `MONGO_EXPRESS_PASSWORD`)

### Configuration

Edit `.env` to customize:

```bash
MONGO_EXPRESS_PORT=8081
MONGO_EXPRESS_USERNAME=admin
MONGO_EXPRESS_PASSWORD=your-secure-password
MONGO_EXPRESS_ENABLE_ADMIN=true
```

### Security Notes

⚠️ **Important**: 
- Change default credentials in production
- Consider restricting access to internal networks only
- Mongo Express should not be exposed to the public internet

## Integration with External Services

### Tiles API

The TVI application requires a Tiles API service. Configure the URL in `.env`:

```bash
TILES_API_URL=http://your-tiles-api-host:8080
```

If running Tiles API in Docker, add it to `docker-compose.yml`:

```yaml
services:
  tiles-api:
    image: your-tiles-api-image
    networks:
      - tvi-network
```

### External MongoDB

To use an external MongoDB instance:

1. Remove MongoDB service from `docker-compose.yml`
2. Update `MONGO_HOST` in `.env` to point to external host
3. Ensure network connectivity

### Redis (Optional)

If using Redis for caching, add to `docker-compose.yml`:

```yaml
services:
  redis:
    image: redis:7-alpine
    networks:
      - tvi-network
```

## Monitoring

### Health Checks

Health check endpoint: `http://localhost:3000/api/health`

### Metrics

Monitor container metrics:

```bash
docker stats tvi-app tvi-mongodb
```

## Support

For issues and questions:
- Check application logs
- Review MongoDB logs
- Consult project documentation
- Open an issue on the project repository

## Additional Resources

- [Docker Documentation](https://docs.docker.com/)
- [Docker Compose Documentation](https://docs.docker.com/compose/)
- [MongoDB Docker Image](https://hub.docker.com/_/mongo)
- [Node.js Docker Best Practices](https://github.com/nodejs/docker-node/blob/main/docs/BestPractices.md)

