// Writes data/life/rates.json: the exchange rates that are used when a visitor has no connection to the live service.
// Source: the free currency-api package on npm (CC0). Usage: node tools/life/rates.mjs   (needs npm and tar)
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os'; import { join } from 'node:path';
import { COUNTRIES } from '../../js/data/countries.js';
const dir = mkdtempSync(join(tmpdir(), 'rates-')), name = '@fawazahmed0/currency-api@latest';
try {
  const file = execFileSync('npm', ['pack', name, '--silent', '--pack-destination', dir], { encoding: 'utf8' }).trim().split('\n').pop(); execFileSync('tar', ['-xzf', join(dir, file), '-C', dir, 'package/v1/currencies/usd.json']);
  const { date, usd } = JSON.parse(readFileSync(join(dir, 'package/v1/currencies/usd.json'), 'utf8')), codes = [...new Set(COUNTRIES.map(c => c.cur?.[0]).filter(Boolean))].sort(), of = { USD: 1 }, gone = [];
  for (const c of codes) { const n = usd[c.toLowerCase()]; if (n > 0) of[c] = +(c === 'SYP' && n > 1000 ? n / 100 : n).toPrecision(6); else gone.push(c); }   // Syria took two zeros off its money in 2026, some services still count the old pounds
  writeFileSync(new URL('../../data/life/rates.json', import.meta.url), `${JSON.stringify({ date, from: 'https://github.com/fawazahmed0/exchange-api', of }).replace(/,"/g, ',\n"')}\n`); console.log(date, Object.keys(of).length, 'currencies, without a rate:', gone.join(' ') || 'none');
} finally { rmSync(dir, { recursive: true, force: true }); }
