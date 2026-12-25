import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import {
  bpsToPercentString,
  calculateFeeScenario,
  calcBnbDrawdownBreakEvenPct,
  calcUsdcSpotRegularFee,
  calcWithdrawalDragBps,
  formatMarginDragPct,
  generateTierTableRows,
} from '../src/index.js';

test('Spot Regular multiplicative math: 25% BNB + 20% rebate = 0.0600% (-40.0%, NOT -45%)', () => {
  const res = calculateFeeScenario({
    market: 'spot',
    vipLevel: 0,
    monthlyVolumeUsd: 1_000_000,
    makerRatioPct: 0,
    useBnbDiscount: true,
    rebatePct: 20,
    leverage: 10, // Spot MUST ignore leverage and stay 1x
  });
  assert.equal(res.effectiveLeverage, 1);
  assert.equal(res.nominalBps, 10.0);
  assert.equal(res.immediatePaidBps, 7.5);
  assert.equal(res.effectiveNetBps, 6.0);
  assert.equal(res.totalReductionPct, 40.0);
  assert.equal(bpsToPercentString(res.effectiveNetBps), '0.0600%');
  assert.equal(formatMarginDragPct(res.leverageMarginDragMicro), '0.120%');
  assert.equal(res.costPerMillionUsd, 600);
});

test('USD-M Futures Regular Taker: 10% BNB + 10%/20% rebate & 10x margin drag', () => {
  const fut10 = calculateFeeScenario({
    market: 'futures',
    vipLevel: 0,
    monthlyVolumeUsd: 1_000_000,
    makerRatioPct: 0,
    useBnbDiscount: true,
    rebatePct: 10,
    leverage: 10,
  });
  assert.equal(fut10.immediatePaidBps, 4.5);
  assert.equal(fut10.effectiveNetBps, 4.05);
  assert.equal(fut10.totalReductionPct, 19.0);
  assert.equal(formatMarginDragPct(fut10.leverageMarginDragMicro), '0.810%');

  const fut20 = calculateFeeScenario({
    market: 'futures',
    vipLevel: 0,
    monthlyVolumeUsd: 1_000_000,
    makerRatioPct: 0,
    useBnbDiscount: true,
    rebatePct: 20,
    leverage: 10,
  });
  assert.equal(fut20.effectiveNetBps, 3.6);
  assert.equal(fut20.totalReductionPct, 28.0);
  assert.equal(formatMarginDragPct(fut20.leverageMarginDragMicro), '0.720%');
});

test('VIP 3+ rebate cliff enforces 0% rebate on both Spot and Futures', () => {
  const spotVip3 = calculateFeeScenario({
    market: 'spot',
    vipLevel: 3,
    monthlyVolumeUsd: 20_000_000,
    makerRatioPct: 50,
    useBnbDiscount: true,
    rebatePct: 20,
  });
  assert.equal(spotVip3.hitsRebateCliff, true);
  assert.equal(spotVip3.appliedRebatePct, 0);
  assert.equal(spotVip3.effectiveNetBps, 3.75);

  const futVip2 = calculateFeeScenario({
    market: 'futures',
    vipLevel: 2,
    monthlyVolumeUsd: 10_000_000,
    makerRatioPct: 0,
    useBnbDiscount: true,
    rebatePct: 20,
  });
  assert.equal(futVip2.hitsRebateCliff, false);
  assert.equal(futVip2.effectiveNetBps, 2.88);
});

test('BNB static drawdown break-even, USDC Spot 5.70 bps, and withdrawal fee drag', () => {
  assert.equal(calcBnbDrawdownBreakEvenPct(2, 0.02), 30.0);

  const usdc = calcUsdcSpotRegularFee({ useBnbDiscount: true, rebatePct: 20 });
  assert.equal(usdc.maker.nominalBps, 10.0);
  assert.equal(usdc.maker.effectiveNetBps, 6.0);
  assert.equal(usdc.taker.nominalBps, 9.5);
  assert.equal(usdc.taker.immediatePaidBps, 7.125);
  assert.equal(usdc.taker.effectiveNetBps, 5.7);
  assert.equal(usdc.taker.costPerMillionUsd, 570);

  const wd = calcWithdrawalDragBps(5, 500);
  assert.equal(wd.dragBps, 100.0);
  assert.equal(wd.dragPct, 1.0);
  assert.equal(wd.equivalentSpotFills, 16.67);

  assert.equal(generateTierTableRows('spot', 20).length, 10);
  assert.equal(generateTierTableRows('futures', 10).length, 10);
});

test('CLI outputs valid JSON for spot scenario and withdrawal drag', () => {
  const spotOut = JSON.parse(
    execFileSync(process.execPath, ['bin/cli.js', '--market', 'spot', '--volume', '1000000', '--maker', '0', '--json'], {
      encoding: 'utf8',
    })
  );
  assert.equal(spotOut.effectiveNetBps, 6.0);

  const wdOut = JSON.parse(
    execFileSync(process.execPath, ['bin/cli.js', '--withdrawal-fee', '5', '--transfer', '500', '--json'], {
      encoding: 'utf8',
    })
  );
  assert.equal(wdOut.dragBps, 100.0);
});
