#!/usr/bin/env node
import {
  BINANCE_FEE_SCHEDULE,
  bpsToPercentString,
  calculateFeeScenario,
  calcWithdrawalDragBps,
  formatMarginDragPct,
  generateTierTableRows,
} from '../src/index.js';

function parseArgs(argv) {
  const opts = {
    market: 'spot',
    vip: 0,
    volume: 500_000,
    maker: 50,
    leverage: 1,
    bnb: true,
    rebate: 20,
    table: false,
    json: false,
    withdrawalFee: null,
    transfer: null,
    help: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '-h' || a === '--help') opts.help = true;
    else if (a === '--table') opts.table = true;
    else if (a === '--json') opts.json = true;
    else if (a === '--no-bnb') opts.bnb = false;
    else if (a === '--bnb') opts.bnb = true;
    else if (a === '--market' && argv[i + 1]) opts.market = argv[++i];
    else if (a === '--vip' && argv[i + 1]) opts.vip = Number(argv[++i]);
    else if (a === '--volume' && argv[i + 1]) opts.volume = Number(argv[++i]);
    else if (a === '--maker' && argv[i + 1]) opts.maker = Number(argv[++i]);
    else if (a === '--leverage' && argv[i + 1]) opts.leverage = Number(argv[++i]);
    else if (a === '--rebate' && argv[i + 1]) opts.rebate = Number(argv[++i]);
    else if (a === '--withdrawal-fee' && argv[i + 1]) opts.withdrawalFee = Number(argv[++i]);
    else if (a === '--transfer' && argv[i + 1]) opts.transfer = Number(argv[++i]);
  }
  return opts;
}

const opts = parseArgs(process.argv.slice(2));

if (opts.help) {
  console.log(`binance-fee-math v${BINANCE_FEE_SCHEDULE.schemaVersion} (Verified ${BINANCE_FEE_SCHEDULE.verifiedAt})
Exact Binance.com Global Spot & USD-M Futures fee calculator

Usage:
  binance-fee-math [--market spot|futures] [--vip 0..9] [--volume USD]
                   [--maker 0..100] [--leverage 1..50] [--bnb|--no-bnb]
                   [--rebate 0..20] [--table] [--json]
  binance-fee-math --withdrawal-fee 5 --transfer 500 [--json]

Interactive calculator & docs: https://bpsfees.com/en/calculator/`);
  process.exit(0);
}

if (opts.withdrawalFee !== null && opts.transfer !== null) {
  const wd = calcWithdrawalDragBps(opts.withdrawalFee, opts.transfer);
  if (opts.json) {
    console.log(JSON.stringify(wd, null, 2));
  } else {
    console.log(`Withdrawal Fee Drag ($${wd.flatFeeUsd} on $${wd.transferUsd})`);
    console.log(`  Effective Drag:         ${wd.dragBps.toFixed(2)} bps (${wd.dragPct.toFixed(4)}%)`);
    console.log(`  Equivalent 6bps Fills:  ${wd.equivalentSpotFills.toFixed(2)}x optimized Spot fills`);
  }
  process.exit(0);
}

if (opts.table) {
  const rows = generateTierTableRows(opts.market === 'futures' ? 'futures' : 'spot', opts.rebate);
  if (opts.json) {
    console.log(JSON.stringify(rows, null, 2));
  } else {
    console.log(`Binance.com ${opts.market === 'futures' ? 'USD-M Futures' : 'Spot'} Schedule (BNB ON, ${opts.rebate}% Rebate where eligible):`);
    console.log('Tier     | 30d Vol Min  | BNB Min | Nominal M/T    | Net Taker (bps) | Reduction');
    console.log('---------|--------------|---------|----------------|-----------------|----------');
    for (const r of rows) {
      console.log(
        `${r.tier.label.padEnd(8)} | $${r.tier.volume30dUsdMin.toLocaleString('en-US').padStart(11)} | ${String(r.tier.bnbBalanceMin).padStart(7)} | ${r.tier.makerBps.toFixed(1).padStart(4)} / ${r.tier.takerBps.toFixed(1).padStart(4)} bps | ${r.takerEffectiveNetBps.toFixed(2).padStart(11)} bps | -${r.takerReductionPct.toFixed(1)}%`
      );
    }
  }
  process.exit(0);
}

const res = calculateFeeScenario({
  market: opts.market === 'futures' ? 'futures' : 'spot',
  vipLevel: opts.vip,
  monthlyVolumeUsd: opts.volume,
  makerRatioPct: opts.maker,
  leverage: opts.leverage,
  useBnbDiscount: opts.bnb,
  rebatePct: opts.rebate,
});

if (opts.json) {
  console.log(JSON.stringify(res, null, 2));
} else {
  console.log(`Binance.com ${res.market === 'futures' ? 'USD-M Futures' : 'Spot'} — ${res.tier.label} (Maker ${opts.maker}%, ${res.effectiveLeverage}x)`);
  console.log(`  Listed Rate (r_0):       ${bpsToPercentString(res.nominalBps)} (${res.nominalBps.toFixed(2)} bps)`);
  console.log(`  At Fill (r_paid):        ${bpsToPercentString(res.immediatePaidBps)} (${res.immediatePaidBps.toFixed(2)} bps, BNB -${res.appliedBnbPct}%)`);
  console.log(`  Net After Rebate (r_eff):${bpsToPercentString(res.effectiveNetBps)} (${res.effectiveNetBps.toFixed(2)} bps, Rebate ${res.appliedRebatePct}%)`);
  console.log(`  Total Fee Cut:           -${res.totalReductionPct.toFixed(2)}%${res.hitsRebateCliff ? '  [VIP 3+ Rebate Cliff: 0%]' : ''}`);
  console.log(`  Monthly Paid / Rebate:   $${res.monthlyImmediatePaidUsd.toLocaleString('en-US')} / -$${res.monthlyRebateCashbackUsd.toLocaleString('en-US')} USDC`);
  console.log(`  Annual Total Savings:    $${res.annualSavingsUsd.toLocaleString('en-US')}`);
  console.log(`  Round-Trip Margin Drag:  ${formatMarginDragPct(res.leverageMarginDragMicro)} (${res.roundTripEffectiveBps.toFixed(2)} bps)`);
}
