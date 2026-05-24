# Deploying Book Club as a Live Web App

Your app is an Express + SQLite server with a React frontend. It needs a hosting platform that supports **Node.js** with **persistent disk storage** (for the SQLite database file).

The simplest option is **Railway**. It takes about 10 minutes from start to a live URL.

---

## Option A: Railway (Recommended)

Railway gives you a Node.js server with persistent storage, automatic deploys from GitHub, and a free trial with $5/month credit (more than enough for this app).

### Step 1: Push your code to GitHub

1. Go to [github.com/new](https://github.com/new) and create a new repository (e.g. `book-club`)
2. Set it to **Private**
3. On your computer, open a terminal in the project folder and run:

```bash
git remote add origin https://github.com/YOUR_USERNAME/book-club.git
git branch -M main
git push -u origin main
```

### Step 2: Create a Railway account

1. Go to [railway.app](https://railway.app) and sign up (you can use your GitHub account)
2. You get a free trial with $5/month credit — this app will use well under $1/month

### Step 3: Create a new project

1. Click **"New Project"**
2. Choose **"Deploy from GitHub Repo"**
3. Select your `book-club` repository
4. Railway will detect it as a Node.js project automatically

### Step 4: Add a persistent volume (for the database)

This is critical — without it, your database resets every time Railway redeploys.

1. In your Railway project, click on your service
2. Go to the **"Volumes"** tab
3. Click **"Add Volume"**
4. Set:
   - **Mount path:** `/data`
   - **Size:** 1 GB (more than enough)
5. Click **"Add"**

### Step 5: Set environment variables

In your Railway service, go to the **"Variables"** tab and add:

| Variable | Value |
|----------|-------|
| `NODE_ENV` | `production` |
| `DATABASE_PATH` | `/data/bookclub.db` |
| `PORT` | `3000` |

### Step 6: Update the app to use the DATABASE_PATH variable

Before deploying, you need a small change so the app uses the persistent volume for the database. In the file `server/storage.ts`, find the line where the database path is set and change it to:

```typescript
const dbPath = process.env.DATABASE_PATH || "./data.db";
```

And in `drizzle.config.ts`, no changes needed — that file is only used during local development.

Then commit and push:

```bash
git add -A
git commit -m "Support DATABASE_PATH env var for deployment"
git push
```

### Step 7: Configure the build and start commands

In Railway, go to your service **"Settings"** tab:

- **Build Command:** `npm install && npm run build && npx drizzle-kit push`
- **Start Command:** `npm start`

### Step 8: Deploy

Railway will automatically build and deploy when you push to GitHub. Click **"Deploy"** if it hasn't started.

Once deployed, Railway gives you a URL like `book-club-production-xxxx.up.railway.app`. You can also add a custom domain in the Settings tab.

### Step 9: Generate a public URL

1. In your service **Settings**, scroll to **"Networking"**
2. Click **"Generate Domain"**
3. You'll get a public URL — this is your live app

---

## Option B: Render

Render is another good option with a free tier (though the free tier sleeps after inactivity).

### Steps:

1. Push your code to GitHub (same as Step 1 above)
2. Go to [render.com](https://render.com) and sign up
3. Click **"New" → "Web Service"**
4. Connect your GitHub repo
5. Set:
   - **Build Command:** `npm install && npm run build && npx drizzle-kit push`
   - **Start Command:** `npm start`
6. Add a **Disk** under the service settings:
   - **Mount Path:** `/data`
   - **Size:** 1 GB
7. Add environment variables:
   - `NODE_ENV` = `production`
   - `DATABASE_PATH` = `/data/bookclub.db`
8. Deploy

**Note:** Render's free tier spins down after 15 min of inactivity, so first load can take 30-60 seconds. The paid tier ($7/month) keeps it always on.

---

## Option C: Fly.io

Fly.io is a good choice if you want the app to be fast globally, but the setup is more technical.

### Steps:

1. Install the Fly CLI: `curl -L https://fly.io/install.sh | sh`
2. Sign up: `fly auth signup`
3. In your project folder, run: `fly launch`
4. Create a volume for the database: `fly volumes create data --size 1`
5. In the generated `fly.toml`, add:
   ```toml
   [mounts]
     source = "data"
     destination = "/data"

   [env]
     NODE_ENV = "production"
     DATABASE_PATH = "/data/bookclub.db"
   ```
6. Deploy: `fly deploy`

---

## After Deployment

- **Your data persists** because the SQLite database file lives on the mounted volume
- **To update the app**, just push to GitHub — Railway/Render will auto-redeploy
- **Custom domain**: All three platforms support custom domains in their settings
- **Backups**: For Railway, you can download the volume. For extra safety, you could periodically export data via the app's API

---

## Quick Summary

| Platform | Monthly Cost | Setup Difficulty | Always On? |
|----------|-------------|-----------------|------------|
| Railway  | ~$1-5       | Easy            | Yes        |
| Render   | Free or $7  | Easy            | Paid only  |
| Fly.io   | ~$2-5       | Medium          | Yes        |

**Railway is recommended** for your use case — it's the fastest path to a live URL with persistent data.
