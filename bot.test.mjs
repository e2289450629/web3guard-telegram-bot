import test from 'node:test';
import assert from 'node:assert/strict';
import { formatReport, parseCommand } from './bot.mjs';

test('parseCommand parses /token, /sol, /wallet, /url and rejects bad inputs', () => {
  assert.deepEqual(
    parseCommand('/token base 0x532f27101965dd16442E59d40670FaF5eBB142E4'),
    { kind: 'token', chain: 'base', address: '0x532f27101965dd16442E59d40670FaF5eBB142E4' },
  );
  assert.deepEqual(
    parseCommand('/sol JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN'),
    { kind: 'token', chain: 'solana', address: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN' },
  );
  assert.deepEqual(
    parseCommand('/wallet 0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045'),
    { kind: 'wallet', address: '0xd8dA6BF26964aF9D7eEd9e03E53415D37aA96045' },
  );
  assert.deepEqual(
    parseCommand('/url https://metamask-airdrop-claim.xyz'),
    { kind: 'url', target: 'https://metamask-airdrop-claim.xyz' },
  );
  assert.equal(parseCommand('/token avalanche 0x532f27101965dd16442E59d40670FaF5eBB142E4').kind, 'error');
  assert.equal(parseCommand('hello world').kind, 'ignore');
});

test('formatReport formats DANGER verdicts and fails closed on upstream errors', () => {
  const danger = formatReport(
    {
      ok: true,
      verdict: 'DANGER',
      riskLevel: 'CRITICAL',
      action: 'BLOCK',
      score: 10,
      summary: 'Matched known phishing drainer.',
      highlights: { isHoneypot: true, sellTaxPct: 99, flags: ['HONEYPOT_SELL_REVERT'] },
    },
    'BASE Token',
  );
  assert.match(danger, /\[DANGER\] BASE Token/);
  assert.match(danger, /Honeypot: YES/);
  assert.match(danger, /Sell Tax: 99%/);

  const failed = formatReport({ ok: false, error: { code: 'HTTP_503', message: 'Upstream RPC unavailable' } }, 'BASE Token');
  assert.match(failed, /REVIEW REQUIRED/);
  assert.match(failed, /Upstream RPC unavailable/);
});
