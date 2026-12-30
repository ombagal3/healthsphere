# HealthSphere — Production Deployment Guide

This guide outlines deployment options for HealthSphere across containerized, cloud, and VPS environments.

---

## 1. Prerequisites

- **Node.js**: v18.0.0 or higher (v20+ LTS recommended)
- **Database**: MongoDB Atlas or self-hosted MongoDB 6.0+
- **Process Manager**: PM2, Docker, or Kubernetes
- **Reverse Proxy**: NGINX or Cloudflare with SSL termination
- **Storage**: Persistent local disk storage or AWS S3 compatible bucket

---

## 2. Environment Variables Checklist

Configure the following environment variables in `server/.env`:

```env
# Application Mode
NODE_ENV=production
PORT=5000

# Client App URL (Matches your domain)
CLIENT_URL=https://healthsphere.yourdomain.com

# Database
MONGODB_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/healthsphere?retryWrites=true&w=majority

# JWT Authentication
JWT_SECRET=generate_a_random_64_character_hex_string_here_for_production
JWT_EXPIRES_IN=7d

# File Storage
STORAGE_PROVIDER=local
UPLOAD_PATH=/var/data/healthsphere/uploads/private
MAX_FILE_SIZE_MB=25

# Email SMTP (Optional for alerts)
SMTP_HOST=smtp.mailgun.org
SMTP_PORT=587
SMTP_USER=postmaster@yourdomain.com
SMTP_PASS=your_production_smtp_password
SMTP_FROM="HealthSphere Notifications <no-reply@yourdomain.com>"
```

---

## 3. Production Build Instructions

### A. Server Setup
```bash
cd server
npm ci --omit=dev
npm run seed  # Run once to populate initial demo organization & accounts (optional)
```

### B. Client Build
```bash
cd ../client
npm ci
npm run build
```
The compiled SPA bundle will be generated in `client/dist`.

---

## 4. Serving with NGINX

Example NGINX virtual host configuration:

```nginx
server {
    listen 80;
    server_name healthsphere.yourdomain.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name healthsphere.yourdomain.com;

    ssl_certificate /etc/letsencrypt/live/healthsphere.yourdomain.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/healthsphere.yourdomain.com/privkey.pem;

    # Frontend SPA
    location / {
        root /var/www/healthsphere/client/dist;
        index index.html;
        try_files $uri $uri/ /index.html;
    }

    # Backend API & Authentication
    location /api/ {
        proxy_pass http://127.0.0.1:5000/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        client_max_body_size 25M;
    }
}
```

---

## 5. Process Supervision with PM2

To run the Node.js API with automated zero-downtime restarts:

```bash
cd server
pm2 start src/server.js --name "healthsphere-api" -i max
pm2 save
pm2 startup
```

---

## 6. Docker Deployment (Optional)

HealthSphere can be bundled into a standard multi-stage container:

```dockerfile
# Backend Dockerfile
FROM node:20-alpine AS backend
WORKDIR /app
COPY server/package*.json ./
RUN npm ci --omit=dev
COPY server/ ./
EXPOSE 5000
CMD ["node", "src/server.js"]
```
