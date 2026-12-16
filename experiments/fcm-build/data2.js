const sources = {
  notice: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.12',
  segregated: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.20',
  useRestriction: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.22',
  residual: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.23',
  records: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.31',
  dailySeg: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.32',
  risk: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.73',
  part17: 'https://www.ecfr.gov/current/title-17/chapter-I/part-17',
  dcm: 'https://www.ecfr.gov/current/title-17/chapter-I/part-38',
  dco: 'https://www.ecfr.gov/current/title-17/chapter-I/part-39',
  part22: 'https://www.ecfr.gov/current/title-17/chapter-I/part-22',
  foreignDefs: 'https://www.ecfr.gov/current/title-17/chapter-I/part-30/section-30.1',
  foreignFunds: 'https://www.ecfr.gov/current/title-17/chapter-I/part-30/section-30.7',
  nacha: 'https://www.nacha.org/rules/limitation-warranty-claims'
};

const clientCases = [
  {
    section: 'FUNDING & WITHDRAWALS',
    title: 'The deposit that wants to trade—and withdraw',
    lead: 'A client initiates a $5,000 ACH debit at 9:58 a.m. and wants to trade at 9:59—and withdraw any balance on request. Rail settlement, ledger credit, tradable buying power, and withdrawable cash are separate states.',
    body: `
      <p>Do not assign one fixed return window to every ACH entry. Settlement of an entry, a reason-specific return right, and a separate authorization-warranty claim are different events. Nacha's page describes different deadlines for certain unauthorized-debit returns and separate limits on warranty claims; neither is a single clock for every ACH return or dispute.</p>
      <p>For the unauthorized-debit examples on Nacha's page, a consumer return must be made available by the opening of business on the banking day after the 60th calendar day following settlement; a non-consumer return must be made available by the opening of business on the second banking day after settlement. The separate warranty-claim limits described there cover consumer entries settling within 95 calendar days after settlement of the first unauthorized entry and a two-year lookback for specific entries; non-consumer claims have a one-year limit from settlement. These are different clocks, and a timely warranty claim does not guarantee recovery. Check the actual entry, account type, return reason, and current rules. Settlement is not proof that all return or claim exposure has ended.</p>
      <p>Show four statuses explicitly: payment submitted or settled; credited to the customer ledger; tradable under a documented funding policy; and withdrawable after the firm's release checks. A tradable credit before the firm can safely recover a payment is a credit decision. Releasing a withdrawal is a separate funds-movement decision.</p>
      <p><strong>Client-facing withdrawal status example:</strong> “Your deposit is available for trading under our funding policy. Withdrawals are not yet cleared for release while we verify payment status and applicable return or claim exposure. We’ll update you by [time]. This status does not mean every ACH claim period has expired.”</p>
      <p><strong>Illustrative example — assumptions only; not a regulatory threshold:</strong> A $1,000 ACH debit has settled. An internal policy allows $600 to be tradable but $0 withdrawable until stated release checks pass. The $600 is a firm credit-policy assumption, not a Nacha limit; a later $50 gain does not by itself clear a withdrawal hold.</p>
    `,
    caption: 'RAIL SETTLEMENT ≠ TRADABLE BALANCE ≠ WITHDRAWABLE CASH.',
    comps: [
      'The entry settles, then an unauthorized-debit allegation arrives: settlement and a later warranty claim are separate questions.',
      'The client earns a gain and asks for it immediately; apply the written withdrawal-release rule rather than assuming the deposit is fully final.',
      'A return arrives after a withdrawal: determine customer recourse and loss treatment under the actual agreement and rules, not an improvised ledger reversal.',
      'A consumer and a business account do not share one warranty-claim period; identify the account and the specific entry.'
    ],
    follow: [
      'Which ledger state permits trading, and which separate evidence permits withdrawal?',
      'Who owns the risk limit and the rule for releasing a pending-payment hold?'
    ],
    model: {
      decision: 'Keep rail status, customer-ledger credit, tradable buying power, and withdrawable cash as separate states. Allow only the trading credit authorized by written policy; do not release a withdrawal merely because the customer can trade.',
      owner: 'Funding Risk lead, with Treasury confirming rail status and Compliance validating the rule map.',
      money: 'Keep the customer balance and any resulting positions in the correctly designated customer ledger and funds regime. A return or claim is handled under the customer agreement and applicable rules; do not use another customer’s funds to plug it.',
      clear: 'Use the bank or processor trace, posted-settlement status, return/claim indicators, verified account ownership, and the documented release criteria. A settlement message alone does not erase future claim exposure.',
      twist: 'What changes if an unauthorized-debit claim arrives after the customer has withdrawn the trading gain?'
    },
    sources: [
      ['Nacha, Limitation on Warranty Claims (return and warranty periods)', sources.nacha],
      ['17 CFR § 1.20, futures customer funds to be segregated', sources.segregated]
    ],
    stage: 'FUNDING STATUS'
  },
  {
    section: 'WEEKEND LIQUIDITY',
    title: 'The weekend balance check',
    lead: 'Resolution activity runs across a weekend while payment-rail availability varies. Losses have been funded—but rail liquidity, eligible customer property, and segregation headroom are three different tests.',
    body: `
      <p>A customer loss or debit balance does not automatically create an FCM segregation deficit. Recalculate customer obligations and qualifying property in the correct account regime; separately project the cash that can reach the clearing or settlement point by the actual cutoff. An asset may qualify for coverage but not be cash available on the needed rail, and a liquid balance does not count unless it is properly held and classified.</p>
      <p>For domestic futures, § 1.20 requires sufficient customer funds at all times. Section 1.32 requires a segregation computation as of each business-day close; § 1.32(c) expressly leaves the at-all-times § 1.20 requirement in force. Section 1.23 covers firm residual interest and a targeted amount intended to help maintain compliance at all times; even after the prior-day calculation, a firm withdrawal must reflect intervening market activity and other events. Section 1.22 restricts use of futures customer funds and includes residual-interest requirements tied to undermargined amounts. None of these turns a customer loss, by itself, into a finding of a deficit.</p>
      <p>Track separately: (1) rail liquidity available by the payment cutoff; (2) eligible property in the correct segregated or secured account; and (3) headroom over the applicable customer obligation and targeted residual interest. Weekend access depends on the specific rail, bank, custodian, limits, and operating arrangements.</p>
      <p><strong>Illustrative example — assumptions only; not a regulatory threshold:</strong> Assume projected domestic-futures obligations are $10.0 million and qualifying property already in the correct segregated accounts is $10.4 million, for $0.4 million of modeled coverage headroom. A $2.5 million clearing payment is due by a cutoff, but only $2.0 million is cash reachable on the available rail, creating a separate $0.5 million liquidity need despite positive modeled coverage headroom. A $0.3 million customer loss assumed already funded and reflected in both projections does not, by itself, prove a $0.3 million segregation deficit. These figures are scenario arithmetic, not regulatory minimums.</p>
    `,
    caption: '1.20 AT ALL TIMES · 1.32 BUSINESS-DAY CLOSE · 1.23 RESIDUAL INTEREST.',
    comps: [
      'A loss is already funded and correctly posted, but the current obligation/property calculation still needs to be rerun by regime.',
      'A security appears in the ledger but is not eligible, properly held, or available to meet the clearing payment cutoff.',
      'A customer withdrawal request and an FCM residual-interest withdrawal are different flows; do not treat either as automatic headroom.',
      'A weekend payment rail is unavailable at the required cutoff even though the coverage calculation is positive.'
    ],
    follow: [
      'What is the latest stress-tested weekend liquidity forecast, and who refreshes it when a rail or bank is unavailable?',
      'Which exact calculation and approvals must pass before any discretionary firm withdrawal?'
    ],
    model: {
      decision: 'Recalculate obligations, qualifying property, headroom, and payment-cutoff liquidity separately. Keep customer-fund coverage intact; restrict only a discretionary firm withdrawal that would breach policy or reduce required headroom, and use the approved liquidity plan if cash is needed.',
      owner: 'Treasury liquidity lead, with the Segregation Controller accountable for the coverage calculation.',
      money: 'Customer property stays in its correctly classified account. Use committed firm liquidity or eligible firm contributions when needed; do not move funds between customers or regulatory regimes.',
      clear: 'Reconcile current customer balances, depository statements, eligible-asset treatment, in-flight payments, clearing cutoffs, and the updated § 1.20/§ 1.32 calculation and residual-interest target.',
      twist: 'What if the market is covered by eligible securities, but the bank cutoff arrives before those securities can be converted or moved?'
    },
    sources: [
      ['17 CFR § 1.20, continuous futures-customer coverage', sources.segregated],
      ['17 CFR § 1.22, use restriction and undermargined amounts', sources.useRestriction],
      ['17 CFR § 1.23, residual interest and withdrawals', sources.residual],
      ['17 CFR § 1.32, business-day segregation computation', sources.dailySeg]
    ],
    stage: 'LIQUIDITY VS COVERAGE'
  },
  {
    section: 'SEGREGATION',
    title: 'The shortfall',
    lead: 'A domestic-futures segregation calculation appears $400,000 short. Treat the deficiency and the reconciliation break as parallel workstreams—not alternatives.',
    body: `
      <p>Under § 1.12(h), when an FCM knows or should know that the funds held in a covered segregated or secured-amount account are below the amount required, the deficiency must be reported immediately by notice to the Commission and the designated self-regulatory organization. For domestic futures, § 1.23(a)(2) separately requires the FCM, when it discovers insufficient segregated funds for its § 1.20 and § 1.22 obligations, to deposit sufficient funds immediately to restore compliance.</p>
      <p>Do both tracks at once: send the required notice and restore coverage; in parallel, test whether the break came from a wire in flight, stale depository balance, asset eligibility, account designation, customer-ledger posting, or a calculation error. A timing explanation is not permission to wait once the actual or constructive-knowledge test is met. Recheck the current calculation after funding posts.</p>
      <p>Do not net one customer-fund regime against another. Keep domestic futures (§§ 1.20, 1.22, and 1.23), cleared swaps (Part 22), and foreign futures/options secured amount (Part 30, including § 30.7) classified and tested separately. Section 1.22 restricts use of futures customer funds; foreign-futures account classification and secured amount are addressed under Part 30/§ 30.7, not § 1.22. A bookkeeping correction is not a substitute for the required notice or funding action.</p>
      <p><strong>Illustrative example — assumptions only; not a regulatory threshold:</strong> Assume a correctly classified domestic-futures calculation shows $1.20 million required and $1.15 million of eligible property properly held, leaving a $50,000 deficiency. If the FCM knows or should know of that deficiency, notice is immediate under § 1.12(h); once discovered, it must immediately deposit sufficient funds under § 1.23(a)(2) to restore compliance. The $50,000 is scenario arithmetic, not a threshold.</p>
    `,
    caption: 'NOTICE + RESTORE COVERAGE NOW; RECONCILE THE BREAK IN PARALLEL.',
    comps: [
      'A wire is confirmed as sent but not posted to the designated customer-funds account; do not count it until the applicable treatment supports it.',
      'The deficiency is in the foreign-futures secured-amount regime, not domestic futures: classify and test under Part 30/§ 30.7.',
      'A ledger correction changes the reported number but does not prove the underlying funds are present and eligible.',
      'Another customer-fund pool has surplus; it cannot be netted across regimes to erase this deficiency.'
    ],
    follow: [
      'Who owns the immediate notice and funding actions, and what evidence proves the amount is restored?',
      'What would make the same break a Part 22 or Part 30 issue instead of a domestic-futures issue?'
    ],
    model: {
      decision: 'Treat the domestic-futures deficiency as live. Make the immediate § 1.12(h) notice when the knowledge test is met and deposit enough under § 1.23(a)(2) as soon as discovered; investigate the timing or ledger break in parallel.',
      owner: 'Segregation Control Officer, with Treasury executing the deposit and Regulatory Reporting sending the notice.',
      money: 'Move sufficient firm funds into the correct domestic-futures segregated account to restore compliance. Do not borrow from another customer or net against Part 22 or Part 30/§ 30.7.',
      clear: 'Require posted bank/depository evidence in the right account, eligible-property support, a recalculated customer obligation and coverage amount, and confirmation that the notice was delivered to the Commission and designated SRO.',
      twist: 'What if reconciliation proves the apparent break belongs to a foreign-futures secured-amount account rather than domestic futures?'
    },
    sources: [
      ['17 CFR § 1.12(h), immediate deficiency notice', sources.notice],
      ['17 CFR § 1.20, futures customer funds', sources.segregated],
      ['17 CFR § 1.22, use restriction and undermargined amounts', sources.useRestriction],
      ['17 CFR § 1.23(a)(2), immediate deposit on discovery', sources.residual],
      ['17 CFR Part 22, cleared-swaps customer collateral', sources.part22],
      ['17 CFR Part 30 / § 30.7, foreign futures and options', sources.foreignFunds]
    ],
    stage: 'NOTICE · FUND · RECONCILE'
  },
  {
    section: 'ACCOUNT STRUCTURES',
    title: 'The omnibus account and the bunched order',
    lead: 'An intermediary asks to carry many customers through one omnibus account and also sends block orders for later allocation. Those are two different structures to diligence.',
    body: `
      <p>An omnibus account is an account structure: multiple customers’ transactions are combined and carried in the intermediary’s or originating FCM’s name, with underlying customer records maintained below it. A bunched order is an execution workflow: orders for multiple accounts are combined for execution and then allocated under applicable rules. They can coexist, but an omnibus account is not the same thing as a bunched order or post-trade allocation.</p>
      <p>Map the carrying account, each underlying customer record, order-level limits, allocation timing, and who can change an allocation. Section 1.73 has distinct risk-control requirements for omnibus customer accounts and for orders bunched by an account manager; identify which arrangement actually applies.</p>
      <p>For foreign futures or options, classify the product, board of trade, customer/account facts, and carrying arrangement under Part 30, including § 30.1 definitions and § 30.7 secured-amount treatment. Customer domicile alone does not determine the classification. Section 1.22 is a restriction on use of domestic futures customer funds; it is not the foreign-futures account-classification rule.</p>
    `,
    caption: 'OMNIBUS ACCOUNT STRUCTURE ≠ BUNCHED-ORDER ALLOCATION.',
    comps: [
      'A block order receives partial fills; preserve the fill sequence and allocation record rather than treating the block as one omnibus position.',
      'Allocations arrive late or change after prices move; compare timestamps, the allocation method, and the underlying customer books.',
      'A foreign-domiciled subaccount trades a contract on a U.S. DCM; domicile alone does not answer the Part 30 question.',
      'The intermediary’s daily customer ledger does not reconcile to the amount carried at the FCM.'
    ],
    follow: [
      'Which controls apply to the account structure, and which separately apply to the bunched order and allocation?',
      'What contract, venue, customer, and carrying facts are required before assigning a Part 30/30.7 classification?'
    ],
    model: {
      decision: 'Do not approve the account or block workflow as one undifferentiated “omnibus” process. Map account structure, order screening, allocations, and foreign-futures classification separately before accepting or clearing activity.',
      owner: 'Institutional Account Control lead, with the Clearing Risk owner approving the order/allocation controls.',
      money: 'Hold customer property in the correctly classified account. Book each executed fill to the verified account under the applicable allocation process; do not use one customer’s funds or position to cover another.',
      clear: 'Obtain the signed carrying/omnibus agreements, underlying customer ledger and reconciliations, product/venue and domicile facts, time-stamped fills and allocations, and evidence that the applicable § 1.73 screens ran.',
      twist: 'What changes when a foreign-domiciled customer in the omnibus book trades foreign futures rather than a U.S.-listed contract?'
    },
    sources: [
      ['17 CFR § 1.73, clearing FCM risk management and bunched orders', sources.risk],
      ['17 CFR § 1.31, books and records', sources.records],
      ['17 CFR § 30.1, foreign-futures and 30.7 customer definitions', sources.foreignDefs],
      ['17 CFR § 30.7, foreign-futures secured amount', sources.foreignFunds]
    ],
    stage: 'ACCOUNT VS ORDER FLOW'
  },
  {
    section: 'EXECUTION CHAINS',
    title: 'The give-up that gets rejected',
    lead: 'A broker executes a customer order for later give-up to a carrying FCM. The clearing FCM’s pre-trade risk controls and a later give-up claim or rejection are separate events.',
    body: `
      <p>Under § 1.73(a)(2)(iv), when one firm executes a customer order and gives it up to another for clearing, the clearing FCM sets risk-based limits and enters an advance agreement with the executing firm requiring it to screen orders against those limits, as applicable. The clearing FCM also maintains its own risk-management controls. Confirm the actual screening arrangement; do not assume a venue performs it for the FCM.</p>
      <p>A post-trade give-up claim, acceptance, or rejection is not the same as that pre-trade screen. Whether the trade is accepted, rejected, returned, or otherwise handled—and which firm carries the position and related exposure—depends on the give-up agreement, applicable venue/clearing rules, and the recorded claim/rejection status. Do not call every rejected give-up a “trade without a home.”</p>
    `,
    caption: 'PRE-TRADE LIMIT SCREENING ≠ POST-TRADE GIVE-UP CLAIM.',
    comps: [
      'The limit file at the executing firm is stale; compare the time-stamped version to the advance screening agreement.',
      'The order partially fills and only part of the give-up is accepted; track the exposure and disposition of each fill.',
      'The claim is rejected after the rulebook deadline; the agreement and clearing records determine the next step.',
      'The client routes through several executing firms; aggregate customer exposure still needs monitoring.'
    ],
    follow: [
      'Which firm screens the order under the advance agreement, and how is that control tested?',
      'What agreement and rulebook evidence identifies the position owner after a post-trade rejection?'
    ],
    model: {
      decision: 'Pause or limit new exposure on the affected route if the required pre-trade screen cannot be verified. For an already-executed trade, follow the documented claim/rejection process; do not treat a post-trade rejection as a pre-trade block.',
      owner: 'Clearing Risk control owner, with Give-Up Operations coordinating the executing firm and clearing venue.',
      money: 'Preserve and manage the executed position according to the agreement and rulebook while claim status is unresolved. Do not assume the carrying FCM owns it—or that the executing firm does—without the governing records.',
      clear: 'Match the time-stamped limits and screen logs to the advance agreement, then reconcile execution, give-up claim/acknowledgment/rejection messages, venue state, and clearing position records.',
      twist: 'What if one partial fill is accepted for clearing while the remaining fills are rejected?'
    },
    sources: [
      ['17 CFR § 1.73(a)(2)(iv), give-up risk limits and screening agreement', sources.risk],
      ['17 CFR Part 38, designated contract markets', sources.dcm],
      ['17 CFR Part 39, derivatives clearing organizations', sources.dco]
    ],
    stage: 'LIMIT SCREEN · CLAIM · POSITION'
  },
  {
    section: 'CONCENTRATION',
    title: 'The concentrated client',
    lead: 'One client dominates open interest in a thin market during its week of maximum attention. Treat the concentration as a stress signal, not a regulatory threshold by itself.',
    body: `
      <p>Aggregate the client’s exposure across accounts, related products, venues, and correlated outcomes. Then test the applicable position limits, accountability levels, large-trader reporting, DCM rules, and the FCM’s written risk limits; the share of open interest alone does not decide which rule applies.</p>
      <p>House add-ons, withdrawal controls, and staged de-risking must fit the account agreement and the FCM’s written policy. Full collateralization can reduce uncovered contractual exposure, but it does not eliminate default, market-liquidity, settlement-funding, valuation, or operational risk. A forced exit can also move a thin market, so plan the order and funding path before the stress event.</p>
    `,
    caption: 'AGGREGATE EXPOSURE · TEST APPLICABLE LIMITS · PLAN THE EXIT.',
    comps: [
      'The same economic event appears in several products; aggregate correlated exposure before measuring headroom.',
      'The client’s collateral is marked using stale or thin-market prices; test valuation and liquidation assumptions.',
      'The client is also a liquidity provider; a rapid reduction may worsen market depth and execution cost.',
      'A related account appears after the first review; re-run identity, guarantees, and aggregation under the applicable rules.'
    ],
    follow: [
      'Which limit is regulatory, which is contractual, and which is an internal risk appetite—and who approves exceptions?',
      'How would you stage de-risking if the collateral is eligible but the market cannot absorb the full position?'
    ],
    model: {
      decision: 'Aggregate related exposure, test the actual market rules and internal limit, and set a documented exposure cap or staged reduction under the agreement. Do not infer a violation from concentration alone or grant an undocumented exception.',
      owner: 'Concentration Risk lead, with Treasury confirming collateral liquidity and Market Risk approving any staged reduction.',
      money: 'Keep customer collateral in the correct account and apply any permitted add-on or withdrawal control under the agreement. Reduce positions only through authorized, documented orders; a fully collateralized position can still create liquidity and operational demands.',
      clear: 'Reconcile beneficial/account relationships, positions across products and venues, current collateral values, applicable DCM/Part 17 reporting status, stress results, and written approvals.',
      twist: 'What if the contracts look different but all resolve from the same underlying event and the market loses depth at once?'
    },
    sources: [
      ['17 CFR § 1.73, clearing FCM risk management', sources.risk],
      ['17 CFR Part 17, large-trader reporting', sources.part17],
      ['17 CFR Part 38, designated contract markets', sources.dcm],
      ['17 CFR § 1.20, futures customer funds', sources.segregated]
    ],
    stage: 'AGGREGATE · STRESS · DE-RISK'
  },
  {
    section: 'MARGIN',
    title: 'The call nobody answers',
    lead: 'A margined customer does not answer a call while the market moves. This drill assumes a margin product; there is no universal call, liquidation, or close-out script.',
    body: `
      <p>The customer agreement, applicable DCM/DCO rules, and FCM procedures determine call timing, required amount, notice method, collateral treatment, liquidation authority, and order of close-out. Confirm those terms before deciding whether to accept a partial payment, restrict new orders, or liquidate positions.</p>
      <p>The FCM must manage its own clearing obligations while it handles the customer account. If action is authorized, follow the documented risk process, preserve the valuation and notice record, and track any remaining customer debit as a contractual exposure; do not promise recovery or assume a call alone changes ownership.</p>
    `,
    caption: 'CALL AND LIQUIDATION DETAILS COME FROM THE ACCOUNT TERMS AND RULES.',
    comps: [
      'The customer wires partial funds but the bank has not posted them; determine whether the agreement treats the wire as received collateral.',
      'The market gaps while the desk is waiting for a call response; use the documented escalation and any authorized risk-reducing action.',
      'A customer disputes the valuation or call amount; preserve the inputs and continue to protect clearing obligations under the rules.',
      'The position is large enough that liquidation itself could worsen price and funding risk.'
    ],
    follow: [
      'Which agreement and rule provisions authorize the call, restrictions, and any liquidation sequence?',
      'What evidence distinguishes a payment initiated by the customer from eligible collateral actually received?'
    ],
    model: {
      decision: 'Verify the call against the account terms and current clearing requirements. Restrict new risk and liquidate only as authorized; if the response deadline or risk condition is met, follow the documented escalation without inventing a universal grace period.',
      owner: 'Customer Credit/Risk lead, with Clearing Operations tracking the FCM’s own DCO funding deadline.',
      money: 'Credit only collateral actually received and eligible under the agreement. Manage or close the customer’s positions only under the applicable authority; meet the FCM’s own clearing obligations and record any remaining customer debit separately.',
      clear: 'Reconcile the call calculation, agreement and applicable rules, delivery/receipt and eligibility of collateral, customer notice, execution records, and current account equity and positions.',
      twist: 'What if the customer shows a wire confirmation, but the receiving bank has not posted the funds before the clearing deadline?'
    },
    sources: [
      ['17 CFR § 1.22, futures customer funds and undermargined amounts', sources.useRestriction],
      ['17 CFR § 1.73, clearing FCM risk management', sources.risk],
      ['17 CFR Part 39, derivatives clearing organizations', sources.dco]
    ],
    stage: 'TERMS-BASED MARGIN ACTION'
  },
  {
    section: 'MARKET INTEGRITY',
    title: 'The fat finger and the thin book',
    lead: 'A client enters a buy limit at 97¢ instead of 7¢. The limit is a maximum price—not a promise that every fill will be at 97¢.',
    body: `
      <p>A buy limit at 97¢ can execute against available offers at or below that limit, may receive partial fills, or may not fill. It does not necessarily execute at 97¢. Thin displayed depth, a stale reference price, or a changed book can still produce surprising executions when the price cap is wide.</p>
      <p>Error-trade review depends on the actual venue’s rulebook, the order and execution timestamps, market/reference data, and the venue’s review process. Do not invent a universal no-bust band or promise that a collar would have stopped the trade. Preserve the order, book-depth and reference snapshots, then request review within the applicable venue process; do not privately unwind a cleared trade.</p>
    `,
    caption: 'A PRICE CAP IS NOT A FILL PRICE; REVIEW THE ACTUAL VENUE RULES.',
    comps: [
      'A small offer is resting near the client’s limit while the displayed reference is stale; reconstruct available depth at the execution time.',
      'The order partially fills at several prices; the client’s limit alone does not identify the fill prices.',
      'A pre-trade collar uses an outdated reference; compare the control inputs to the venue’s actual settings and timestamps.',
      'The client’s API duplicated the order; separate each order ID and execution before requesting venue review.'
    ],
    follow: [
      'Which venue rulebook and submission window apply, and what exact records support the request?',
      'What would the limit have done if the book had been deep, thin, or based on a stale reference?'
    ],
    model: {
      decision: 'Stop any duplicate or still-live erroneous order, preserve the exposure, and submit a review through the actual venue’s process within its applicable window. Do not assume the 97¢ limit was the execution price or privately bust the trade.',
      owner: 'Trading Controls lead, with the venue liaison submitting the review and Clearing Operations reconciling the result.',
      money: 'Treat executions as standing unless and until the venue/clearing process changes them. Post any bust or adjustment only from the official venue/clearing outcome; manage the resulting position under the account terms.',
      clear: 'Collect native order and execution IDs, order timestamps, book depth, reference-price snapshots, control logs, venue communications, and the applicable rulebook decision; reconcile the final clearing record.',
      twist: 'What if the only offer near 97¢ was small and the 7¢ reference was stale when the order arrived?'
    },
    sources: [
      ['17 CFR Part 38, designated contract markets (venue rules remain specific)', sources.dcm],
      ['17 CFR § 1.73, clearing FCM risk management', sources.risk],
      ['17 CFR § 1.31, records', sources.records]
    ],
    stage: 'ORDER CAP · BOOK DEPTH · VENUE REVIEW'
  },
  {
    section: 'OPERATIONS',
    title: 'The outage and the unknown order state',
    lead: 'A venue gateway stops acknowledging orders. The client interface says “pending,” but a missing acknowledgement or drop-copy does not prove non-execution.',
    body: `
      <p>Gate new orders on the affected route and preserve the incident state. A missing acknowledgement, cancel acknowledgement, or drop-copy can mean delayed or missing data; none proves that an order was not executed. Validate the venue’s order state, replayed executions, available drop-copy, and clearing records, then reconcile every order and fill before reopening. Do not resubmit a possibly live order just because the screen is silent.</p>
      <p>Use a named incident owner, time-stamped client updates, and the actual route’s cancel-on-disconnect behavior. Keep the restriction in place until the reconciliation is complete and the reopening criteria in the runbook pass. Record what is known, what remains uncertain, and the next update time.</p>
      <p><strong>Client-facing status example:</strong> “We paused new orders on the affected route while we reconcile order state. A missing acknowledgement or drop-copy does not confirm cancellation or non-execution. Please do not resubmit the order. We’ll update you by [time] after venue and clearing records are reconciled.”</p>
    `,
    caption: 'MISSING ACK / DROP-COPY ≠ NON-EXECUTION. RECONCILE BEFORE REOPEN.',
    comps: [
      'Replayed executions arrive late or out of order; deduplicate by venue execution identifiers, not arrival time alone.',
      'The venue order state and local order state disagree; keep the route restricted until the difference is explained.',
      'Clearing records show a position that the client never saw in the UI; communicate the confirmed position and investigate the data gap.',
      'The same failure recurs after a route reset; reopening requires the runbook’s evidence, not a successful health-check alone.'
    ],
    follow: [
      'Which systems of record must agree before reopening, and who signs that reconciliation?',
      'What client message can you send without claiming an order was canceled or filled before the evidence supports it?'
    ],
    model: {
      decision: 'Keep the affected route gated, treat uncertain orders as potentially live, and do not infer execution or cancellation from a missing message. Reopen only after venue state, replayed executions, and clearing records reconcile under the runbook.',
      owner: 'Incident Commander for the event, with Market Operations owning order reconciliation and the client update.',
      money: 'Reserve for possible fills and manage any confirmed positions; do not cancel, resubmit, or release funds based only on the UI. Clearing obligations follow confirmed executions and applicable clearing records.',
      clear: 'Require venue order-state snapshots, replayed execution IDs, drop-copy where available, clearing position/settlement records, a reconciled order ledger, and an explicit runbook sign-off.',
      twist: 'What if a delayed drop-copy contains duplicate-looking executions after the route has been restored?'
    },
    sources: [
      ['17 CFR § 1.31, books and records', sources.records],
      ['17 CFR Part 38, DCM systems safeguards', sources.dcm],
      ['17 CFR Part 39, DCO rules and risk management', sources.dco]
    ],
    stage: 'VENUE STATE · REPLAY · CLEARING'
  }
];

const answerFramework = {
  section: 'FINAL ANSWER FRAMEWORK',
  title: 'The five-part answer',
  lead: 'This is the close-out framework—not a tenth client case. Use it to make each of the nine case answers concrete and testable.',
  body: `
    <p><strong>1. Decide now.</strong> State the immediate gate, limit, notice, funding move, or review. <strong>2. Name one accountable owner.</strong> Use the actual control role, not “the team.” <strong>3. Trace money and positions.</strong> Say what stays put, what moves, what may be restricted, and who bears an exposure.</p>
    <p><strong>4. Name the evidence that clears the restriction.</strong> Prefer posted balances, venue/clearing records, signed agreements, or a reconciled calculation over a screenshot or promise. <strong>5. Give one twist.</strong> Ask what changes if the payment is returned, the position is foreign futures, the order partially fills, or the evidence is late.</p>
    <p>Keep the five parts separate. A daily close calculation does not answer a continuous-coverage question; a trade limit does not determine post-trade ownership; and an order-status message does not prove execution state.</p>
  `,
  caption: 'DECISION → OWNER → MONEY / POSITIONS → CLEARING EVIDENCE → TWIST.',
  comps: [
    'Common miss: state a control but never say what happens to the customer’s money or position.',
    'Common miss: name a policy without naming the accountable owner or the evidence that releases the hold.',
    'Common miss: treat a timing message, ledger edit, or missing acknowledgement as proof.'
  ],
  follow: [
    'Practice the five parts aloud for each of the nine cases; keep the first pass under one minute.',
    'Then answer the twist in one sentence: what new fact changes the classification, owner, money movement, or evidence?'
  ],
  sources: [
    ['17 CFR § 1.20, futures customer coverage', sources.segregated],
    ['17 CFR § 1.23, residual interest and withdrawals', sources.residual],
    ['17 CFR § 1.32, daily segregation computation', sources.dailySeg]
  ],
  stage: 'DECISION → OWNER → MONEY → EVIDENCE → TWIST'
};

const lessons = [...clientCases, answerFramework];
const caseCount = clientCases.length;
