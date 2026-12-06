import type { Protocol } from './model.ts';

type Playbook = string[][];
// Three activity slots, each with alternatives selected from a stable slug hash.
// These are conditional routes to investigate, not claims of eligibility or deployed products.
const playbooks: Record<string, Playbook> = {
  'CEX': [
    ['Execute 2–3 small spot trades over 7 days; track spread and fees, and avoid wash trading.', 'Build useful spot volume in 2 liquid pairs over 2 weeks; record net execution costs.'],
    ['If eligible, make a small perp trade at no more than 1x leverage over 7 days; monitor funding and close deliberately.', 'If perps are supported in your region, place maker orders for 1 week at no more than 1x leverage; cancel unfilled orders.'],
    ['Compare Earn redemption terms and place at most 20% of capital for 2 weeks; review Launchpad participation rules before committing more.', 'Test flexible Earn for 1 week; inspect Launchpad lockups and eligibility, and skip participation if the terms or regional access are unclear.'],
  ],
  'Bridge': [
    ['Confirm a supported route and transfer 10% of capital across chains in 1 day; verify the destination asset and receipt.', 'Quote two supported cross-chain routes; send a 10% test transfer and verify settlement within 2 days.'],
    ['Transfer the remaining planned amount in two batches over 2 weeks only after the test settles; keep origin-chain gas.', 'Make one return transfer over 7 days using a verified route; compare settlement, slippage and withdrawal limits.'],
    ['If public bridge liquidity is supported, allocate at most 20% to a liquid route for 2 weeks; otherwise repeat one useful transfer without forcing volume.', 'Inspect bridge liquidity access and cap any supported LP deposit at 20% for 3 weeks; if unavailable, retain funds and audit transfer receipts.'],
  ],
  'Risk Curators': [
    ['Choose one curator vault after reading collateral, market caps and bad-debt exposure; compare two curators over 2 days.', 'Compare two curator vaults over 3 days; select the one with transparent caps, liquid collateral and clear withdrawal rules.'],
    ['Allocate 25% to the chosen curator vault for 2 weeks; verify shares, net APY and utilization before adding capital.', 'Supply to one curator vault in two tranches across 1 week; keep 50% uncommitted until a withdrawal succeeds.'],
    ['Monitor curator changes, new collateral and supply-cap updates every 3 days for 1 month; exit if risk settings weaken.', 'Read curator proposals weekly for 1 month; reduce exposure if caps rise quickly or withdrawals queue.'],
  ],
  'Liquid Staking': [
    ['Stake 25% of capital through the verified staking flow over 2 days; record validator, receipt ratio and exit delay.', 'Compare validator fees and stake in two tranches over 1 week; verify the receipt token contract.'],
    ['Hold the receipt token for 3 weeks; reconcile accrued staking yield and compare secondary-market discount to redemption.', 'Keep the receipt token for 1 month and check validator performance and redemption queues every 7 days.'],
    ['If supported, use at most 20% of the receipt in a lending market or deep DEX pool for 2 weeks; avoid recursive leverage.', 'Compare receipt-token lending versus DEX liquidity for 2 weeks; deploy at most 20% only when net yield covers fees and depeg risk.'],
  ],
  'Restaking': [
    ['Inspect operator allocations and slashing conditions over 3 days; stake a 25% test allocation only after reading exit terms.', 'Review restaking operators and delegation limits for 2 days, then stake a small first tranche through the verified interface.'],
    ['Hold the receipt token for 3 weeks, tracking slashing exposure and withdrawal queues; avoid unknown receipt wrappers.', 'Keep the restaked receipt for 1 month; inspect operator changes and reward sources every 7 days.'],
    ['If supported, place at most 15% of the receipt in a deep lending market or DEX pool for 2 weeks; never loop slashing exposure.', 'Evaluate receipt-token lending or DEX pools over 1 week; cap any allocation at 15% and preserve unstaking liquidity.'],
  ],
  'Dexs': [
    ['Swap 10% between two liquid assets in 3 sessions over 1 week; set slippage at 0.5% or lower and log volume.', 'Execute three useful swaps over 2 weeks in the deepest pair; compare quoted and received amounts.'],
    ['If concentrated liquidity is offered, supply 25% in a range about 10% either side of spot for 2 weeks; otherwise use a deep full-range pair.', 'Deploy 25% to a liquid LP pair for 2 weeks; for concentrated pools, begin with a wide 20% range and record entry prices.'],
    ['Review LP range and volume every 3 days for 1 month; rebalance only when expected fees exceed gas and impermanent loss.', 'Track volume, earned fees and impermanent loss weekly for 1 month; widen an inactive range rather than churning transactions.'],
  ],
  'Lending': [
    ['Supply 25% in the deepest supported collateral market for 2 weeks; inspect utilization, oracle and supply caps first.', 'Compare two supply markets for 2 days; deposit a first tranche only into an asset you can afford to hold.'],
    ['If borrowing is available, borrow a liquid stablecoin at no more than 20% loan-to-value for 1 week; keep health factor above 2.', 'Open a small borrow against collateral for 7 days at at most 20% loan-to-value; reserve funds for instant repayment.'],
    ['Model one optional supply-borrow loop over 2 days; skip it if net yield is negative, and cap total leverage at 1.2x for 2 weeks.', 'Compare supply yield to borrow APR weekly for 1 month; use at most one loop and unwind if health factor approaches 2.'],
  ],
  'Derivatives': [
    ['Place small maker perp orders in a liquid market over 1 week; limit leverage to 1x and avoid self-trading volume.', 'Trade a small liquid perp across 3 sessions in 2 weeks using maker orders; log volume and execution fees.'],
    ['Maintain a small hedged position for 3 days to observe open-interest and funding mechanics; cap margin at 20% of capital.', 'Track open interest and maintain a small risk-capped position for 7 days; stop if funding overwhelms the planned budget.'],
    ['Review funding, liquidation distance and maker fill rate daily for 2 weeks; close positions before increasing collateral.', 'Compare net funding and spread capture weekly for 1 month; cancel stale maker orders and reduce size in thin markets.'],
  ],
  'RWA': [
    ['Check jurisdiction, KYC and redemption minimums for 3 days; mint or buy a small tokenized asset only if eligible.', 'Read issuer reserve and redemption reports over 2 days; buy or mint a test tranche of an eligible tokenized asset.'],
    ['Hold the tokenized asset for 1 month; reconcile distributed yield against custody, management and redemption fees.', 'Hold for 3 weeks and record accrued yield; verify that the underlying asset and legal claim match your expectations.'],
    ['Test secondary liquidity or request a partial redemption within 2 weeks; compare settlement delays and issuer minimums.', 'Compare tokenized-asset exit quotes weekly for 1 month; keep 50% liquid outside any gated redemption product.'],
  ],
  'Basis Trading': [
    ['Inspect cash-and-carry exposure and hedge counterparties over 3 days; allocate 25% only to a strategy with readable positions.', 'Compare spot and futures basis over 1 week; test a small cash-and-carry allocation only if custody and hedging are clear.'],
    ['Hold the hedged strategy for 2 weeks; track funding-rate capture net of trading, borrowing and management fees.', 'Monitor spot hedge balance and funding-rate capture daily for 2 weeks; do not add directional leverage.'],
    ['Stress-test negative funding and basis reversal over 2 days; reduce exposure if the hedge drifts by more than 5% during the next month.', 'Reconcile collateral, hedge notional and net carry weekly for 1 month; exit if persistent negative funding erases expected yield.'],
  ],
  'Onchain Capital Allocator': [
    ['Read strategy allocations and manager permissions for 2 days; choose a liquid strategy with explicit position limits.', 'Compare two strategy mandates over 3 days; inspect assets, managers and withdrawal constraints before allocating.'],
    ['Allocate 25% to the selected strategy in two tranches over 1 week; record receipt shares and management fees.', 'Deposit a first tranche into one disclosed strategy for 2 weeks; verify share accounting before increasing allocation.'],
    ['Review allocation drift and rebalance back to your 25% limit weekly for 1 month; inspect new strategy exposures.', 'Monitor manager changes every 3 days for 1 month; rebalance if concentration or withdrawal queues exceed your limits.'],
  ],
  'Yield': [
    ['Compare two vaults over 2 days using net APY, underlying assets and withdrawal conditions; choose a liquid vault.', 'Read vault strategy and harvest fees over 3 days; select a transparent source of yield rather than the highest headline APY.'],
    ['Deposit 25% for 2 weeks and record vault shares; verify whether yield auto-compounds or requires a harvest.', 'Allocate in two vault deposits over 1 week; check auto-compounding and compare shares to the underlying balance.'],
    ['Reconcile auto-compounded yield against fees weekly for 1 month; avoid harvesting when gas exceeds accrued rewards.', 'Track share price and net yield every 7 days for 1 month; rebalance only when the improvement covers all exit fees.'],
  ],
  'Chain': [
    ['Verify the official bridge route over 1 day, bridge 10% into the chain and retain enough native gas for two exits.', 'Bridge a 10% test allocation into the chain over 2 days; verify block-explorer receipts before moving more.'],
    ['Use two native apps over 2 weeks: make a small swap and a small supply deposit if supported; record app contracts.', 'Spread useful activity across a native DEX and lending app over 3 weeks; cap each app at 20% and skip unsupported flows.'],
    ['Return weekly for 1 month to check positions and make a useful native-app transaction; avoid repetitive empty transfers.', 'Maintain activity on 3 separate days over 1 month; track transaction fees and withdraw idle app balances.'],
  ],
  'CDP': [
    ['Inspect collateral and stability fees over 2 days, then open one vault with a small first tranche.', 'Choose a liquid supported collateral asset and inspect oracle behavior for 3 days before opening a CDP.'],
    ['Mint stablecoin against collateral at no more than 20% loan-to-value for 2 weeks; keep health factor above 2.', 'Mint a small stablecoin balance for 7 days against overcollateralized assets; reserve the full debt plus stability fees.'],
    ['Monitor collateral ratio every 2 days for 1 month; repay a small part of the stablecoin debt before adding exposure.', 'Compare stability fees and stablecoin peg weekly for 1 month; repay and close if liquidation headroom shrinks.'],
  ],
  'Farm': [
    ['Select a deep LP pair and inspect reward emissions over 2 days; allocate at most 25% to liquidity.', 'Compare LP fees with reward dilution for 3 days; deposit into a liquid pair only after checking exit restrictions.'],
    ['Stake the LP receipt in the reward farm for 2 weeks if supported; verify reward contracts and vesting before signing.', 'Hold LP plus rewards for 3 weeks; claim only when expected proceeds exceed transaction costs.'],
    ['Review impermanent loss and net rewards weekly for 1 month; keep leverage at 1x and reduce emissions-dependent positions.', 'Rebalance LP exposure every 7 days for 1 month; use no borrowed capital and sell rewards only where liquidity is sufficient.'],
  ],
  'Leveraged Farming': [
    ['Choose a liquid LP farm over 3 days and model liquidation prices; begin unleveraged with at most 20% of capital.', 'Compare farm borrow APR against LP rewards for 2 days; start with a small unleveraged LP allocation.'],
    ['If net rewards justify borrowing, cap leverage at 1.2x for 1 week; retain a separate repayment reserve.', 'Use at most 1.2x farm leverage for 7 days only after a repayment test; abandon the loop if borrow APR rises.'],
    ['Monitor debt ratio and LP drawdown daily for 2 weeks; repay debt if liquidation headroom falls below 50%.', 'Review net rewards, borrowing costs and liquidation buffer every 2 days for 1 month; deleverage before chasing emissions.'],
  ],
  'Prediction Market': [
    ['Read settlement rules and trade a small position in two liquid markets over 1 week; cap each loss at 5% of capital.', 'Compare event resolution sources for 2 days; buy a small outcome position only after checking dispute conditions.'],
    ['If liquidity provision is supported, supply at most 15% to a two-sided market for 2 weeks; budget for adverse selection.', 'Place small limit orders on both sides for 7 days if supported; cap total inventory at 15% and avoid self-trades.'],
    ['Review probabilities and settlement dates every 3 days for 1 month; close before thin liquidity or disputed resolution.', 'Track realized P&L and open-event exposure weekly for 1 month; never recycle all proceeds into correlated outcomes.'],
  ],
  'Payments': [
    ['Create a verified payment account and send a small test to a wallet you control within 2 days; confirm receipt and fees.', 'Check supported assets and destinations over 1 day; make a small payment to a known counterparty and reconcile settlement.'],
    ['Make two legitimate payments over 2 weeks; cap each at 10% of capital and avoid circular volume generation.', 'Use the payment rail for one real recurring expense over 1 month; compare conversion rates with your usual route.'],
    ['Reconcile payment records weekly for 1 month; test off-ramping a small balance and check refund or dispute procedures.', 'Review settlement delays and conversion spreads every 7 days for 1 month; withdraw unused account balances.'],
  ],
  'Privacy': [
    ['Read supported jurisdictions and privacy guarantees for 3 days; fund a small test wallet and verify the application contract.', 'Review key recovery and supported lawful uses over 2 days; begin with a wallet holding no more than 10% of capital.'],
    ['If permitted, make a small shielded deposit and transfer over 1 week; keep your own transaction and recovery records.', 'Test the supported private-transfer flow over 7 days with a small amount; confirm fee estimates and recipient recovery.'],
    ['Test a partial unshielding withdrawal over 2 weeks; inspect relayer availability and avoid leaving idle funds in the system.', 'Check recovery and lawful exit routes every 7 days for 1 month; reduce exposure if relayer or liquidity access weakens.'],
  ],
  'Insurance': [
    ['Read cover exclusions and claim triggers over 3 days; compare two policies covering an exposure you actually hold.', 'Inspect claims history, exclusions and insurer reserves for 2 days before choosing a small policy.'],
    ['Buy a small cover position for 1 month only if it fits the insured exposure; obtain an exact premium quote first.', 'If eligible, buy 1 month of cover and save proof of the insured deposit; skip if the premium exceeds the fee budget.'],
    ['Review cover expiry and claim evidence weekly for 1 month; provide underwriting liquidity only if full-loss exposure is acceptable.', 'Set an expiry review after 3 weeks; compare renewal terms and avoid underwriting correlated risks beyond 10% of capital.'],
  ],
  'Options Vault': [
    ['Read strike-selection and settlement rules over 3 days; choose one vault whose maximum option loss you understand.', 'Compare option vault strikes, collateral and fees for 2 days; start only with an asset you are willing to lose or deliver.'],
    ['Deposit at most 15% for one 1-week option cycle; record strike, expiry, premium and maximum payout loss.', 'Commit a small allocation for a 1-week vault epoch; check whether sold calls or puts cap upside or create assignment risk.'],
    ['Reconcile premium against underlying P&L after 1 week; queue withdrawal before the next epoch if risk exceeds your limit.', 'Review strike and implied volatility every 7 days for 1 month; avoid rolling automatically without checking assignment risk.'],
  ],
  'CeDeFi': [
    ['Inspect custody, counterparty and redemption terms over 3 days; verify who controls assets before depositing.', 'Compare reserve evidence and manager access for 2 days; reject opaque custody or unexplained yield sources.'],
    ['Allocate at most 20% to a liquid strategy for 2 weeks; save deposit receipts and expected redemption dates.', 'Test the smallest supported deposit for 1 week; scale only after confirming fees and independent account records.'],
    ['Compare reported yield with actual distributions weekly for 1 month; reduce exposure if redemptions slow or disclosures stop.', 'Review counterparty concentration every 7 days for 1 month; keep 80% of capital outside the custody arrangement.'],
  ],
};
playbooks['Canonical Bridge'] = playbooks.Bridge;
playbooks['Cross Chain Bridge'] = playbooks.Bridge;
playbooks['Liquid Restaking'] = playbooks.Restaking;
playbooks['Restaked BTC'] = playbooks.Restaking;
playbooks['Staking Pool'] = playbooks['Liquid Staking'];
playbooks['Yield Aggregator'] = playbooks.Yield;
playbooks['Crypto Card Issuer'] = playbooks.Payments;
playbooks['CDP Manager'] = playbooks.CDP;
playbooks['Liquidity Manager'] = playbooks.Dexs;
playbooks['Anchor BTC'] = [
  ['Check BTC backing, custodian attestations and redemption access over 3 days; verify whether users can actually mint or only buy the wrapped asset.', 'Compare issuer reserve reports and supported BTC redemption routes over 2 days; confirm whether this is an existing wrapped product before positioning.'],
  ['If eligible, mint or buy a 10% test allocation over 1 week; reconcile the BTC backing ratio and record issuer and chain-specific fees.', 'Acquire a small backed-BTC position through a verified route over 7 days; retain the original asset and receipt records and avoid unknown wrappers.'],
  ['Hold a small balance for 2 weeks and compare redemption value to secondary-market quotes; skip integrations that add leverage or opaque custody.', 'Check reserve attestations and wrapped-BTC discounts weekly for 1 month; reduce the position if the peg weakens or redemption access changes.'],
];
playbooks['Decentralized BTC'] = playbooks['Anchor BTC'];
playbooks['Stablecoin Wrapper'] = [
  ['Inspect reserve composition and the underlying stablecoin over 3 days; compare direct redemption with DEX liquidity before wrapping.', 'Read wrapper permissions and underlying issuer redemption terms over 2 days; reject unsupported claims of independent backing.'],
  ['Wrap a 10% test allocation of the supported stablecoin over 1 week; reconcile receipt supply, exchange ratio and any wrapper fee.', 'Buy or mint a small wrapper position over 7 days only through a verified route; record the underlying token and redemption ratio.'],
  ['Compare the wrapper discount with underlying stablecoin liquidity weekly for 1 month; avoid borrowing against correlated receipts.', 'Hold the receipt for 2 weeks and monitor yield sources, peg and redemption queues; exit if reserves or contract permissions change unexpectedly.'],
];
playbooks['Uncollateralized Lending'] = [
  ['Read borrower underwriting and default recovery terms over 3 days; compare two pools and avoid assuming deposits are collateralized.', 'Inspect borrower concentration and repayment history for 2 days; reject pools without clear default procedures.'],
  ['Supply at most 10% to one eligible credit pool for 2 weeks; record lockup, maturity and who bears bad debt.', 'Allocate one small tranche for 1 month only if the credit maturity fits your horizon; keep 90% outside the pool.'],
  ['Review repayments and credit updates every 3 days for 1 month; request exit at the first eligible window if delinquencies rise.', 'Monitor borrower changes weekly for 1 month; do not borrow or loop credit receipts without explicitly supported collateral markets.'],
];

playbooks['Indexes'] = [
  ['Inspect basket constituents, weights and mint/redemption fees over 2 days; buy a 10% test allocation of the index basket through a verified route.'],
  ['Hold the index basket for 2 weeks; compare constituent weights weekly and rebalance only when drift exceeds 5% and the benefit covers fees.'],
  ['Track tracking error against the stated index every 7 days for 1 month; reconcile NAV, management fees and secondary-market discounts before adding capital.'],
];
playbooks['Interest Rate Derivatives'] = [
  ['Compare fixed-rate positions and maturity terms over 3 days; allocate at most 10% to a supported fixed-rate position after checking settlement and collateral.'],
  ['Inspect rate swaps over 1 week; test a small fixed-versus-floating rate swap only if supported, fully collateralized and within your loss limit.'],
  ['Build a small maturity ladder across two available expiries over 1 month; review rate exposure weekly and retain cash for settlement instead of automatically rolling.'],
];

const generic: Playbook = [
  ['Inspect the {category} product and permissions for 2 days; identify one supported deposit, purchase or service flow and verify its contract.', 'Compare two supported {category} routes over 3 days; read custody, lockup and redemption terms before choosing the smallest viable action.'],
  ['Test the verified {category} flow with at most 10% of capital over 1 week; keep the receipt and skip it if the minimum exceeds your budget.', 'Execute one small supported {category} action over 7 days; verify settlement and keep 90% of capital uncommitted.'],
  ['Review {category} fees and position accounting every 7 days for 1 month; repeat only useful activity with a clear exit path.', 'Monitor the {category} position weekly for 1 month; compare realized outcomes to costs and withdraw capital that has no useful role.'],
];
const hashSlug = (slug: string): number => {
  let hash = 2166136261;
  for (let i = 0; i < slug.length; i++) hash = Math.imul(hash ^ slug.charCodeAt(i), 16777619) >>> 0;
  return hash;
};

export function buildFarmPlan(p: Protocol) {
  const tier = p.tvl_usd >= 1e9 ? 2 : p.tvl_usd >= 1e8 ? 1 : 0;
  const capital = ['$100–$500', '$500–$2,000', '$1,000–$5,000'][tier];
  const fees = ['$2–$12', '$8–$30', '$15–$60'][tier];
  const test = ['$10–$25', '$25–$75', '$50–$150'][tier];
  const category = p.category ?? 'uncategorized';
  const chains = p.chains.slice(0, 2).join(' / ') || 'the verified supported network';
  const book = playbooks[category] ?? generic;
  const hash = hashSlug(p.slug);
  const choose = (options: string[], slot: number) => options[((hash >>> (slot * 4)) + slot) % options.length];
  const setup = choose([
    `Scope ${p.name} on ${chains} as a ${category} position over 2 days. Set starting capital at ${capital}; reserve a total ${fees} for fees across the next 4 weeks, not per step. Confirm official access and eligibility.`,
    `Prepare a ${category} allocation to ${p.name} on ${chains} over 3 days. Ring-fence ${capital} of capital and a separate ${fees} total fee budget for 1 month; verify official contracts and regional access.`,
    `Research ${p.name}'s ${category} workflow on ${chains} for 2 days. Start with ${capital}, keeping ${fees} in a separate 4-week fee envelope; confirm access, custody and supported products first.`,
  ], 0);
  const activities = book.map((variants, i) => `${p.name}: ${choose(variants, i + 1).replaceAll('{category}', category)} Use a portion of the ${capital} capital envelope; fees share the total ${fees} budget.`);
  const review = choose([
    `${p.name}: log transaction IDs, net yield and all costs weekly for 1 month on ${chains}. Stop new activity when the ${fees} total fee budget is spent. Check official launch announcements; this is positioning only if a token launches, with no promised allocation.`,
    `Review ${p.name} activity on ${chains} every 7 days for 1 month: record capital, receipts and fees against the ${fees} total cap. Verify any official eligibility terms if a token launches; activity guarantees neither a token nor an airdrop.`,
    `Reconcile ${p.name} receipts and realized costs on ${chains} weekly for 4 weeks. Keep total fees within ${fees}; discontinue uneconomic activity. Treat this as positioning if a token launches, never a promise of launch or rewards.`,
  ], 4);
  const risk = choose([
    `${p.name}: request a ${test} test withdrawal within 7 days, or at the first allowed exit window; confirm receipt before scaling. Size for tolerable total loss; review contract, custody and liquidity risk weekly for 1 month and retain exit gas.`,
    `Risk check for ${p.name}: over 3 days, initiate a ${test} withdrawal if unlocked, or schedule the earliest permitted exit. Wait for receipt before adding size; monitor contract and liquidity risk every 7 days for 1 month and cap exposure at a tolerable total loss.`,
    `Exit drill for ${p.name}: in the first 1 week, request a ${test} test withdrawal or record the first permitted window. Verify settlement before scaling; size for total loss and inspect contract and liquidity risk weekly for 1 month, stopping if the exit path fails.`,
  ], 5);
  return { capital, fees, steps: [setup, ...activities, review, risk] };
}
