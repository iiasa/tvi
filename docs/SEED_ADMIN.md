# Seeding Super Admin User

This guide explains how to create or update a super-admin user in the TVI system.

## Quick Start

### Using Docker Compose

```bash
# Create admin with default credentials
docker-compose --profile seed run --rm seed-admin

# Create admin with custom credentials
ADMIN_USERNAME=admin ADMIN_PASSWORD=secret123 docker-compose --profile seed run --rm seed-admin

# Generate random password
docker-compose --profile seed run --rm seed-admin node scripts/create-super-admin.js --generate-password

# Update existing admin
docker-compose --profile seed run --rm seed-admin node scripts/create-super-admin.js --update -p newpassword
```

### Using npm Scripts (Easiest)

```bash
# From src/server directory
cd src/server

# Create admin with defaults
npm run seed:admin

# Generate random password
npm run seed:admin:generate

# Update existing admin
npm run seed:admin:update -- -p newpassword
```

### Using Node.js Script Directly

```bash
# From src/server directory
cd src/server

# Basic usage
node scripts/create-super-admin.js

# With custom credentials
node scripts/create-super-admin.js -u admin -p secret123 -e admin@example.com

# Generate random password
node scripts/create-super-admin.js --generate-password

# Update existing admin
node scripts/create-super-admin.js --update -p newpassword
```

### Using Shell Script

```bash
# From project root
./scripts/seed-admin.sh

# With arguments
./scripts/seed-admin.sh -u admin -p secret123 -e admin@example.com
```

## Command Line Options

| Option | Short | Description | Default |
|--------|-------|-------------|---------|
| `--username` | `-u` | Username for super-admin | `admin` |
| `--password` | `-p` | Password for super-admin | `admin123` |
| `--email` | `-e` | Email for super-admin | `admin@tvi.local` |
| `--generate-password` | `-g` | Generate a random secure password | - |
| `--update` | - | Update existing super-admin user | - |
| `--force` | - | Force creation even if user exists | - |
| `--help` | `-h` | Show help message | - |

## Environment Variables

The script supports the following environment variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `MONGO_HOST` | MongoDB host | `localhost` |
| `MONGO_PORT` | MongoDB port | `27017` |
| `MONGO_DATABASE` | MongoDB database name | `tvi` |
| `ADMIN_USERNAME` | Default username | `admin` |
| `ADMIN_PASSWORD` | Default password | `admin123` |
| `ADMIN_EMAIL` | Default email | `admin@tvi.local` |

## Examples

### Create Default Admin

```bash
node scripts/seed-super-admin.js
```

Creates:
- Username: `admin`
- Password: `admin123`
- Email: `admin@tvi.local`
- Role: `super-admin`

### Create Custom Admin

```bash
node scripts/seed-super-admin.js \
  --username myadmin \
  --password MySecureP@ssw0rd \
  --email admin@example.com
```

### Generate Random Password

```bash
node scripts/seed-super-admin.js --generate-password
```

This will generate a 16-character random password and display it.

### Update Existing Admin

```bash
node scripts/seed-super-admin.js --update -p newpassword123
```

### Using Environment Variables

```bash
export MONGO_HOST=mongodb
export MONGO_PORT=27017
export ADMIN_USERNAME=admin
export ADMIN_PASSWORD=secret123
node scripts/seed-super-admin.js
```

### Docker Environment

```bash
# Set environment variables in .env file
echo "ADMIN_USERNAME=admin" >> .env
echo "ADMIN_PASSWORD=secret123" >> .env
echo "ADMIN_EMAIL=admin@example.com" >> .env

# Run seed script
docker-compose --profile seed run --rm seed-admin
```

## User Schema

The super-admin user is created with the following structure:

```javascript
{
  username: "admin",
  email: "admin@tvi.local",
  password: "admin123",           // Plain text (system requirement)
  passwordHash: "sha256_hash",    // SHA256 hash for Tiles API
  role: "super-admin",
  type: "admin",
  active: true,
  createdAt: Date,
  updatedAt: Date
}
```

## Security Notes

⚠️ **Important Security Considerations:**

1. **Default Password**: The default password (`admin123`) is insecure. Always change it in production.

2. **Password Storage**: Passwords are stored in plain text due to system requirements for Tiles API authentication. A SHA256 hash is also stored for compatibility.

3. **Production**: Use strong passwords and consider:
   - Using `--generate-password` to create secure passwords
   - Setting `ADMIN_PASSWORD` environment variable
   - Changing passwords regularly
   - Using secrets management in production

4. **Access Control**: Ensure MongoDB is not exposed to the public internet.

## Troubleshooting

### Connection Errors

If you see connection errors:

```bash
# Check MongoDB is running
docker-compose ps mongodb

# Check MongoDB logs
docker-compose logs mongodb

# Test connection manually
docker-compose exec mongodb mongosh tvi --eval "db.adminCommand('ping')"
```

### User Already Exists

If the user already exists:

```bash
# Update existing user
node scripts/seed-super-admin.js --update -p newpassword

# Or force creation
node scripts/seed-super-admin.js --force -u newadmin -p password
```

### Permission Errors

If you get permission errors:

```bash
# Make script executable
chmod +x scripts/seed-admin.sh

# Check file permissions
ls -la src/server/scripts/seed-super-admin.js
```

## Integration with Docker Compose

The seed script can be run automatically after MongoDB is ready:

```yaml
# In docker-compose.yml
services:
  seed-admin:
    # ... configuration ...
    depends_on:
      mongodb:
        condition: service_healthy
```

Run with:

```bash
docker-compose --profile seed up seed-admin
```

## Verification

After seeding, verify the admin user:

```bash
# Using MongoDB shell
docker-compose exec mongodb mongosh tvi
```

```javascript
// In MongoDB shell
db.users.findOne({ role: "super-admin" })
```

Or test login via API:

```bash
curl -X POST http://localhost:3000/api/admin/login \
  -H "Content-Type: application/json" \
  -d '{"username": "admin", "password": "admin123"}'
```

## Related Documentation

- [Docker Setup Guide](DOCKER_SETUP.md)
- [Tiles API Authentication](TILES_API_AUTH.md)
- [Admin Login Documentation](../TILES_API_AUTH.md)

