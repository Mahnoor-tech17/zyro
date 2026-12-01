import bcrypt from 'bcryptjs';

const password = process.argv[2];
if (!password) {
  console.log('Usage: node hash.mjs NAYA_PASSWORD');
  process.exit(1);
}
console.log(await bcrypt.hash(password, 12));