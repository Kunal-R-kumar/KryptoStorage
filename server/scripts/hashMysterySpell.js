import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { hashSecret } from '../src/utils/crypto.js';

const input = createInterface({ input: stdin, output: stdout });
try {
  const magicspell = await input.question('Enter the mystery spell: ');
  if (!magicspell) throw new Error('The mystery spell cannot be empty.');
  console.log(`MYSTERY_SPELL_HASH=${await hashSecret(magicspell)}`);
} finally {
  input.close();
}
