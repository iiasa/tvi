# Multi-stage build for TVI application
FROM node:16-alpine AS node-base

# Install Python and build dependencies
RUN apk add --no-cache \
    python3 \
    py3-pip \
    g++ \
    make \
    gdal \
    gdal-dev \
    geos \
    geos-dev \
    proj \
    proj-dev

# Set working directory
WORKDIR /app

# Copy package files
COPY src/server/package.json ./

# Install Node.js dependencies
# Note: Using npm install since package-lock.json may not exist
RUN npm install --production --no-audit

# Install Python dependencies
RUN pip3 install --no-cache-dir pyproj shapely

# Production stage
FROM node:16-alpine

# Install runtime dependencies
RUN apk add --no-cache \
    python3 \
    py3-pip \
    gdal \
    geos \
    proj \
    bash \
    curl

# Install Python dependencies
RUN pip3 install --no-cache-dir pyproj shapely

# Create app user (let system assign UID/GID to avoid conflicts)
RUN addgroup -S appuser || true && \
    adduser -S -G appuser appuser || true

# Set working directory
WORKDIR /app

# Copy node_modules from build stage
COPY --from=node-base /app/node_modules ./node_modules

# Copy application files
COPY src/server/ ./
COPY src/client/ ../client/

# Copy Python scripts and make executable
COPY src/server/bin/bbox.py /usr/local/bin/bbox
RUN chmod +x /usr/local/bin/bbox

# Create necessary directories and set ownership
RUN mkdir -p log images /STORAGE/tvi-imgs && \
    chown -R appuser:appuser /app /STORAGE/tvi-imgs || true

# Switch to app user
USER appuser

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:3000/api/health || exit 1

# Set environment
ENV NODE_ENV=prod

# Start application
CMD ["node", "--no-deprecation", "--openssl-legacy-provider", "app-tvi-cluster.js"]

