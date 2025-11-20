#!/usr/bin/env node
/*
 * Google Ads OAuth Helper
 * -----------------------
 * 1. Ensure the following are set in your .env file (or exported):
 *    - GOOGLE_ADS_CLIENT_ID
 *    - GOOGLE_ADS_CLIENT_SECRET
 * 2. Add the redirect URI below to your Google Cloud Console OAuth credentials:
 *      http://localhost:5173/oauth2callback
 * 3. Run:  npm run googleads:auth
 * 4. Browser will open. Approve consent. You will be redirected locally and the script
 *    will print your refresh token. Add it to .env as GOOGLE_ADS_REFRESH_TOKEN.
 */

require('dotenv').config();
const http = require('http');
const { google } = require('googleapis');
const { spawn } = require('child_process');

const CLIENT_ID = process.env.GOOGLE_ADS_CLIENT_ID;
const CLIENT_SECRET = process.env.GOOGLE_ADS_CLIENT_SECRET;
const PORT = 5173;
const REDIRECT_URI = `http://localhost:${PORT}/oauth2callback`;
const SCOPES = ['https://www.googleapis.com/auth/adwords'];

if (!CLIENT_ID || !CLIENT_SECRET) {
  console.error('\n❌ Missing GOOGLE_ADS_CLIENT_ID or GOOGLE_ADS_CLIENT_SECRET in environment.');
  process.exit(1);
}

const oauth2Client = new google.auth.OAuth2(CLIENT_ID, CLIENT_SECRET, REDIRECT_URI);

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  prompt: 'consent',
  scope: SCOPES
});

console.log('\n🔐 Starting Google Ads OAuth flow...');
console.log('➡  Opening browser (if it does not open, copy the URL below):\n');
console.log(authUrl + '\n');

try {
  // macOS 'open', Linux 'xdg-open', Windows 'start'
  const opener = process.platform === 'darwin' ? 'open' : process.platform === 'win32' ? 'start' : 'xdg-open';
  spawn(opener, [authUrl], { stdio: 'ignore', shell: true });
} catch (_) {
  // ignore browser open failure
}

const server = http.createServer(async (req, res) => {
  if (!req.url) return;
  if (req.url.startsWith('/oauth2callback')) {
    const url = new URL(req.url, `http://localhost:${PORT}`);
    const code = url.searchParams.get('code');
    const error = url.searchParams.get('error');

    if (error) {
      console.error('\n❌ OAuth error:', error);
      res.writeHead(400, { 'Content-Type': 'text/plain' });
      res.end('OAuth error. Check the terminal.');
      server.close();
      return;
    }

    if (!code) {
      res.writeHead(400, { 'Content-Type': 'text/plain' });
      res.end('Missing code parameter.');
      return;
    }

    try {
      const { tokens } = await oauth2Client.getToken(code);
      if (!tokens.refresh_token) {
        console.error('\n⚠️ No refresh_token returned. Ensure you used prompt=consent and the account hasn\'t previously granted permanent access.');
      } else {
        console.log('\n✅ Successfully obtained refresh token:\n');
        console.log('GOOGLE_ADS_REFRESH_TOKEN=' + tokens.refresh_token + '\n');
        console.log('Add the above line to your .env file and restart the dev server.');
      }
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end('Authentication complete. You can close this tab and return to the terminal.');
    } catch (e) {
      console.error('\n❌ Failed to exchange code for tokens:', e.message);
      res.writeHead(500, { 'Content-Type': 'text/plain' });
      res.end('Token exchange failed. Check terminal.');
    } finally {
      server.close();
    }
  } else {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('OAuth helper active. Navigate to /oauth2callback via Google redirect.');
  }
});

server.listen(PORT, () => {
  console.log(`🌐 Local listener ready on ${REDIRECT_URI}`);
});
