import { connectDb, disconnectDb } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { AudioFile } from '../src/models/AudioFile.js';
import { Share } from '../src/models/Share.js';
import { createUserKeyPair, hashSecret } from '../src/utils/crypto.js';

const samplePassword = 'Kryptostorage#2026';
const sampleRecovery = 'anchor brisk copper dawn ember frost garden harbor ivory jungle keystone lantern';

async function upsertUser(fullName, email, role = 'user') {
  const keys = createUserKeyPair(samplePassword);
  return User.findOneAndUpdate(
    { email },
    {
      fullName,
      email,
      role,
      emailVerified: true,
      passwordHash: await hashSecret(samplePassword),
      recoveryHash: await hashSecret(sampleRecovery),
      publicKey: keys.publicKey,
      encryptedPrivateKey: keys.encryptedPrivateKey
    },
    { upsert: true, new: true, setDefaultsOnInsert: true }
  );
}

async function seed() {
  await connectDb();
  await Promise.all([AudioFile.deleteMany({}), Share.deleteMany({})]);
  await upsertUser('Asha Rao', 'asha@example.com', 'admin');
  await upsertUser('Dev Mehta', 'dev@example.com');
  console.log('Seeded users: asha@example.com and dev@example.com');
  console.log(`Password: ${samplePassword}`);
  console.log(`Recovery phrase: ${sampleRecovery}`);
  await disconnectDb();
}

seed().catch(async (error) => {
  console.error(error);
  await disconnectDb();
  process.exit(1);
});
