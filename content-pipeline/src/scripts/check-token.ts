import 'dotenv/config';
import CryptoJS from 'crypto-js';
import mongoose from 'mongoose';

const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || 'default-key-change-me';
console.log('Using ENCRYPTION_KEY:', ENCRYPTION_KEY);

function decrypt(ciphertext: string): string {
  if (!ciphertext) return '';
  try {
    const bytes = CryptoJS.AES.decrypt(ciphertext, ENCRYPTION_KEY);
    return bytes.toString(CryptoJS.enc.Utf8);
  } catch (e) {
    console.log('Decrypt error:', e);
    return ciphertext;
  }
}

async function main() {
  await mongoose.connect('mongodb://localhost:27017/content-pipeline');
  const channel = await mongoose.connection.db!.collection('channels').findOne({ name: 'gmb' });
  
  if (!channel) {
    console.log('Channel not found');
    process.exit(1);
  }

  console.log('Encrypted token starts with:', channel.credentials.accessToken.substring(0, 30));
  const decrypted = decrypt(channel.credentials.accessToken);
  console.log('Decrypted token length:', decrypted.length);
  console.log('Decrypted starts with ya29:', decrypted.startsWith('ya29.'));
  console.log('First 80 chars of decrypted:', decrypted.substring(0, 80));
  console.log('');
  console.log('FULL TOKEN:');
  console.log(decrypted);
  
  await mongoose.disconnect();
}

main();
