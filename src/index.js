import { BINANCE_FEE_SCHEDULE } from './schedule.js';

export { BINANCE_FEE_SCHEDULE };

const BPS_SCALE = 10_000;

function roundTo(val, decimals) {
  const f = 10 ** decimals;
  return Math.round((val + Number.EPSILON) * f) / f;
}

/**
 * Look up a Binance.com Global Spot or USD-M Futures tier (level 0..9).
 */
export function getTier(market, vipLevel) {
  const tiers = market === 'spot' ? BINANCE_FEE_SCHEDULE.spotTiers : BINANCE_FEE_SCHEDULE.usdmFuturesTiers;
  const clamped = Math.max(0, Math.min(tiers.length - 1, Math.trunc(vipLevel)));
  return tiers[clamped];
}

/**
 * Compute exact Binance.com fee breakdown using fixed-point basis-point math.
 *
 * Formulas:
 *   r_paid = r_0 * (1 - d_BNB)
 *   r_eff  = r_0 * (1 - d_BNB) * (1 - k * I_elig)
 *
 * Spot always enforces 1x leverage. Referral rebate drops to 0% at VIP 3+.
 */
export function calculateFeeScenario(input) {
  const market = input.market === 'futures' ? 'futures' : 'spot';
  const tier = getTier(market, input.vipLevel ?? 0);
  const makerRatio = Math.max(0, Math.min(100, input.makerRatioPct ?? 0)) / 100;
  const takerRatio = 1 - makerRatio;
  const volume = Math.max(0, Number.isFinite(input.monthlyVolumeUsd) ? input.monthlyVolumeUsd : 0);

  const rawLeverage = Math.max(1, Number.isFinite(input.leverage ?? 1) ? (input.leverage ?? 1) : 1);
  const effectiveLeverage = market === 'futures' ? rawLeverage : 1;

  const rebateValidMonths = Math.max(
    0,
    Math.min(12, Math.trunc(input.rebateValidMonths ?? BINANCE_FEE_SCHEDULE.discounts.futuresStandardValidityMonths))
  );

  const bnbMax =
    market === 'spot'
      ? BINANCE_FEE_SCHEDULE.discounts.spotBnbDiscountPct
      : BINANCE_FEE_SCHEDULE.discounts.futuresBnbDiscountPct;
  const rebateCap =
    market === 'spot'
      ? BINANCE_FEE_SCHEDULE.discounts.spotMaxReferralRebatePct
      : BINANCE_FEE_SCHEDULE.discounts.futuresMaxReferralRebatePct;

  const appliedBnbPct = input.useBnbDiscount ? bnbMax : 0;
  const requestedRebatePct = Math.max(0, Math.min(rebateCap, input.rebatePct ?? 0));
  const hitsRebateCliff = requestedRebatePct > 0 && !tier.rebateEligible;
  const appliedRebatePct = tier.rebateEligible ? requestedRebatePct : 0;

  const nominalScaled = Math.round((tier.makerBps * makerRatio + tier.takerBps * takerRatio) * BPS_SCALE);
  const paidScaled = Math.round((nominalScaled * (100 - appliedBnbPct)) / 100);
  const effectiveScaled = Math.round((paidScaled * (100 - appliedRebatePct)) / 100);

  const nominalBps = roundTo(nominalScaled / BPS_SCALE, 4);
  const immediatePaidBps = roundTo(paidScaled / BPS_SCALE, 4);
  const effectiveNetBps = roundTo(effectiveScaled / BPS_SCALE, 4);

  const totalReductionPct =
    nominalScaled === 0 ? 0 : roundTo(((nominalScaled - effectiveScaled) / nominalScaled) * 100, 2);

  const monthlyGrossUsd = roundTo((volume * nominalBps) / 10_000, 2);
  const monthlyImmediatePaidUsd = roundTo((volume * immediatePaidBps) / 10_000, 2);
  const monthlyEffectiveNetUsd = roundTo((volume * effectiveNetBps) / 10_000, 2);
  const monthlyRebateCashbackUsd = roundTo((volume * (immediatePaidBps - effectiveNetBps)) / 10_000, 2);

  const annualBnbSavingsUsd = roundTo(((volume * (nominalBps - immediatePaidBps)) / 10_000) * 12, 2);
  const annualRebateOnlyUsd = roundTo(((volume * (immediatePaidBps - effectiveNetBps)) / 10_000) * rebateValidMonths, 2);
  const annualSavingsUsd = roundTo(annualBnbSavingsUsd + annualRebateOnlyUsd, 2);

  const costPerMillionUsd = roundTo(effectiveNetBps * 100, 2);
  const roundTripEffectiveBps = roundTo(effectiveNetBps * 2, 4);
  const leverageMarginDragMicro = effectiveScaled * 2 * effectiveLeverage;
  const leverageMarginDragPct = roundTo(leverageMarginDragMicro / 1_000_000, 4);

  return {
    market,
    tier,
    effectiveLeverage,
    rebateValidMonths,
    nominalBps,
    immediatePaidBps,
    effectiveNetBps,
    appliedBnbPct,
    appliedRebatePct,
    totalReductionPct,
    hitsRebateCliff,
    monthlyGrossUsd,
    monthlyImmediatePaidUsd,
    monthlyRebateCashbackUsd,
    monthlyEffectiveNetUsd,
    annualSavingsUsd,
    annualRebateOnlyUsd,
    costPerMillionUsd,
    roundTripEffectiveBps,
    leverageMarginDragMicro,
    leverageMarginDragPct,
  };
}

/** Format integer micro-percent margin drag to 3 decimals without IEEE-754 float drift. */
export function formatMarginDragPct(marginDragMicro) {
  const thousandths = Math.round(marginDragMicro / 1000);
  return `${(thousandths / 1000).toFixed(3)}%`;
}

/** Convert basis points to a percentage string (e.g., 6.00 -> "0.0600%"). */
export function bpsToPercentString(bps, decimals = 4) {
  return `${(bps / 100).toFixed(decimals)}%`;
}

/**
 * Annual BNB price drawdown break-even (%) where 12 months of 25% Spot BNB
 * savings (2.50 bps per fill) equals mark-to-market BNB inventory loss.
 */
export function calcBnbDrawdownBreakEvenPct(monthlyTurnover, bnbEquityWeight) {
  const spotBnbSavingRatio =
    (BINANCE_FEE_SCHEDULE.spotTiers[0].takerBps / 10_000) *
    (BINANCE_FEE_SCHEDULE.discounts.spotBnbDiscountPct / 100);
  return roundTo(((12 * monthlyTurnover * spotBnbSavingRatio) / bnbEquityWeight) * 100, 1);
}

/**
 * Compute Regular-tier USDC Spot net fees:
 * Official Binance Spot schedule lists Regular USDC pairs as Standard (10.0 bps) Maker / 0.095% (9.5 bps) Taker.
 */
export function calcUsdcSpotRegularFee({ useBnbDiscount = true, rebatePct = 20 } = {}) {
  const bnbPct = useBnbDiscount ? BINANCE_FEE_SCHEDULE.discounts.spotBnbDiscountPct : 0;
  const appReb = Math.max(0, Math.min(BINANCE_FEE_SCHEDULE.discounts.spotMaxReferralRebatePct, rebatePct));
  const calcLeg = (nomBps) => {
    const nominalScaled = Math.round(nomBps * BPS_SCALE);
    const paidScaled = Math.round((nominalScaled * (100 - bnbPct)) / 100);
    const effScaled = Math.round((paidScaled * (100 - appReb)) / 100);
    return {
      nominalBps: roundTo(nominalScaled / BPS_SCALE, 4),
      immediatePaidBps: roundTo(paidScaled / BPS_SCALE, 4),
      effectiveNetBps: roundTo(effScaled / BPS_SCALE, 4),
      costPerMillionUsd: roundTo((effScaled / BPS_SCALE) * 100, 2),
    };
  };
  return {
    maker: calcLeg(BINANCE_FEE_SCHEDULE.discounts.usdcSpotRegularMakerNominalBps),
    taker: calcLeg(BINANCE_FEE_SCHEDULE.discounts.usdcSpotRegularTakerNominalBps),
  };
}

/**
 * Express a flat on-chain withdrawal fee in basis points and equivalent Spot trades.
 */
export function calcWithdrawalDragBps(flatFeeUsd, transferUsd, referenceSpotNetBps = 6.0) {
  if (!Number.isFinite(transferUsd) || transferUsd <= 0) {
    throw new RangeError('transferUsd must be a positive number');
  }
  const fee = Math.max(0, Number.isFinite(flatFeeUsd) ? flatFeeUsd : 0);
  const dragBps = roundTo((fee / transferUsd) * 10_000, 2);
  const dragPct = roundTo((fee / transferUsd) * 100, 4);
  const equivalentSpotFills = referenceSpotNetBps > 0 ? roundTo(dragBps / referenceSpotNetBps, 2) : 0;
  return { flatFeeUsd: fee, transferUsd, dragBps, dragPct, equivalentSpotFills };
}

/** Generate full Regular–VIP 9 fee rows for a market and referral rebate rate. */
export function generateTierTableRows(market, rebatePct = 20) {
  const tiers = market === 'spot' ? BINANCE_FEE_SCHEDULE.spotTiers : BINANCE_FEE_SCHEDULE.usdmFuturesTiers;
  return tiers.map((tier) => {
    const maker = calculateFeeScenario({
      market,
      vipLevel: tier.level,
      monthlyVolumeUsd: 1_000_000,
      makerRatioPct: 100,
      useBnbDiscount: true,
      rebatePct,
    });
    const taker = calculateFeeScenario({
      market,
      vipLevel: tier.level,
      monthlyVolumeUsd: 1_000_000,
      makerRatioPct: 0,
      useBnbDiscount: true,
      rebatePct,
    });
    return {
      tier,
      makerBnbPaidBps: maker.immediatePaidBps,
      takerBnbPaidBps: taker.immediatePaidBps,
      makerEffectiveNetBps: maker.effectiveNetBps,
      takerEffectiveNetBps: taker.effectiveNetBps,
      makerReductionPct: maker.totalReductionPct,
      takerReductionPct: taker.totalReductionPct,
    };
  });
}
