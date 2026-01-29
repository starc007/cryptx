# CryptX CLI — v1 Scope & Architecture

> **An open‑source, plugin‑driven crypto CLI designed for clarity, safety, and long‑term extensibility.**

CryptX is not a one‑off tool. It is a **crypto platform in the terminal** — built with clean abstractions, strict boundaries, and senior‑level engineering practices.

---

## 🎯 Vision

Build a terminal‑first crypto tool that:

- Feels powerful but safe
- Explains on‑chain actions clearly
- Supports multiple chains without rewrites
- Allows new features to be added without touching core
- Is readable and maintainable for open‑source contributors

> **Mental model:** Stripe CLI × Cursor × Crypto

---

## 🧠 Core Principles

- **Plugin‑first**: Core never hardcodes chains or features
- **Chain‑agnostic**: All chains map to shared primitives
- **Readability > cleverness**: Code should explain itself
- **Explicit over implicit**: Especially for wallet & tx actions
- **Safe by default**: Read‑only unless user explicitly opts in

---

## 🧩 v1 Feature Scope (Locked)

### 1. Wallet Management (Foundation)

Wallets unlock all write‑actions and personalization. This is a **core service**, not a feature plugin.

#### Commands

```bash
cryptx wallet create
cryptx wallet import
cryptx wallet list
cryptx wallet use <name>
cryptx wallet address
```

#### Scope

- Create wallet (mnemonic)
- Import wallet (mnemonic / private key)
- Encrypted local storage
- Multiple wallets
- Active wallet concept

#### Explicit Non‑Goals (v1)

- Hardware wallets
- Multi‑sig wallets
- Smart wallets / account abstraction

---

### 2. Transaction Explainer (Hero Feature)

Explains what _actually_ happened in a transaction — in plain language.

#### Commands

```bash
cryptx tx <hash>
cryptx tx <hash> --raw
```

#### Output

- Human‑readable summary
- Token movements
- Counterparties involved
- Fees paid
- Risk flags (if detected)

#### Supported Chains (v1)

- Ethereum (EVM)
- Solana (read‑only)

#### Notes

- No execution
- No signing
- Read‑only by design

---

### 3. Swap (Controlled Write Action)

Swaps are the **only write action** in v1. They are designed to be explicit, previewed, and confirmed.

#### Commands

```bash
cryptx swap ETH USDC --amount 0.5
cryptx swap SOL USDC --amount 10
```

#### Scope

- One DEX per chain

  - Ethereum → Uniswap
  - Solana → Jupiter

- Market swaps only
- Quote preview before execution
- Manual confirmation required

#### Safety Rules

- No auto‑signing
- Conservative slippage defaults
- Clear confirmation screen

---

### 4. Wallet Overview (Daily Utility)

Gives users confidence and context about their wallet.

#### Commands

```bash
cryptx wallet
cryptx wallet balances
cryptx wallet activity
```

#### Output

- Token balances
- Recent activity summary
- Chain‑wise breakdown

#### Where it lives

Wallet summary is **core application logic**, not a feature plugin. It lives in `packages/core/src/wallet/wallet-summary.ts`. It is not optional, not chain-specific, uses multiple chains at once, and is security-adjacent (active wallet). It pulls active wallet from the wallet service, asks the chain registry for all registered chains, calls `adapter.getWallet(address)` per chain, and returns aggregated structured data. No LLM. No CLI output — the CLI calls `core.getWalletSummary()` and renders the result.

---

## 🧱 System Architecture

CryptX is composed of **four strict layers**.

```
CLI Core
  ├── Wallet Service
  ├── Plugin Loader
  ├── Config & Storage
  ├── Renderer
  └── Intelligence Layer

Chain Adapters
  ├── Ethereum
  ├── Solana
  └── ...

Feature Modules
  ├── explain‑tx
  ├── swap
  └── wallet‑summary

Shared Primitives
  ├── Wallet
  ├── Transaction
  ├── Token
  └── Swap
```

---

## 🔌 Plugin System

CryptX loads chains and features dynamically.

```
~/.cryptx/plugins/
  ├── chain‑ethereum.plugin.ts
  ├── chain‑solana.plugin.ts
  ├── feature‑swap.plugin.ts
```

Each plugin registers itself with the core registry.

```ts
export function register(registry) {
  registry.addChain(...)
  registry.addFeature(...)
}
```

**Rule:** Core **never imports** a chain or feature by name. Core only knows registries + a loader. Chains and features self-register.

### How it works in practice

Two sources of adapters/features, one mechanism:

- **Built-in** (repo packages): `packages/chains/ethereum`, `packages/chains/solana`, `packages/plugins/explain-tx`, `packages/plugins/swap` — resolved to their output paths and added to the loader’s path list.
- **User-installed**: `~/.cryptx/plugins/*.js` — same contract.

The loader (in core) takes a list of paths, does dynamic `import(path)` for each, then calls `mod.register(registry)`. Core never imports those modules by name; it only imports the loader. So core never knows what was loaded. Same contract for OSS extensibility and user plugins.

---

## 🔗 Chain Adapter Interface

All chains implement the same interface.

```ts
interface ChainAdapter {
  id: string;
  detect(input: string): boolean;

  getWallet(address: string);
  getTransaction(hash: string);
  getToken(tokenId: string);

  supports(capability: "swap" | "sign");
}
```

Chains adapt their data into **shared primitives**.

---

## 🧩 Feature Interface

Features are chain‑agnostic.

```ts
interface Feature {
  id: string;
  supports(chainId: string): boolean;
  execute(context: FeatureContext): FeatureResult;
}
```

Features request capabilities — chains decide if they can comply.

---

## 🎯 Core Facade

**Rule:** The CLI never talks to plugins or chains directly. The CLI talks to **one thing only**: a Core Facade.

The facade (e.g. `CryptXCore`) exposes the full application API:

- `explainTx(hash)` — resolve chain, run explain-tx feature, return structured result
- `swap(params)` — quote, then (after user confirmation) execute via wallet + chain
- `getWalletSummary()` — active wallet, all chains, aggregated balances and activity
- Wallet lifecycle: create, import, list, use, address

Internally, the core uses the chain registry and feature registry to resolve and run the right adapters and features. The CLI receives results and renders them. Features and chains are invisible to the CLI. This keeps the CLI dumb and safe.

---

## 🧠 Intelligence Layer

The intelligence layer:

- Explains transactions
- Flags risk patterns
- Summarizes activity

It **never talks to chains directly**.

It only receives structured data.

---

## 🔒 Security Model

- Encrypted keystore (password‑based)
- No private key logging
- Explicit confirmation for all write actions
- Read‑only default mode

---

## 🔑 Wallet Service & Chain Keys

**Rule:** The wallet service is chain-agnostic. Chain-specific key derivation is delegated to chain adapters.

**Wallet service stores:** Mnemonic (encrypted), wallet id/name, derivation metadata (paths per chain). Example: `accounts: { ethereum: { path: "m/44'/60'/0'/0/0" }, solana: { path: "m/44'/501'/0'/0'" } }`. The wallet service never stores or derives chain-specific keys.

**Wallet service responsibilities:** Create/import mnemonic; encrypt and store; track active wallet; provide mnemonic to chains on request via a controlled API (never log or persist raw mnemonic).

**Chain adapter responsibilities:** Ethereum adapter derives EVM key via `@scure/bip32`, returns address, signs tx. Solana adapter derives ed25519 via the Solana path, constructs `Keypair.fromSeed`, signs Solana tx. Wallet service never derives chain keys and never touches ed25519 directly. Chains own their crypto details. This keeps the core correct, auditable, and ready for future chains.

---

## 🚫 Explicitly Out of Scope (v1)

- Fiat on‑ramps / off‑ramps
- Price alerts & monitoring
- Contract deployment
- Custom gas strategies
- Automated trading

---

## 📦 Why This Works for Open Source

- Clear boundaries → easier contributions
- Stable interfaces → safe extensions
- Minimal core → fewer breaking changes
- Senior‑level readability → long‑term trust

---

## 🚀 Next Milestones (Post‑v1)

- Token monitoring
- Price alerts
- More chains
- Hardware wallet support
- Community plugins

---

> **CryptX is not about doing everything.**
> It’s about doing the fundamentals _cleanly_, so everything else becomes possible.
