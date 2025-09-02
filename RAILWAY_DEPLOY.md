# Railway Deployment Guide

## Prerequisites
1. Railway account (https://railway.app)
2. GitHub repository connected to Railway
3. Environment variables configured

## Environment Variables for Railway

Set these in the Railway dashboard under your service > Variables:

```
NODE_ENV=production
PORT=3000
VITE_STYTCH_PUBLIC_TOKEN=public-token-test-3db6b06e-8a13-46a1-a3cd-39cdd8783f19
VITE_GOOGLE_MAPS_API_KEY=AIzaSyBTO9qmR4vGizDMxOaTeRwp9x8yTe2maFo
VITE_API_BASE_URL=https://512brewing-api-production.up.railway.app/api
```

## Deployment Steps

1. **Connect Repository to Railway**
   - Go to Railway dashboard
   - Click "New Project"
   - Select "Deploy from GitHub repo"
   - Choose your repository

2. **Configure Service**
   - Railway will auto-detect the Node.js project
   - It will use the `Dockerfile` for containerized deployment
   - Build command: `npm run build`
   - Start command: `npm start`

3. **Set Environment Variables**
   - Go to your service settings
   - Add all environment variables listed above

4. **Deploy**
   - Push changes to your main branch
   - Railway will automatically build and deploy

## Custom Domain Setup

1. **Add Custom Domain**
   - Go to your service > Settings > Domains
   - Add your custom domain
   - Update DNS records as instructed

2. **Update Environment Variables**
   - Update any hardcoded URLs to use your new domain
   - Update Stytch redirect URLs if needed

## Health Check

The server includes a health check endpoint at `/health` that Railway can use to monitor the service.

## File Structure for Railway

```
ui/
├── server.js              # Express server for production
├── Dockerfile             # Container configuration
├── railway.toml           # Railway configuration
├── package.json           # Updated with production scripts
├── dist/                  # Built React app (after npm run build)
└── public/
    └── _redirects         # SPA routing configuration
```