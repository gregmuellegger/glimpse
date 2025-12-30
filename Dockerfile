FROM node:22-alpine

WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm ci --only=production

# Copy source files
COPY src/ src/
COPY bin/ bin/

# Copy built client bundle
COPY dist/ dist/

# Default port
EXPOSE 5050

# Default command: serve /data directory
ENTRYPOINT ["node", "bin/glimpse.js", "--no-open", "--host", "0.0.0.0"]
CMD ["/data"]
