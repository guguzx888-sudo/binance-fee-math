# binance-fee-math

Zero-dependency, fixed-point JavaScript/TypeScript library, CLI, and open JSON/CSV dataset for calculating **exact Binance.com Global Spot & USD-M Futures trading fees**.

> Interactive web calculator & 16-language fee guides: **[bpsfees.com/en/calculator/](https://bpsfees.com/en/calculator/)**  
> Interactive 4-exchange fee comparator (Binance vs OKX vs Bybit vs Hyperliquid): **[bpsfees.com/en/compare/](https://bpsfees.com/en/compare/)**  
> 2025 Binance USDC-M Perpetual Historical Fee Replay: **[bpsfees.com/en/usdc-fee-history/](https://bpsfees.com/en/usdc-fee-history/)**  
> Full methodology & source links: **[bpsfees.com/methodology/](https://bpsfees.com/methodology/)**  
> Live machine-readable datasets: **[binance-fees.v1.json](https://bpsfees.com/data/binance-fees.v1.json)** · **[usdc-fee-history.v1.csv](https://bpsfees.com/data/usdc-fee-history.v1.csv)**

## Why this exists

Many exchange fee calculators and blog posts mistakenly add percentage discounts together (`25% BNB + 20% rebate = 45% off`). On Binance.com Global, discounts **multiply sequentially**, and rebates drop to `0%` once an account reaches **VIP 3+**:

```text
At fill:           r_paid = r_0 * (1 - d_BNB)
After USDC rebate: r_eff  = r_0 * (1 - d_BNB) * (1 - k * I_elig)
```

| Setup (Binance.com Global Regular) | Listed (`r_0`) | At Fill (`r_paid`) | Net (`r_eff`) | True Cut | Cost / $1M |
| --- | ---: | ---: | ---: | ---: | ---: |
| USDT Spot + 25% BNB + 20% Rebate | `10.00 bps` | `7.50 bps` | **`6.00 bps`** | `-40.0%` | `$600` |
| USDC Spot Taker + 25% BNB + 20% Rebate (Maker: 10.0 -> 6.00) | `9.50 bps` | `7.125 bps` | **`5.70 bps`** | `-40.0%` | `$570` |
| USD-M Perp Taker + 10% BNB + 10% Rebate | `5.00 bps` | `4.50 bps` | **`4.05 bps`** | `-19.0%` | `$405` |
| USD-M Perp Taker + 10% BNB + 20% Rebate | `5.00 bps` | `4.50 bps` | **`3.60 bps`** | `-28.0%` | `$360` |
| Spot VIP 3 (50/50 M/T, 0% Rebate Cliff) | `5.00 bps` | `3.75 bps` | **`3.75 bps`** | `-25.0%` | `$375` |

## Usage

### Programmatic API (Node.js >= 18 / ESM / TypeScript)

```js
import {
  calculateFeeScenario,
  calcUsdcSpotRegularFee,
  calcBnbDrawdownBreakEvenPct,
  calcWithdrawalDragBps,
  formatMarginDragPct,
} from 'binance-fee-math';

// 1. Spot Regular ($500K/mo, 50% Maker, BNB ON, 20% rebate)
const spot = calculateFeeScenario({
  market: 'spot',
  vipLevel: 0,
  monthlyVolumeUsd: 500_000,
  makerRatioPct: 50,
  useBnbDiscount: true,
  rebatePct: 20,
});
console.log(spot.effectiveNetBps, spot.annualSavingsUsd); // 6, 2400

// 2. 10x USD-M Perpetual Taker margin drag
const perp = calculateFeeScenario({
  market: 'futures',
  vipLevel: 0,
  monthlyVolumeUsd: 1_000_000,
  makerRatioPct: 0,
  leverage: 10,
  useBnbDiscount: true,
  rebatePct: 10,
});
console.log(formatMarginDragPct(perp.leverageMarginDragMicro)); // "0.810%"

// 3. Static BNB break-even drawdown (2% account weight, 2x monthly turnover)
console.log(calcBnbDrawdownBreakEvenPct(2, 0.02)); // 30 (%)

// 4. Flat on-chain withdrawal fee drag ($5 fee on $500 withdrawal)
console.log(calcWithdrawalDragBps(5, 500));
// { flatFeeUsd: 5, transferUsd: 500, dragBps: 100, dragPct: 1, equivalentSpotFills: 16.67 }
```

### CLI

```bash
# Calculate a Spot or Futures fee scenario
node bin/cli.js --market futures --vip 0 --volume 1000000 --maker 0 --leverage 10 --rebate 10

# Print the full Regular–VIP 9 fee table
node bin/cli.js --market spot --table

# Calculate flat on-chain withdrawal fee drag in basis points
node bin/cli.js --withdrawal-fee 5 --transfer 500
```

## Open Datasets Included

- `data/binance-fees.v1.json` — Regular–VIP 9 Spot & USD-M Futures tiers, formulas, and 4-venue base benchmarks
- `data/binance-spot-fees.v1.csv` — RFC 4180 CSV (Spot Regular–VIP 9)
- `data/binance-futures-fees.v1.csv` — RFC 4180 CSV (USD-M Futures Regular–VIP 9)
- `data/usdc-fee-history.v1.csv` — 2025 Binance.com USDC-M perpetual promotional fee windows (3 regimes from `2025-03-05T06:00:00Z` to `2026-03-19T23:59:00Z` VIP 1 cutoff, with official Binance announcement URLs)

### 2025 USDC-M Perpetual Fee Replay Summary

| Window (UTC) | Maker | Regular Taker | VIP 1 Taker |
| --- | ---: | ---: | ---: |
| `2025-03-05T06:00Z` – `2025-09-11T08:00Z` | `0.00 bps` | `4.00 bps` | `3.20 bps` |
| `2025-09-11T08:00Z` – `2025-12-10T08:00Z` | `0.00 bps` | `2.75 bps` | `2.20 bps` |
| `2025-12-10T08:00Z` – `2026-03-19T23:59Z` | `0.00 bps` | `4.00 bps` | `3.20 bps` |

Interactive replay calculator & full citations: **[bpsfees.com/en/usdc-fee-history/](https://bpsfees.com/en/usdc-fee-history/)**

## Scope & Disclaimer

Applies to **Binance.com (Global)** standard USDT/USDC trading pairs. Excludes Binance.US, Binance Japan, Binance TR, and temporary zero-fee promotional pairs (historical USDC promotional regimes are stored separately in `data/usdc-fee-history.v1.csv`). Regional product and referral program restrictions apply (for example, EU/EEA referral exclusion since July 1, 2026, Turkey retail referral restrictions, and Brazil derivatives restrictions). Independently maintained by [BasisPoint Research](https://bpsfees.com); not owned by or endorsed by Binance. Always verify live rates inside your Binance Fee Schedule dashboard.

## License

MIT
