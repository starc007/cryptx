# CryptX

Crypto CLI. Wallet management, RPC config, tx explain, swap, transfer.

## Install

```bash
pnpm install
pnpm build
```

## Run

```bash
pnpm cli
```

## Usage

- **Arrow keys** — move and select. No typing commands.
- **Enter** — confirm selection.
- **Ctrl+C** or **Exit** — quit.

Main menu: Wallet, Onboard, Transaction, Swap, Transfer, Exit.

## Config

- `~/.cryptx/config.json` — RPC endpoints, active wallet.
- `~/.cryptx/wallets/` — wallet files (plaintext mnemonic for now).

## Docs

- [docs/context.md](docs/context.md) — implementation status.
- [docs/architecture.md](docs/architecture.md) — design.
