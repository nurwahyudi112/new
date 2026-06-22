/**
 * End-to-End Encryption (E2EE) Utility using Web Crypto API.
 * This runs entirely client-side, ensuring files are encrypted before upload
 * and decrypted only after download, with secrets never leaving the browser.
 */

// Generate a random salt
function generateSalt(): Uint8Array {
  const salt = new Uint8Array(16);
  window.crypto.getRandomValues(salt);
  return salt;
}

// Derive a cryptographic key from a custom passphrase using PBKDF2
async function deriveKey(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const rawKey = await window.crypto.subtle.importKey(
    "raw",
    encoder.encode(passphrase),
    { name: "PBKDF2" },
    false,
    ["deriveKey"]
  );

  return window.crypto.subtle.deriveKey(
    {
      name: "PBKDF2",
      salt: salt,
      iterations: 100000,
      hash: "SHA-256",
    },
    rawKey,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"]
  );
}

/**
 * Encrypts a File object using AES-GCM 256-bit encryption.
 * The resulting blob starts with 16 bytes of salt, 12 bytes of IV, followed by ciphertext.
 */
export async function encryptFile(file: File, passphrase: string): Promise<Blob> {
  const salt = generateSalt();
  const iv = new Uint8Array(12);
  window.crypto.getRandomValues(iv);

  const key = await deriveKey(passphrase, salt);
  const fileBuffer = await file.arrayBuffer();

  const encryptedContent = await window.crypto.subtle.encrypt(
    {
      name: "AES-GCM",
      iv: iv,
    },
    key,
    fileBuffer
  );

  // Combine salt + iv + encrypted content into a single binary Blob
  const combinedBuffer = new Uint8Array(salt.byteLength + iv.byteLength + encryptedContent.byteLength);
  combinedBuffer.set(salt, 0);
  combinedBuffer.set(iv, salt.byteLength);
  combinedBuffer.set(new Uint8Array(encryptedContent), salt.byteLength + iv.byteLength);

  return new Blob([combinedBuffer], { type: "application/octet-stream" });
}

/**
 * Decrypts an encrypted ArrayBuffer back into its original decrypted Blob.
 */
export async function decryptBuffer(
  encryptedData: ArrayBuffer,
  passphrase: string,
  originalMimeType: string = "application/octet-stream"
): Promise<Blob> {
  try {
    const salt = new Uint8Array(encryptedData.slice(0, 16));
    const iv = new Uint8Array(encryptedData.slice(16, 28));
    const ciphertext = encryptedData.slice(28);

    const key = await deriveKey(passphrase, salt);

    const decryptedContent = await window.crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv: iv,
      },
      key,
      ciphertext
    );

    return new Blob([decryptedContent], { type: originalMimeType });
  } catch (error) {
    console.error("Gagal melakukan dekripsi. Kunci sandi salah atau berkas rusak:", error);
    throw new Error("Kunci sandi salah atau berkas korup!");
  }
}
