#!/usr/bin/env node
/**
 * Web3Guard Pro — Zero-Dependency Telegram Security Bot Starter (MIT)
 *
 * Commands:
 *   /token <base|bsc|arbitrum|solana> <address>
 *   /sol <solana_mint>
 *   /wallet <0x_evm_address>
 *   /url <https://domain...>
 *
 * Uses native Node.js 18+ fetch() with zero third-party npm dependencies.
 * Fail-closed: HTTP errors or unknown verdicts always advise blocking/reviewing.
 */

import { pathToFileURL } from 'node:url';

const RAPIDAPI_HOST = 'web3guard-pro.p.rapidapi.com';
const SUPPORTED_TOKEN_CHAINS = new Set(['base', 'bsc', 'arbitrum', 'solana']);
const EVM_ADDR_RE = /^0x[0-9a-fA-F]{40}$/;
const SOL_MINT_RE = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

export function parseCommand(rawText) {
  const text = (rawText || '').trim();
  if (!text) return { kind: 'ignore' };
  const parts = text.split(/\s+/);
  const cmd = parts[0].split('@')[0].toLowerCase();

  if (cmd === '/start' || cmd === '/help') {
    return { kind: 'help' };
  }

  if (cmd === '/token') {
    const chain = (parts[1] || '').toLowerCase();
    const address = parts[2] || '';
    if (!SUPPORTED_TOKEN_CHAINS.has(chain)) {
      return {
        kind: 'error',
        message: 'Usage: /token <base|bsc|arbitrum|solana> <address>',
      };
    }
    if (chain === 'solana' ? !SOL_MINT_RE.test(address) : !EVM_ADDR_RE.test(address)) {
      return {
        kind: 'error',
        message: `Invalid ${chain} token address.`,
      };
    }
    return { kind: 'token', chain, address };
  }

  if (cmd === '/sol') {
    const address = parts[1] || '';
    if (!SOL_MINT_RE.test(address)) {
      return { kind: 'error', message: 'Usage: /sol <solana_mint_address>' };
    }
    return { kind: 'token', chain: 'solana', address };
  }

  if (cmd === '/wallet') {
    const address = parts[1] || '';
    if (!EVM_ADDR_RE.test(address)) {
      return { kind: 'error', message: 'Usage: /wallet <0x_evm_address>' };
    }
    return { kind: 'wallet', address };
  }

  if (cmd === '/url') {
    const target = parts[1] || '';
    if (!target || target.length > 512) {
      return { kind: 'error', message: 'Usage: /url <domain_or_https_url>' };
    }
    return { kind: 'url', target };
  }

  return { kind: 'ignore' };
}

export function formatReport(report, label) {
  if (!report || report.ok !== true) {
    const msg = report?.error?.message || 'Security check unavailable; fail-closed and verify manually.';
    return `REVIEW REQUIRED (${label})\nReason: ${msg}\nFree URL Checker: https://guard.dovafy.com/url-checker`;
  }

  const icon =
    report.verdict === 'SAFE'
      ? '[SAFE]'
      : report.verdict === 'DANGER'
        ? '[DANGER]'
        : report.verdict === 'CAUTION'
          ? '[CAUTION]'
          : '[REVIEW]';

  const lines = [
    `${icon} ${label}`,
    `Verdict: ${report.verdict} | Risk: ${report.riskLevel} | Action: ${report.action}`,
    `Score: ${report.score ?? 'N/A'} / 100`,
    `Summary: ${report.summary}`,
  ];

  const h = report.highlights || {};
  const details = [];
  if (typeof h.isHoneypot === 'boolean') details.push(`Honeypot: ${h.isHoneypot ? 'YES' : 'No'}`);
  if (typeof h.buyTaxPct === 'number') details.push(`Buy Tax: ${h.buyTaxPct}%`);
  if (typeof h.sellTaxPct === 'number') details.push(`Sell Tax: ${h.sellTaxPct}%`);
  if (typeof h.transferTaxPct === 'number') details.push(`Transfer Tax: ${h.transferTaxPct}%`);
  if (typeof h.top10HolderPct === 'number') details.push(`Top 10 Holders: ${h.top10HolderPct}%`);
  if (h.threatLabel) details.push(`Threat: ${h.threatLabel}`);
  if (details.length > 0) lines.push(details.join(' | '));

  if (Array.isArray(h.flags) && h.flags.length > 0) {
    lines.push(`Flags: ${h.flags.slice(0, 6).join(', ')}`);
  }

  lines.push('Powered by Web3Guard Pro (https://guard.dovafy.com)');
  return lines.join('\n');
}

async function callWeb3Guard(pathWithQuery, rapidApiKey) {
  const res = await fetch(`https://${RAPIDAPI_HOST}${pathWithQuery}`, {
    headers: {
      'X-RapidAPI-Key': rapidApiKey,
      'X-RapidAPI-Host': RAPIDAPI_HOST,
    },
    signal: AbortSignal.timeout(22_000),
  });
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    return {
      ok: false,
      error: {
        code: `HTTP_${res.status}`,
        message: body?.error?.message || body?.message || `Gateway returned HTTP ${res.status}`,
      },
    };
  }
  return body;
}

async function sendTelegramMessage(token, chatId, text, replyToMessageId) {
  await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text,
      disable_web_page_preview: true,
      ...(replyToMessageId ? { reply_to_message_id: replyToMessageId } : {}),
    }),
  });
}

const HELP_TEXT = [
  'Web3Guard Pro Security Bot (7 Chains)',
  '',
  'Commands:',
  '/token base 0x532f27101965dd16442E59d40670FaF5eBB142E4',
  '/token bsc 0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82',
  '/sol JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
  '/wallet 0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045',
  '/url https://metamask-airdrop-claim.xyz',
  '',
  'Free web phishing checker: https://guard.dovafy.com/url-checker',
  'API & MCP docs: https://guard.dovafy.com',
].join('\n');

async function handleMessage(msg, { botToken, rapidApiKey }) {
  const chatId = msg?.chat?.id;
  if (!chatId || !msg?.text) return;
  const parsed = parseCommand(msg.text);
  if (parsed.kind === 'ignore') return;

  if (parsed.kind === 'help') {
    await sendTelegramMessage(botToken, chatId, HELP_TEXT, msg.message_id);
    return;
  }
  if (parsed.kind === 'error') {
    await sendTelegramMessage(botToken, chatId, parsed.message, msg.message_id);
    return;
  }

  let report;
  let label;
  if (parsed.kind === 'token') {
    label = `${parsed.chain.toUpperCase()} Token ${parsed.address.slice(0, 10)}...`;
    const qs = new URLSearchParams({ chain: parsed.chain, token: parsed.address });
    report = await callWeb3Guard(`/v1/bundle/pre-trade?${qs}`, rapidApiKey);
  } else if (parsed.kind === 'wallet') {
    label = `6-Chain Wallet ${parsed.address.slice(0, 10)}...`;
    const qs = new URLSearchParams({ address: parsed.address });
    report = await callWeb3Guard(`/v1/wallet/risk?${qs}`, rapidApiKey);
  } else {
    label = 'Phishing URL Check';
    const qs = new URLSearchParams({ url: parsed.target });
    report = await callWeb3Guard(`/v1/url/check?${qs}`, rapidApiKey);
  }

  await sendTelegramMessage(botToken, chatId, formatReport(report, label), msg.message_id);
}

async function runBot() {
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  const rapidApiKey = (process.env.RAPIDAPI_KEY || '').trim();
  if (!botToken || !rapidApiKey) {
    console.error('Missing TELEGRAM_BOT_TOKEN or RAPIDAPI_KEY. Copy .env.example and set both variables.');
    process.exit(1);
  }

  console.log('Web3Guard Pro Telegram bot started (long polling)...');
  let offset = 0;
  while (true) {
    try {
      const res = await fetch(
        `https://api.telegram.org/bot${botToken}/getUpdates?timeout=25&offset=${offset}`,
        { signal: AbortSignal.timeout(35_000) },
      );
      const data = await res.json();
      if (data?.ok && Array.isArray(data.result)) {
        for (const update of data.result) {
          offset = Math.max(offset, (update.update_id || 0) + 1);
          if (update.message) {
            await handleMessage(update.message, { botToken, rapidApiKey }).catch(err =>
              console.error('Message handler error:', err.message),
            );
          }
        }
      }
    } catch (err) {
      console.error('Polling error:', err instanceof Error ? err.message : String(err));
      await new Promise(r => setTimeout(r, 3000));
    }
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runBot();
}
