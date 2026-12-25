export type MarketType = 'spot' | 'futures';

export interface FeeTier {
  readonly level: number;
  readonly label: string;
  readonly volume30dUsdMin: number;
  readonly bnbBalanceMin: number;
  readonly makerBps: number;
  readonly takerBps: number;
  readonly rebateEligible: boolean;
}

export interface FeeScenarioInput {
  market: MarketType;
  vipLevel?: number;
  monthlyVolumeUsd: number;
  makerRatioPct?: number;
  useBnbDiscount?: boolean;
  rebatePct?: number;
  leverage?: number;
  rebateValidMonths?: number;
}

export interface FeeScenarioResult {
  market: MarketType;
  tier: FeeTier;
  effectiveLeverage: number;
  rebateValidMonths: number;
  nominalBps: number;
  immediatePaidBps: number;
  effectiveNetBps: number;
  appliedBnbPct: number;
  appliedRebatePct: number;
  totalReductionPct: number;
  hitsRebateCliff: boolean;
  monthlyGrossUsd: number;
  monthlyImmediatePaidUsd: number;
  monthlyRebateCashbackUsd: number;
  monthlyEffectiveNetUsd: number;
  annualSavingsUsd: number;
  annualRebateOnlyUsd: number;
  costPerMillionUsd: number;
  roundTripEffectiveBps: number;
  leverageMarginDragMicro: number;
  leverageMarginDragPct: number;
}

export interface UsdcSpotFeeLeg {
  nominalBps: number;
  immediatePaidBps: number;
  effectiveNetBps: number;
  costPerMillionUsd: number;
}

export interface UsdcSpotFeeResult {
  maker: UsdcSpotFeeLeg;
  taker: UsdcSpotFeeLeg;
}

export interface WithdrawalDragResult {
  flatFeeUsd: number;
  transferUsd: number;
  dragBps: number;
  dragPct: number;
  equivalentSpotFills: number;
}

export interface TierTableRow {
  tier: FeeTier;
  makerBnbPaidBps: number;
  takerBnbPaidBps: number;
  makerEffectiveNetBps: number;
  takerEffectiveNetBps: number;
  makerReductionPct: number;
  takerReductionPct: number;
}

export const BINANCE_FEE_SCHEDULE: {
  readonly schemaVersion: string;
  readonly entityScope: string;
  readonly verifiedAt: string;
  readonly sourceUrl: string;
  readonly cryptoFeeUrl: string;
  readonly discounts: {
    readonly spotBnbDiscountPct: number;
    readonly futuresBnbDiscountPct: number;
    readonly spotMaxReferralRebatePct: number;
    readonly futuresMaxReferralRebatePct: number;
    readonly futuresBaselineModeledRebatePct: number;
    readonly spotRebateMaxVipLevel: number;
    readonly futuresRebateMaxVipLevel: number;
    readonly futuresStandardValidityMonths: number;
    readonly usdcSpotRegularMakerNominalBps: number;
    readonly usdcSpotRegularTakerNominalBps: number;
  };
  readonly spotTiers: readonly FeeTier[];
  readonly usdmFuturesTiers: readonly FeeTier[];
};

export function getTier(market: MarketType, vipLevel: number): FeeTier;
export function calculateFeeScenario(input: FeeScenarioInput): FeeScenarioResult;
export function formatMarginDragPct(marginDragMicro: number): string;
export function bpsToPercentString(bps: number, decimals?: number): string;
export function calcBnbDrawdownBreakEvenPct(monthlyTurnover: number, bnbEquityWeight: number): number;
export function calcUsdcSpotRegularFee(opts?: { useBnbDiscount?: boolean; rebatePct?: number }): UsdcSpotFeeResult;
export function calcWithdrawalDragBps(
  flatFeeUsd: number,
  transferUsd: number,
  referenceSpotNetBps?: number
): WithdrawalDragResult;
export function generateTierTableRows(market: MarketType, rebatePct?: number): TierTableRow[];
