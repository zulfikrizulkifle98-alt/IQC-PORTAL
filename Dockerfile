# IQC Portal - one container serves the website and the REST API
# Stage 1: build the React frontend
FROM node:22-bookworm-slim AS web
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# Stage 2: run the backend (no npm packages needed, uses Node's built-in SQLite)
FROM node:22-bookworm-slim
# pdftotext/pdftoppm + tesseract are used to read uploaded supplier reports
RUN apt-get update \
 && apt-get install -y --no-install-recommends poppler-utils tesseract-ocr ca-certificates \
 && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY backend/ ./backend/
COPY --from=web /app/frontend/dist ./frontend/dist
ENV NODE_ENV=production PORT=3001 DB_PATH=data/iqc.sqlite
RUN mkdir -p /app/backend/data && chown -R node:node /app/backend/data
USER node
WORKDIR /app/backend
EXPOSE 3001
CMD ["node", "server.js"]
