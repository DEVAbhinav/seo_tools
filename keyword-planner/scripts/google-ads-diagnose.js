#!/usr/bin/env node
/**
 * Google Ads API Diagnostics
 * Checks the following:
 *  - Required env vars present
 *  - OAuth refresh token works
 *  - Lists accessible customers
 *  - Confirms target customer ID is accessible
 *  - Provides tailored remediation hints for 403 / permission issues
 */
require('dotenv').config();
const { google } = require('googleapis');

const REQUIRED = [
  'GOOGLE_ADS_CLIENT_ID',
  'GOOGLE_ADS_CLIENT_SECRET',
  'GOOGLE_ADS_REFRESH_TOKEN',
  'GOOGLE_ADS_DEVELOPER_TOKEN'
];

const missing = REQUIRED.filter((k) => !process.env[k]);
if (missing.length) {
  console.error('\n❌ Missing required environment variables:', missing.join(', '));
  process.exit(1);
}

const oauth2Client = new google.auth.OAuth2({
  clientId: process.env.GOOGLE_ADS_CLIENT_ID,
  clientSecret: process.env.GOOGLE_ADS_CLIENT_SECRET
});
oauth2Client.setCredentials({ refresh_token: process.env.GOOGLE_ADS_REFRESH_TOKEN });

async function main() {
  console.log('\n🔍 Running Google Ads diagnostics...');
  // 1. Test token exchange
  let accessToken;
  try {
    const { token } = await oauth2Client.getAccessToken();
    accessToken = token;
    if (!accessToken) throw new Error('Empty token');
    console.log('✅ Access token obtained');
  } catch (e) {
    console.error('\n❌ Failed to obtain access token:', e.message);
    console.log('\nRemediation: Ensure refresh token is valid. Re-run: npm run googleads:auth');
    process.exit(1);
  }

  const headersBase = {
    Authorization: `Bearer ${accessToken}`,
    'developer-token': process.env.GOOGLE_ADS_DEVELOPER_TOKEN,
    'Content-Type': 'application/json'
  };
  if (process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID) {
    headersBase['login-customer-id'] = process.env.GOOGLE_ADS_LOGIN_CUSTOMER_ID;
  }

  // 2. List accessible customers
  try {
    const resp = await fetch('https://googleads.googleapis.com/v19/customers:listAccessibleCustomers', {
      method: 'GET',
      headers: headersBase
    });
    const text = await resp.text();
    if (!resp.ok) {
      throw new Error(`HTTP ${resp.status} ${resp.statusText} - ${text.slice(0,200)}`);
    }
    let json;
    try { json = JSON.parse(text); } catch { throw new Error('Non-JSON response: ' + text.slice(0,120)); }
    console.log('\n✅ Accessible customers:');
    (json.resourceNames || []).forEach(c => console.log('   •', c.replace('customers/','')));

    const target = (process.env.GOOGLE_ADS_CUSTOMER_ID || '').replace(/-/g,'');
    if (target) {
      const has = (json.resourceNames || []).some(r => r.endsWith(target));
      if (has) {
        console.log(`\n✅ Target customer ID ${target} is accessible.`);
      } else {
        console.warn(`\n⚠️ Target customer ID ${target} NOT found in accessible list.`);
        console.warn('   Possible causes:');
        console.warn('   - Developer token not approved for this customer');
        console.warn('   - OAuth user not linked to the customer');
        console.warn('   - Missing login-customer-id (MCC manager) header');
      }
    }
  } catch (e) {
    console.error('\n❌ Failed to list accessible customers:', e.message);
    console.log('\nRemediation hints:');
    console.log(' - Ensure your developer token is Approved (not Pending)');
    console.log(' - Grant the OAuth user access to the Ads account');
    console.log(' - If using a manager (MCC) account, set GOOGLE_ADS_LOGIN_CUSTOMER_ID to the manager ID');
  }

  // 3. Provide tailored permission checklist
  console.log('\n🔎 Permission checklist:');
  const checklist = [
    ['Developer token status', 'Must be Approved (Basic / Standard). Pending tokens cannot access production data.'],
    ['OAuth user access', 'Login user must have at least Read access to the customer account.'],
    ['Customer ID formatting', 'Use digits only in API calls (we strip hyphens automatically).'],
    ['Login vs Customer ID', 'If using MCC, set login-customer-id to manager; customer ID is the child.'],
    ['API scope', 'Scope used: https://www.googleapis.com/auth/adwords'],
  ];
  checklist.forEach(([k,v]) => console.log(` - ${k}: ${v}`));

  console.log('\n🚀 Diagnostics complete.');
}

main().catch(e => {
  console.error('\nUnhandled diagnostics error:', e);
  process.exit(1);
});
