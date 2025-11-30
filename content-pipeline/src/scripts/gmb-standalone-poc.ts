import 'dotenv/config';
import readline from 'readline';
import { google } from 'googleapis';

async function ask(question: string): Promise<string> {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function main() {
  console.log('=== GMB STANDALONE POC ===\n');

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const redirectUri = 'http://localhost:4000/api/v1/channels/google/callback';

  if (!clientId || !clientSecret) {
    console.error('GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET missing in .env');
    process.exit(1);
  }

  const oauth2Client = new google.auth.OAuth2(clientId, clientSecret, redirectUri);

  const authUrl = oauth2Client.generateAuthUrl({
    access_type: 'offline',
    prompt: 'consent',
    scope: ['https://www.googleapis.com/auth/business.manage'],
    state: 'gmb-poc',
  });

  console.log('1. Open this URL in your browser and complete consent:\n');
  console.log(authUrl + '\n');

  const code = await ask('2. Paste the "code" query param from the callback URL here:\n> ');

  console.log('\n3. Exchanging code for tokens...');
  const { tokens } = await oauth2Client.getToken(code);
  oauth2Client.setCredentials(tokens);

  console.log('   Access token len:', tokens.access_token?.length);
  console.log('   Refresh token len:', tokens.refresh_token?.length);
  console.log('   Expiry:', tokens.expiry_date ? new Date(tokens.expiry_date).toISOString() : 'none');

  const accessToken = tokens.access_token;
  if (!accessToken) {
    console.error('\n✗ No access_token returned. Check OAuth client + scopes.');
    process.exit(1);
  }

  console.log('\n4. Listing accounts via API...');
  const accountManagement = google.mybusinessaccountmanagement({
    version: 'v1',
    auth: oauth2Client,
  });

  const accountsResp = await accountManagement.accounts.list();
  const accounts = accountsResp.data.accounts || [];
  console.log('   Accounts count:', accounts.length);
  accounts.forEach((a) => {
    console.log('   -', a.name, '| type:', a.type, '| name:', a.accountName);
  });

  if (!accounts.length) {
    console.error('\n✗ No Business Profile accounts on this Google user.');
    process.exit(1);
  }

  const accountName = accounts[0].name!;
  console.log('\nUsing account:', accountName);

  console.log('\n5. Listing locations for account...');
  const businessInfo = google.mybusinessbusinessinformation({
    version: 'v1',
    auth: oauth2Client,
  });

  const locationsResp = await businessInfo.accounts.locations.list({
    parent: accountName,
    readMask: 'name,title,storefrontAddress',
  });

  const locations = locationsResp.data.locations || [];
  console.log('   Locations count:', locations.length);
  locations.forEach((loc) => {
    console.log('   -', loc.name, '|', loc.title);
  });

  if (!locations.length) {
    console.error('\n✗ No locations found on this account.');
    process.exit(1);
  }

  const locationName = locations[0].name!;
  console.log('\nUsing location:', locationName);

  console.log('\n6. Creating dummy local post (v4)...');
  const postUrl = `https://mybusiness.googleapis.com/v4/${accountName}/${locationName}/localPosts`;

  const postBody = {
    languageCode: 'en',
    summary: '🧪 Test post from standalone GMB POC - ' + new Date().toISOString(),
    topicType: 'STANDARD',
  };

  console.log('   URL:', postUrl);
  console.log('   Body:', JSON.stringify(postBody));

  const res = await fetch(postUrl, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(postBody),
  });

  console.log('   Status:', res.status, res.statusText);
  const text = await res.text();
  console.log('   Body:', text);

  if (res.ok) {
    console.log('\n✅ POC SUCCESS: post created.');
  } else {
    console.log('\n⚠️ POC FAILED: see Google response above for exact reason.');
  }

  console.log('\n=== DONE ===');
}

main().catch((err) => {
  console.error('Fatal error:', err?.message || err);
  process.exit(1);
});
