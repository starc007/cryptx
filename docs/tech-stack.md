# CryptX — Tech Stack Guidelines

These guidelines define the **non-negotiable technical standards** for CryptX.
They exist to keep the codebase **clean, auditable, modern, and contributor-friendly**.

This is an open-source crypto project. Clarity, safety, and maintainability matter more than clever abstractions.

---

## 1. Language & Runtime

**Locked decisions:**

- Language: **TypeScript**
- Runtime: **Node.js ≥ 18**
- Module system: **ESM only** (`"type": "module"`)
- Compiler: **`tsc` only**

### Rules

- No bundlers (Webpack, Vite, Parcel, esbuild)
- No transpilers beyond `tsc`
- Output must be readable JavaScript
- Stack traces must remain intact

**Rationale:**
Predictability, debuggability, and auditability — especially important for crypto tooling.

---

## 2. Package Philosophy

- Always prefer **modern, actively maintained packages**
- Avoid legacy or deprecated libraries
- Prefer smaller, focused libraries over frameworks
- No abandoned packages, even if popular

Before adding a dependency, ask:

- Is it ESM-first?
- Is it actively maintained?
- Does it solve one clear problem?

---

## 3. CLI Framework & Terminal UX

### CLI parsing

- `commander` (latest)

### Terminal output

- `chalk` (latest)
- `ora` (latest, used sparingly)

### Interactive prompts

- `@inquirer/prompts`

### Rules

- No excessive colors or animations
- No spinners during sensitive operations (wallets, signing, swaps)
- CLI output should be readable when piped or logged

---

## 4. Crypto & Chain Libraries

### EVM Chains

- **Primary:** `viem`
- **Fallback (only if needed):** `ethers`

### Solana

- `@solana/web3.js` (latest)

### Key & mnemonic handling

- `bip39`
- `@scure/bip32`
- `@noble/secp256k1`

### Rules

- Never implement cryptography manually
- Never fork crypto libraries
- Never store or log private keys

---

## 5. Storage & Configuration

### File system

- Node.js built-ins only:

  - `fs/promises`
  - `path`
  - `os`

### Config & data location

```text
~/.cryptx/
  config.json
  wallets/
  plugins/
```

### Rules

- Never write inside project directories
- Never store secrets in plaintext
- Always version config schemas

---

## 6. Encryption & Security

### Approved libraries

- `@noble/hashes`
- `@noble/ciphers`
- Node `crypto.subtle` (WebCrypto)

### Rules

- Password-based encryption only
- Clear sensitive data from memory when possible
- No custom encryption logic
- Explicit user confirmation for all write actions

---

## 7. LLM / Intelligence Layer

### Allowed SDKs

- `openai` (official SDK)
- `@anthropic-ai/sdk`

### Rules

- No community wrappers
- API keys from environment variables or encrypted config only
- Never log prompts or responses by default
- LLMs must consume **structured data**, not raw RPC output

---

## 8. Networking & HTTP

- Native `fetch` (Node 18+)
- No request libraries unless strictly required

### Rules

- Explicit timeouts
- Graceful error handling
- Never retry write operations automatically

---

## 9. Code Quality Standards

- Strict TypeScript (`"strict": true`)
- No `any` unless explicitly justified
- Small, composable modules
- Clear naming over clever abstractions

### Formatting & linting

- Minimal tooling
- Prefer clarity over stylistic bikeshedding

---

## 10. Dependency Hygiene

- Every dependency must be justified
- No unused packages
- Regular dependency updates
- Security advisories must be addressed promptly

---

## 11. What We Explicitly Avoid

- Magic-heavy frameworks
- Over-engineered abstractions
- Hidden side effects
- Auto-updaters
- Silent background processes

---

## Final Note

CryptX is designed to be:

- Understandable by new contributors
- Trustworthy for crypto users
- Maintainable for years

If a technical decision compromises any of these, it does not belong in the project.
