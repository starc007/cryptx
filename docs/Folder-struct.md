# CryptX — Project Folder Structure

This document defines the **canonical folder structure** for CryptX.

The goal is to keep the codebase:

- Easy to navigate
- Strictly layered
- Safe for crypto operations
- Friendly for open-source contributors

Each folder has **clear ownership and responsibility**. No folder overlaps concerns.

---

## Top-Level Structure

```
cryptx/
├── packages/
│   ├── cli/
│   ├── core/
│   ├── chains/
│   └── plugins/
├── scripts/
├── .github/
├── package.json
├── pnpm-workspace.yaml
└── README.md
```

---

## packages/cli — User Interface Layer

**Responsibility:** Everything related to how users interact with CryptX via the terminal.

```
packages/cli/
├── src/
│   ├── index.ts          # CLI entry point (shebang)
│   ├── commands/         # CLI commands
│   │   ├── wallet.ts
│   │   ├── tx.ts
│   │   └── swap.ts
│   ├── prompts/          # Interactive prompts
│   ├── output/           # Rendering, formatting, colors
│   └── errors.ts
├── package.json
├── tsconfig.json
└── dist/
```

### Rules

- No blockchain logic here
- No cryptography
- No direct RPC calls
- CLI only talks to `core`

Think of this as the **presentation layer**.

---

## packages/core — Application Brain

**Responsibility:** Business logic, orchestration, safety, and shared services.

```
packages/core/
├── src/
│   ├── wallet/           # Wallet management & keystore
│   │   ├── wallet.service.ts
│   │   ├── keystore.ts
│   │   └── encryption.ts
│   ├── registry/         # Plugin & capability registry
│   │   ├── chain.registry.ts
│   │   ├── feature.registry.ts
│   │   └── plugin.loader.ts
│   ├── features/         # Feature interfaces & base logic
│   │   ├── feature.ts
│   │   └── context.ts
│   ├── primitives/       # Chain-agnostic models
│   │   ├── wallet.ts
│   │   ├── transaction.ts
│   │   ├── token.ts
│   │   └── swap.ts
│   ├── intelligence/     # LLM & heuristics
│   │   ├── explain.ts
│   │   └── risk.ts
│   ├── config/           # Config loading & validation
│   └── index.ts
├── package.json
└── tsconfig.json
```

### Rules

- No CLI-specific code
- No direct terminal output
- No chain-specific logic

This is the **heart of CryptX**.

---

## packages/chains — Chain Adapters

**Responsibility:** Talking to blockchains and adapting raw data into shared primitives.

```
packages/chains/
├── ethereum/
│   ├── src/
│   │   ├── ethereum.chain.ts
│   │   ├── client.ts
│   │   └── mappers.ts
│   └── package.json
├── solana/
│   ├── src/
│   │   ├── solana.chain.ts
│   │   ├── client.ts
│   │   └── mappers.ts
│   └── package.json
└── index.ts
```

### Rules

- Each chain is isolated
- No assumptions about features
- Must implement the ChainAdapter interface
- Convert chain data → shared primitives

Chains never talk to CLI.

---

## packages/plugins — Feature Implementations

**Responsibility:** Concrete implementations of features using chains + core services.

```
packages/plugins/
├── explain-tx/
│   ├── src/
│   │   ├── explain.feature.ts
│   │   └── index.ts
│   └── package.json
├── swap/
│   ├── src/
│   │   ├── swap.feature.ts
│   │   └── index.ts
│   └── package.json
└── index.ts
```

### Rules

- Features are chain-agnostic
- Features request capabilities from chains
- No direct CLI output

Plugins register themselves with core.

---

## scripts/ — Tooling & Maintenance

```
scripts/
├── release.ts
├── clean.ts
└── verify.ts
```

Used for:

- releases
- repo maintenance
- validation scripts

---

## .github/ — Automation

```
.github/
├── workflows/
│   ├── ci.yml
│   └── release.yml
└── FUNDING.yml
```

---

## Dependency Flow (Very Important)

```
cli  → core
core → chains
core → plugins
plugins → chains

❌ chains → core
❌ core → cli
❌ plugins → cli
```

If this rule is broken, the architecture is broken.

---

## Why This Structure Works

- Clear separation of concerns
- Easy to add new chains
- Easy to add new features
- Minimal blast radius for changes
- Contributors can work in isolation

---

## Final Principle

> **If a file doesn’t clearly belong to one folder, the design is wrong.**

This structure is intentionally strict — it protects the project as it scales.
