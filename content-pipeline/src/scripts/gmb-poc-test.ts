/**
 * GMB API POC Test Script
 * 
 * Tests the GMB API directly with tokens from DB
 */

import 'dotenv/config';
import mongoose from 'mongoose';
import CryptoJS from 'crypto-js';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-key-change-me';
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/content-pipeline';

function decrypt(ciphertext: string): string {
  if (!ciphertext) return '';
  try {
    const bytes = CryptoJS.AES.decrypt(ciphertext, ENCRYPTION_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch {
    return ciphertext;
  }
}

async function main() {
  console.log('=== GMB POC TEST ===\n');

  // Step 1: Connect to MongoDB
  console.log('1. Connecting to MongoDB...');
  await mongoose.connect(MONGODB_URI);
  console.log('   ✓ Connected\n');

  // Step 2: Get GMB channel from DB
  console.log('2. Getting GMB channel from DB...');
  const channel = await mongoose.connection.db!.collection('channels').findOne({ name: 'gmb' });
  if (!channel) {
    console.error('   ✗ GMB channel not found!');
    process.exit(1);
  }
  console.log('   ✓ Found GMB channel, status:', channel.status);

  // Step 3: Decrypt tokens
  console.log('\n3. Decrypting tokens...');
  const accessToken = decrypt(channel.credentials.accessToken);
  const refreshToken = decrypt(channel.credentials.refreshToken);
  console.log('   ✓ Access token length:', accessToken.length);
  console.log('   ✓ Refresh token length:', refreshToken.length);
  
  // Check token expiry
  const tokenExpiry = channel.credentials.tokenExpiry;
  const isExpired = !tokenExpiry || new Date(tokenExpiry) < new Date();
  console.log('   Token expiry:', tokenExpiry);
  console.log('   Is expired:', isExpired);

  // Use the current access token directly (it was just refreshed during OAuth)
  console.log('\n4. Testing API with current access token...');
  
  try {
    // Step 5: List accounts using direct fetch (to avoid googleapis retry behavior)
    console.log('\n5. Listing GMB accounts...');
    
    const accountsResponse = await fetch('https://mybusinessaccountmanagement.googleapis.com/v1/accounts', {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
      }
    });
    
    console.log('   Response status:', accountsResponse.status, accountsResponse.statusText);
    
    if (!accountsResponse.ok) {
      const errorText = await accountsResponse.text();
      console.error('   ✗ Error:', errorText);
      await mongoose.disconnect();
      return;
    }
    
    const accountsData = await accountsResponse.json() as { accounts?: Array<{ name?: string; type?: string; accountName?: string }> };
    const accounts = accountsData.accounts || [];
    console.log('   ✓ Found', accounts.length, 'account(s)');
    
    for (const account of accounts) {
      console.log('   - Account:', account.name, '| Type:', account.type, '| Name:', account.accountName);
    }

    if (accounts.length === 0) {
      console.log('   ✗ No accounts found!');
      await mongoose.disconnect();
      return;
    }

    const accountName = accounts[0].name!;
    console.log('\n   Using account:', accountName);

    // Step 6: List locations for the first account
    console.log('\n6. Listing locations for account...');
    
    const locationsResponse = await fetch(
      `https://mybusinessbusinessinformation.googleapis.com/v1/${accountName}/locations?readMask=name,title,storefrontAddress`, 
      {
        headers: {
          'Authorization': `Bearer ${accessToken}`,
        }
      }
    );
    
    console.log('   Response status:', locationsResponse.status, locationsResponse.statusText);
    
    if (!locationsResponse.ok) {
      const errorText = await locationsResponse.text();
      console.error('   ✗ Error:', errorText);
      await mongoose.disconnect();
      return;
    }

    const locationsData = await locationsResponse.json() as { locations?: Array<{ name?: string; title?: string; storefrontAddress?: any }> };
    const locations = locationsData.locations || [];
    console.log('   ✓ Found', locations.length, 'location(s)');
    
    for (const loc of locations) {
      console.log('   - Location:', loc.name, '| Title:', loc.title);
    }

    if (locations.length === 0) {
      console.log('   ✗ No locations found!');
      await mongoose.disconnect();
      return;
    }

    const locationName = locations[0].name!;
    console.log('\n   Using location:', locationName);

    // Step 7: Create a test post
    console.log('\n7. Creating a TEST post...');
    
    // Try the v4 API (localPosts)
    const postUrl = `https://mybusiness.googleapis.com/v4/${accountName}/${locationName}/localPosts`;
    console.log('   URL:', postUrl);
    
    const postBody = {
      languageCode: 'en',
      summary: '🧪 Test post from Content Pipeline POC - ' + new Date().toLocaleString(),
      topicType: 'STANDARD'
    };
    console.log('   Body:', JSON.stringify(postBody));
    
    const postResponse = await fetch(postUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(postBody)
    });

    console.log('   Response status:', postResponse.status, postResponse.statusText);
    const responseText = await postResponse.text();
    console.log('   Response body:', responseText);

    if (postResponse.ok) {
      console.log('\n   ✅ POST CREATED SUCCESSFULLY!');
    } else {
      console.log('\n   ✗ Post failed');
      console.log('   This might be expected - the localPosts API may require different permissions or format');
    }

  } catch (error: any) {
    console.error('   ✗ Error:', error.message);
  }

  await mongoose.disconnect();
  console.log('\n=== DONE ===');
}

main().catch(console.error);
