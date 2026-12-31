// Client-side HKDF-SHA256 + AES-256-GCM vault sealing for ThreatNova

export interface VaultPayload {
  savedIds: string[];
  notes: string;
  updatedAtIso: string;
}

export interface EncryptedVault {
  vaultSalt: string;
  vaultIv: string;
  vaultCiphertext: string;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
}

export function generateSaltBase64(): string {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  return bytesToBase64(salt);
}

async function deriveAesKey(uid: string, saltB64: string): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(`threatnova:v1:${uid}`),
    'HKDF',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: toArrayBuffer(base64ToBytes(saltB64)),
      info: enc.encode('threatnova-analyst-vault-aes-256-gcm'),
    },
    baseMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function sealVault(
  uid: string,
  payload: VaultPayload,
  existingSalt?: string
): Promise<EncryptedVault> {
  const saltB64 = existingSalt && existingSalt.length >= 16 ? existingSalt : generateSaltBase64();
  const key = await deriveAesKey(uid, saltB64);
  const iv = new Uint8Array(12);
  crypto.getRandomValues(iv);
  const encoded = new TextEncoder().encode(JSON.stringify(payload));
  const cipherBuffer = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    key,
    encoded
  );

  return {
    vaultSalt: saltB64,
    vaultIv: bytesToBase64(iv),
    vaultCiphertext: bytesToBase64(new Uint8Array(cipherBuffer)),
  };
}

export async function unsealVault(
  uid: string,
  vault: EncryptedVault
): Promise<VaultPayload> {
  if (!vault.vaultCiphertext) {
    return { savedIds: [], notes: '', updatedAtIso: new Date().toISOString() };
  }
  const key = await deriveAesKey(uid, vault.vaultSalt);
  const plainBuffer = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(base64ToBytes(vault.vaultIv)) },
    key,
    toArrayBuffer(base64ToBytes(vault.vaultCiphertext))
  );
  const parsed = JSON.parse(new TextDecoder().decode(plainBuffer)) as Partial<VaultPayload>;
  return {
    savedIds: Array.isArray(parsed.savedIds) ? parsed.savedIds.slice(0, 200) : [],
    notes: typeof parsed.notes === 'string' ? parsed.notes.slice(0, 12000) : '',
    updatedAtIso:
      typeof parsed.updatedAtIso === 'string' ? parsed.updatedAtIso : new Date().toISOString(),
  };
}
