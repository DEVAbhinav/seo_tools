# Google OAuth Setup Guide for Content Pipeline Manager

## Quick Reference

| Setting | Value |
|---------|-------|
| **Google Cloud Console** | https://console.cloud.google.com |
| **Redirect URI for GMB** | `http://localhost:4000/api/v1/channels/google/callback` |
| **Redirect URI for YouTube** | `http://localhost:4000/api/v1/channels/google/callback` |

---

## Step 1: Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Click the project dropdown at the top → **New Project**
3. Enter project name: `Content Pipeline Manager`
4. Click **Create**
5. Wait for project creation, then select it

---

## Step 2: Enable APIs

Navigate to **APIs & Services** → **Library** and enable:

### For Google My Business:
- ✅ **My Business Account Management API**
- ✅ **My Business Business Information API**  
- ✅ **My Business Verifications API** (optional)

### For YouTube:
- ✅ **YouTube Data API v3**

---

## Step 3: Configure OAuth Consent Screen

1. Go to **APIs & Services** → **OAuth consent screen**
2. Choose **External** → Click **Create**

### Basic Info:
- **App name**: `Content Pipeline Manager`
- **User support email**: Your email
- **App logo**: Optional
- **App domain**: Leave blank for development
- **Developer contact**: Your email

3. Click **Save and Continue**

### Scopes:
Click **Add or Remove Scopes** and add:
```
https://www.googleapis.com/auth/business.manage
https://www.googleapis.com/auth/youtube
https://www.googleapis.com/auth/youtube.upload
```

4. Click **Save and Continue**

### Test Users:
- Add your Gmail address that you'll use for testing
- Click **Save and Continue**

---

## Step 4: Create OAuth Credentials

1. Go to **APIs & Services** → **Credentials**
2. Click **+ Create Credentials** → **OAuth client ID**

### Configure:
- **Application type**: Web application
- **Name**: `Content Pipeline Web Client`

### Authorized redirect URIs:
Add this URI:
```
http://localhost:4000/api/v1/channels/google/callback
```

3. Click **Create**

### ⚠️ IMPORTANT: Copy These Values!
- **Client ID**: `xxxxxxxx.apps.googleusercontent.com`
- **Client Secret**: `GOCSPX-xxxxxxxx`

---

## Step 5: Create Your .env File

```bash
cd /Users/britz/Desktop/Code/seo_tools/content-pipeline
cp .env.example .env
```

Edit `.env` and add your credentials:

```env
# Google OAuth
GOOGLE_CLIENT_ID=paste-your-client-id-here.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=paste-your-client-secret-here

# Use this single redirect URI for both GMB and YouTube
GOOGLE_REDIRECT_URI=http://localhost:4000/api/v1/channels/google/callback

# Database
MONGODB_URI=mongodb://localhost:27017/content-pipeline
REDIS_HOST=localhost
REDIS_PORT=6379

# Frontend
FRONTEND_URL=http://localhost:3001
```

---

## Step 6: Start Services

### Start MongoDB & Redis:
```bash
# Using Docker (recommended)
docker run -d -p 27017:27017 --name mongodb mongo:7
docker run -d -p 6379:6379 --name redis redis:7

# Or use Homebrew on Mac
brew services start mongodb-community
brew services start redis
```

### Start Backend:
```bash
cd /Users/britz/Desktop/Code/seo_tools/content-pipeline
npm run dev
```

### Start Frontend:
```bash
cd /Users/britz/Desktop/Code/seo_tools/content-pipeline/frontend
npm run dev -- -p 3001
```

---

## Step 7: Connect Your Google Account

1. Open http://localhost:3001/channels
2. Click **Connect** on **Google My Business**
3. You'll be redirected to Google
4. Sign in with the Gmail you added as a test user
5. Grant permissions
6. You'll be redirected back with status = "Connected"

---

## Troubleshooting

### "Access Denied" Error
- Make sure your Gmail is added as a **Test User** in OAuth consent screen
- The app is in "Testing" mode, only test users can access it

### "Redirect URI Mismatch" Error
- Double-check the redirect URI in Google Console matches exactly:
  `http://localhost:4000/api/v1/channels/google/callback`
- No trailing slash!

### "Invalid Client" Error
- Verify GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env are correct
- Restart the backend after changing .env

### MongoDB/Redis Connection Error
- Make sure Docker containers are running: `docker ps`
- Or verify local services: `brew services list`

---

## Production Deployment

For production, update:

1. **Authorized redirect URIs** in Google Console:
   ```
   https://yourdomain.com/api/v1/channels/google/callback
   ```

2. **OAuth consent screen**:
   - Add your domain
   - Submit for verification (required for production)

3. **.env on server**:
   ```env
   GOOGLE_REDIRECT_URI=https://yourdomain.com/api/v1/channels/google/callback
   FRONTEND_URL=https://yourdomain.com
   ```
