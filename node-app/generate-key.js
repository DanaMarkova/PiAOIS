const crypto = require('crypto');

console.log('🔑 Generating encryption keys...\n');

// Генерация простого строкового ключа (32 символа)
const simpleKey = crypto.randomBytes(32).toString('base64').slice(0, 32);
console.log('✅ Simple string key (32 characters):');
console.log(simpleKey);
console.log('For .env:');
console.log(`ENCRYPTION_KEY=${simpleKey}`);

console.log('\n⚠️  Choose one key format and add it to your .env file!');
console.log('⚠️  Keep this key safe! If you lose it, you cannot decrypt your data!');