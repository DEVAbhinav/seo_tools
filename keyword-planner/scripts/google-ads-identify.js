#!/usr/bin/env node
/**
 * Identify Google Ads customer accounts: manager vs normal
 * Uses REST endpoints to pull customer metadata and prints classification.
 *
 * Requirements (.env):
 *  GOOGLE_ADS_CLIENT_ID
 *  GOOGLE_ADS_CLIENT_SECRET
 *  GOOGLE_ADS_REFRESH_TOKEN
 *  GOOGLE_ADS_DEVELOPER_TOKEN
 *  (Optional) GOOGLE_ADS_LOGIN_CUSTOMER_ID  -> manager account ID if calling child accounts
 *
 * Run:  npm run googleads:identify
 */
require('dotenv').config();
const { google } = require('googleapis');

const REQUIRED = [
  'GOOGLE_ADS_CLIENT_ID',
  'GOOGLE_ADS_CLIENT_SECRET',
  'GOOGLE_ADS_REFRESH_TOKEN',
  'GOOGLE_ADS_DEVELOPER_TOKEN'
];
const missing = REQUIRED.filter(k => !process.env[k]);
if (missing.length) {
  console.error('\n❌ Missing env vars:', missing.join(', '));
  process.exit(1);
}

const oauth2 = new google.auth.OAuth2({
  clientId: process.env.GOOGLE_ADS_CLIENT_ID,
  clientSecret: process.env.GOOGLE_ADS_CLIENT_SECRET
});
oauth2.setCredentials({ refresh_token: process.env.GOOGLE_ADS_REFRESH_TOKEN });

async function fetchJson(url, headers) {
  const r = await fetch(url, { headers });
  const text = await r.text();
  if (!r.ok) throw new Error(`HTTP ${r.status} ${r.statusText} - ${text.slice(0,160)}`);
  try { return JSON.parse(text); } catch { throw new Error('Non-JSON response: ' + text.slice(0,120)); }
}

function baseHeaders(token) {
  const h = {
    Authorization: `Bearer ${token}`,
    'developer-token': process.env.GOOGLE_ADS_DEVELOPER_TOKEN,
    'Content-Type': 'application/json'
  };
  if (process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID) {
    h['login-customer-id'] = process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID.replace(/-/g,'');
  }
  return h;
}

(async () => {
  console.log('\n🔎 Classifying accessible Google Ads customers...');
  const { token } = await oauth2.getAccessToken();
  if (!token) throw new Error('Failed to obtain access token');
  const headers = baseHeaders(token);

  const list = await fetchJson('https://googleads.googleapis.com/v19/customers:listAccessibleCustomers', headers);
  const ids = (list.resourceNames || []).map(r => r.replace('customers/',''));
  if (!ids.length) {
    console.log('No accessible customers returned.');
    return;
  }
  console.log(`\nAccessible IDs (${ids.length}): ${ids.join(', ')}`);

  const results = [];
  for (const id of ids) {
    const custUrl = `https://googleads.googleapis.com/v19/customers/${id}`;
    try {
      const data = await fetchJson(custUrl, headers);
      // Customer resource includes descriptive fields; 'descriptiveName' may exist; 'manager' indicates MCC
      const isManager = !!data.manager;
      results.push({ id, isManager, name: data.descriptiveName || '(no name)', currency: data.currencyCode || 'N/A' });
    } catch (e) {
      results.push({ id, error: e.message });
    }
  }

  console.log('\nClassification:');
  for (const r of results) {
    if (r.error) {
      console.log(` - ${r.id}: ❌ Error fetching details (${r.error})`);
      continue;
    }
    console.log(` - ${r.id}: ${r.isManager ? '👔 Manager (MCC)' : '📈 Normal'} | Name: ${r.name} | Currency: ${r.currency}`);
  }

  // Recommendation for which ID to use for keyword ideas
  const normalAccounts = results.filter(r => !r.error && !r.isManager);
  if (normalAccounts.length === 0) {
    console.log('\n⚠️ No normal (non-manager) accounts detected. Use a child account under the manager for keyword ideas, not the manager itself.');
  } else {
    console.log('\n✅ For generateKeywordIdeas use one of these non-manager Customer IDs:');
    normalAccounts.forEach(r => console.log('   •', r.id, '-', r.name));
  }

  if (results.some(r => r.isManager)) {
    console.log('\nIf you call child accounts through a manager, set env GOOGLE_ADS_LOGIN_CUSTOMER_ID=<managerId> and remove hyphens.');
  }

  console.log('\n🚀 Identification complete.');
})().catch(e => {
  console.error('\n❌ Identify script failed:', e.message);
  process.exit(1);
});
