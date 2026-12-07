export interface SecurityToolSpec {
  id: string;
  title: string;
  summary: string;
  sample: string;
  hasSecret?: boolean;
  defaultSecret?: string;
}

export const SECURITY_CATALOG: SecurityToolSpec[] = [
  { id: 'sha1-hash', title: 'SHA-1 Hash Generator', summary: 'Compute SHA-1 hex digest locally via Web Crypto', sample: 'ToolDeck' },
  { id: 'sha256-hash', title: 'SHA-256 Hash Generator', summary: 'Compute SHA-256 cryptographic digest locally', sample: 'ToolDeck' },
  { id: 'sha384-hash', title: 'SHA-384 Hash Generator', summary: 'Compute 384-bit SHA-2 digest locally', sample: 'ToolDeck' },
  { id: 'sha512-hash', title: 'SHA-512 Hash Generator', summary: 'Compute 512-bit SHA-2 digest locally', sample: 'ToolDeck' },
  { id: 'md5-hash', title: 'MD5 Checksum Generator', summary: 'Compute RFC 1321 MD5 hex checksum', sample: 'ToolDeck' },
  { id: 'crc32-checksum', title: 'CRC32 Checksum Calculator', summary: 'Compute IEEE 802.3 CRC32 hex & integer checksum', sample: 'ToolDeck' },
  { id: 'hmac-sha256', title: 'HMAC-SHA256 Signer', summary: 'Sign messages with a secret key using HMAC-SHA256', sample: '{"event":"invoice.paid","amount":4900}', hasSecret: true, defaultSecret: 'whsec_test_secret_key' },
  { id: 'hmac-sha512', title: 'HMAC-SHA512 Signer', summary: 'Generate 512-bit HMAC-SHA512 signatures locally', sample: 'payload-to-authenticate', hasSecret: true, defaultSecret: 'my-secret-key' },
  { id: 'pbkdf2-derive', title: 'PBKDF2-SHA256 Key Deriver', summary: 'Derive 256-bit cryptographic key from passphrase + salt', sample: 'correct-horse-battery-staple', hasSecret: true, defaultSecret: 'app-salt-2026' },
  { id: 'jwt-hs256-signer', title: 'JWT HS256 Token Signer', summary: 'Sign JSON claims into a valid HS256 JWT locally', sample: '{"sub":"user_42","role":"admin"}', hasSecret: true, defaultSecret: 'super-secret-signing-key' },
  { id: 'uuid-v7-generator', title: 'UUID v7 (Time-Ordered) Generator', summary: 'Generate RFC 9562 sortable UUID v7 identifiers', sample: '10' },
  { id: 'random-hex-token', title: 'Random Hex Secret Token', summary: 'Generate 128/256-bit cryptographically random hex keys', sample: '32' },
  { id: 'random-base64-key', title: 'Random Base64 API Key', summary: 'Generate URL-safe 256-bit random API secrets', sample: '32' },
  { id: 'passphrase-generator', title: 'Diceware Passphrase Generator', summary: 'Generate memorable multi-word high-entropy passphrases', sample: '5' },
  { id: 'password-strength-meter', title: 'Password Entropy & Strength Analyzer', summary: 'Estimate keyspace bits & offline brute-force resistance', sample: 'Swiss-Grid!2026#Workbench' },
  { id: 'basic-auth-encoder', title: 'HTTP Basic Auth Header Encoder', summary: 'Encode username:password into Authorization: Basic ...', sample: 'admin:supersecret' },
  { id: 'basic-auth-decoder', title: 'HTTP Basic Auth Header Decoder', summary: 'Decode Basic Auth Base64 credentials locally', sample: 'Basic YWRtaW46c3VwZXJzZWNyZXQ=' },
  { id: 'csp-nonce-generator', title: 'CSP Cryptographic Nonce Generator', summary: 'Generate fresh 128-bit Base64 nonces for script-src', sample: '5' },
  { id: 'sri-hash-generator', title: 'SRI (Subresource Integrity) Hash', summary: 'Compute sha384-... integrity attribute for scripts/CSS', sample: 'console.log("ToolDeck");' },
  { id: 'ecdsa-keygen', title: 'ECDSA P-256 Keypair Generator', summary: 'Generate public/private JWK keypair via Web Crypto', sample: 'generate' },
  { id: 'rsa-oaep-keygen', title: 'RSA-OAEP 2048 Keypair Generator', summary: 'Generate RSA-2048 JWK encryption keypair in browser', sample: 'generate' },
  { id: 'pem-inspector', title: 'PEM Block Header Inspector', summary: 'Inspect PEM certificate/key type & byte size', sample: '-----BEGIN PUBLIC KEY-----\nMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAE\n-----END PUBLIC KEY-----' },
  { id: 'checksum-verifier', title: 'Hash / Checksum Comparator', summary: 'Compare expected vs actual hash (case-insensitive)', sample: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855', hasSecret: true, defaultSecret: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855' },
  { id: 'pin-code-generator', title: 'Cryptographic PIN Generator', summary: 'Generate random numeric PIN codes via CSPRNG', sample: '6' },
  { id: 'api-key-generator', title: 'Prefixed API Key Generator', summary: 'Generate Stripe-style prefixed secret keys (sk_live_...)', sample: 'sk_live_' },
];
