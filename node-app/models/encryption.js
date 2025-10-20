const crypto = require('crypto');

class EncryptionService {
    constructor() {
        // Получаем ключ из env переменных
        const keyHex = process.env.ENCRYPTION_KEY || 'default32byteencryptionkey123456789012';
        
        // Конвертируем hex строку в Buffer
        if (keyHex.length === 64 && /^[0-9a-fA-F]+$/.test(keyHex)) {
            // Это hex строка (64 символа = 32 байта)
            this.encryptionKey = Buffer.from(keyHex, 'hex');
        } else if (keyHex.length === 32) {
            // Это обычная строка длиной 32 символа
            this.encryptionKey = Buffer.from(keyHex);
        } else {
            // Генерируем ключ из строки с дополнением
            const keyBuffer = Buffer.alloc(32);
            Buffer.from(keyHex).copy(keyBuffer);
            this.encryptionKey = keyBuffer;
        }
        
        // Проверяем длину ключа
        if (this.encryptionKey.length !== 32) {
            console.error('Key length:', this.encryptionKey.length);
            throw new Error('Encryption key must be exactly 32 bytes long');
        }
        
        this.algorithm = 'aes-256-cbc';
        this.ivLength = 16; // Для AES
        
        console.log('🔐 Encryption service initialized');
    }

    // Шифрование данных
    encrypt(text) {
        try {
            const iv = crypto.randomBytes(this.ivLength);
            const cipher = crypto.createCipheriv(this.algorithm, this.encryptionKey, iv);
            
            let encrypted = cipher.update(text, 'utf8', 'hex');
            encrypted += cipher.final('hex');
            
            // Возвращаем IV + зашифрованные данные
            return iv.toString('hex') + ':' + encrypted;
        } catch (error) {
            console.error('Encryption error:', error);
            throw error;
        }
    }

    // Дешифрование данных
    decrypt(encryptedText) {
        try {
            const parts = encryptedText.split(':');
            if (parts.length !== 2) {
                throw new Error('Invalid encrypted text format');
            }
            
            const iv = Buffer.from(parts[0], 'hex');
            const encrypted = parts[1];
            const decipher = crypto.createDecipheriv(this.algorithm, this.encryptionKey, iv);
            
            let decrypted = decipher.update(encrypted, 'hex', 'utf8');
            decrypted += decipher.final('utf8');
            
            return decrypted;
        } catch (error) {
            console.error('Decryption error:', error);
            throw error;
        }
    }

    // Шифрование объекта
    encryptObject(obj) {
        const jsonString = JSON.stringify(obj);
        return this.encrypt(jsonString);
    }

    // Дешифрование объекта
    decryptObject(encryptedText) {
        const decryptedString = this.decrypt(encryptedText);
        return JSON.parse(decryptedString);
    }

    // Генерация случайного ключа
    static generateKey() {
        return crypto.randomBytes(32).toString('hex');
    }
}

module.exports = EncryptionService;