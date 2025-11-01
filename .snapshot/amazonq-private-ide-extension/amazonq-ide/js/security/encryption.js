class EncryptionManager {
    constructor() {
        this.algorithm = 'AES-GCM';
        this.keyLength = 256;
    }

    async generateKey() {
        return await crypto.subtle.generateKey(
            { name: this.algorithm, length: this.keyLength },
            true,
            ['encrypt', 'decrypt']
        );
    }

    async encrypt(data, key) {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const encoded = new TextEncoder().encode(data);
        const encrypted = await crypto.subtle.encrypt(
            { name: this.algorithm, iv },
            key,
            encoded
        );
        return { encrypted: Array.from(new Uint8Array(encrypted)), iv: Array.from(iv) };
    }

    async decrypt(encryptedData, key, iv) {
        const decrypted = await crypto.subtle.decrypt(
            { name: this.algorithm, iv: new Uint8Array(iv) },
            key,
            new Uint8Array(encryptedData)
        );
        return new TextDecoder().decode(decrypted);
    }

    hashPassword(password, salt) {
        return crypto.subtle.digest('SHA-256', new TextEncoder().encode(password + salt));
    }
}

if (typeof module !== 'undefined' && module.exports) {
    module.exports = EncryptionManager;
}
