// Claude API key for the AI newsroom and the BIFA+ assistant.
// Either set ANTHROPIC_API_KEY on the server (wins), or paste a key in Admin → Integrations
// (stored server-side as secret.anthropic_key, never sent to browsers or written to logs).
let adminKey = null;
export const setAnthropicKey = (k) => { adminKey = k || null; };
export const anthropicKeySource = () => (process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN ? 'environment' : adminKey ? 'admin' : null);
// Options for `new Anthropic(...)`: empty when the environment provides the credential.
export const anthropicClientOptions = () => (anthropicKeySource() === 'admin' ? { apiKey: adminKey } : {});
export const looksLikeAnthropicKey = (k) => /^sk-ant-[A-Za-z0-9_-]{20,200}$/.test(k || '');
