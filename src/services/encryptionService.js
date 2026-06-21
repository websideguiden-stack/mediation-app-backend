const crypto = require('crypto');

// Derive encryption key from pairing password (both parties have same password)
function deriveKeyFromPassword(password) {
  // Use SHA-256 to derive a 32-byte key from password
  return crypto
    .createHash('sha256')
    .update(password)
    .digest();
}

// Encrypt message with AES-256-CBC
function encryptMessage(plaintext, password) {
  const key = deriveKeyFromPassword(password);
  const iv = crypto.randomBytes(16); // Random initialization vector

  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');

  // Return IV + encrypted data (IV needs to be sent with encrypted data)
  return iv.toString('hex') + ':' + encrypted;
}

// Decrypt message with AES-256-CBC
function decryptMessage(encryptedData, password) {
  const key = deriveKeyFromPassword(password);

  // Split IV and encrypted data
  const [ivHex, encrypted] = encryptedData.split(':');
  const iv = Buffer.from(ivHex, 'hex');

  const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}

module.exports = {
  deriveKeyFromPassword,
  encryptMessage,
  decryptMessage,
};
