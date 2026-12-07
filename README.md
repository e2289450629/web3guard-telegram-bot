# Web3Guard Telegram Security Bot Starter (Zero Dependencies)

A lightweight, **0-dependency Node.js 18+ Telegram bot** for screening crypto tokens (**Base, BSC, Arbitrum, Solana SPL & Token-2022**), **6-chain EVM wallets** (OFAC / ScamSniffer / MEW / whale profile), and **Web3 phishing URLs** right inside your Telegram group or DM.

Powered by **[Web3Guard Pro](https://guard.dovafy.com)** (deterministic on-chain simulations, zero LLM guessing, fail-closed verdicts).

## Included Commands

- `/token base 0x532f27101965dd16442E59d40670FaF5eBB142E4` - Base / BSC / Arbitrum / Solana honeypot + owner wallet pre-trade bundle check
- `/sol JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN` - Solana SPL & Token-2022 hidden transfer fee / Permanent Delegate shortcut
- `/wallet 0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045` - 6-chain EVM wallet risk & whale profile
- `/url https://metamask-airdrop-claim.xyz` - Zero-RPC Web3 phishing domain & brand impersonation audit

## 2-Minute Setup

1. Create a Telegram bot via `@BotFather` and copy your `TELEGRAM_BOT_TOKEN`.
2. Get a free API key (**50 free calls/month**, Pro **$15/mo** for 5,000 calls) on [RapidAPI](https://rapidapi.com/musicton/api/web3guard-pro).
3. Run locally (Node.js >= 18, no `npm install` required):

```bash
export TELEGRAM_BOT_TOKEN="your_bot_token"
export RAPIDAPI_KEY="your_rapidapi_key"
node bot.mjs
```

Run included unit tests:

```bash
npm test
```

## Related Free Tools & Integrations

- **Free Browser Phishing URL Checker (no login)**: [https://guard.dovafy.com/url-checker](https://guard.dovafy.com/url-checker)
- **Claude / Cursor / Codex / Gemini MCP Server**: `npx -y web3guard-mcp` ([GitHub](https://github.com/e2289450629/web3guard-mcp))
- **No-Code Bulk CSV/Excel Audits (up to 200 targets)**: [Apify Store](https://apify.com/dovafy/web3guard-pro-batch-auditor)
- **Full API Portal & OpenAPI 3.1**: [https://guard.dovafy.com](https://guard.dovafy.com)
