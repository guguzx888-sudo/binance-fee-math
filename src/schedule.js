/**
 * Verified Binance.com Global fee schedule snapshot (v1.1.0).
 * Source & full documentation: https://bpsfees.com/data-sources/
 * Official Binance fee page: https://www.binance.com/en/fee/trading
 */

export const BINANCE_FEE_SCHEDULE = Object.freeze({
  schemaVersion: '1.1.0',
  entityScope: 'Binance.com (Global)',
  verifiedAt: '2026-12-23',
  sourceUrl: 'https://www.binance.com/en/fee/trading',
  cryptoFeeUrl: 'https://www.binance.com/en/fee/cryptoFee',
  discounts: Object.freeze({
    spotBnbDiscountPct: 25,
    futuresBnbDiscountPct: 10,
    spotMaxReferralRebatePct: 20,
    futuresMaxReferralRebatePct: 20,
    futuresBaselineModeledRebatePct: 10,
    spotRebateMaxVipLevel: 2,
    futuresRebateMaxVipLevel: 2,
    futuresStandardValidityMonths: 12,
    usdcSpotRegularMakerNominalBps: 10.0,
    usdcSpotRegularTakerNominalBps: 9.5,
  }),
  spotTiers: Object.freeze([
    { level: 0, label: 'Regular', volume30dUsdMin: 0, bnbBalanceMin: 0, makerBps: 10.0, takerBps: 10.0, rebateEligible: true },
    { level: 1, label: 'VIP 1', volume30dUsdMin: 1_000_000, bnbBalanceMin: 5, makerBps: 9.0, takerBps: 10.0, rebateEligible: true },
    { level: 2, label: 'VIP 2', volume30dUsdMin: 5_000_000, bnbBalanceMin: 25, makerBps: 8.0, takerBps: 10.0, rebateEligible: true },
    { level: 3, label: 'VIP 3', volume30dUsdMin: 20_000_000, bnbBalanceMin: 100, makerBps: 4.0, takerBps: 6.0, rebateEligible: false },
    { level: 4, label: 'VIP 4', volume30dUsdMin: 75_000_000, bnbBalanceMin: 500, makerBps: 4.0, takerBps: 5.2, rebateEligible: false },
    { level: 5, label: 'VIP 5', volume30dUsdMin: 150_000_000, bnbBalanceMin: 1_000, makerBps: 2.5, takerBps: 3.1, rebateEligible: false },
    { level: 6, label: 'VIP 6', volume30dUsdMin: 400_000_000, bnbBalanceMin: 1_750, makerBps: 2.0, takerBps: 2.9, rebateEligible: false },
    { level: 7, label: 'VIP 7', volume30dUsdMin: 800_000_000, bnbBalanceMin: 3_000, makerBps: 1.9, takerBps: 2.8, rebateEligible: false },
    { level: 8, label: 'VIP 8', volume30dUsdMin: 2_000_000_000, bnbBalanceMin: 4_500, makerBps: 1.6, takerBps: 2.5, rebateEligible: false },
    { level: 9, label: 'VIP 9', volume30dUsdMin: 4_000_000_000, bnbBalanceMin: 5_500, makerBps: 1.1, takerBps: 2.3, rebateEligible: false },
  ]),
  usdmFuturesTiers: Object.freeze([
    { level: 0, label: 'Regular', volume30dUsdMin: 0, bnbBalanceMin: 0, makerBps: 2.0, takerBps: 5.0, rebateEligible: true },
    { level: 1, label: 'VIP 1', volume30dUsdMin: 5_000_000, bnbBalanceMin: 5, makerBps: 1.8, takerBps: 5.0, rebateEligible: true },
    { level: 2, label: 'VIP 2', volume30dUsdMin: 10_000_000, bnbBalanceMin: 25, makerBps: 1.6, takerBps: 4.0, rebateEligible: true },
    { level: 3, label: 'VIP 3', volume30dUsdMin: 50_000_000, bnbBalanceMin: 100, makerBps: 1.2, takerBps: 3.2, rebateEligible: false },
    { level: 4, label: 'VIP 4', volume30dUsdMin: 600_000_000, bnbBalanceMin: 500, makerBps: 1.0, takerBps: 3.0, rebateEligible: false },
    { level: 5, label: 'VIP 5', volume30dUsdMin: 1_000_000_000, bnbBalanceMin: 1_000, makerBps: 0.8, takerBps: 2.7, rebateEligible: false },
    { level: 6, label: 'VIP 6', volume30dUsdMin: 2_500_000_000, bnbBalanceMin: 1_750, makerBps: 0.6, takerBps: 2.5, rebateEligible: false },
    { level: 7, label: 'VIP 7', volume30dUsdMin: 5_000_000_000, bnbBalanceMin: 3_000, makerBps: 0.4, takerBps: 2.2, rebateEligible: false },
    { level: 8, label: 'VIP 8', volume30dUsdMin: 12_500_000_000, bnbBalanceMin: 4_500, makerBps: 0.2, takerBps: 2.0, rebateEligible: false },
    { level: 9, label: 'VIP 9', volume30dUsdMin: 25_000_000_000, bnbBalanceMin: 5_500, makerBps: 0.0, takerBps: 1.7, rebateEligible: false },
  ]),
});
