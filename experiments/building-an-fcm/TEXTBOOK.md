# Building an FCM — From Registration to Margin

Printable full-text edition of the HTML textbook (figures: see index.html). Evidence labels: PUBLIC-VERIFIED / GENERAL / INFERRED / UNVERIFIED.


[Figure — see HTML edition]

How to read it. Money flows down into segregation; orders flow right to the exchange; obligations flow to the clearinghouse, which replaces both counterparties. This is a simplified aggregate teaching map: a real FCM also touches banks, ISVs, give-up brokers and regulators on every arrow.

START HERE · READ THE ARROWS FIRST

# Building an FCM — from registration to margin.
You are an engineering and product leader with a payments background and zero FCM background. This book builds the firm that legally holds other people's money — and proves, every single day, that it is all there.

AN INTERVIEW FIELD GUIDE

## Registration → segregation → capital → ledger → clearing → margin
An FCM is not a broker UI. It is a regulated promise: customer money is segregated, capital is real, the ledger ties to the bank and the clearinghouse nightly, and the winner always gets paid.

Start Chapter 0 ↓

THREE READING ROUTES

## Pick your route. Every route ends interview-ready.

- 0Zero-background (45 min)Chapters 0–2: the stack, the registration trigger, segregation.

- 7Systems engineer (half day)Chapters 4–9: onboarding, money, ledger, clearing, risk.

- 11Interview eve (90 min)Chapters 11–12: leaders, autopsies, roadmap, drills.

Evidence labels throughout: PUBLIC-VERIFIED (primary source read), GENERAL (established practice), INFERRED (design recommendation for a fully-collateralized venue), UNVERIFIED (do not quote as fact). Examples labeled illustrative use invented assumptions and are not live prices.

## Contents
Search chapters

- Glossary
- Sources

Jump to glossary →

CHAPTER 00 · THE MAP

## The map: DCM, DCO, FCM, IB, ISV — and one trade's whole life
Five roles, four kinds of money flow, one promise. If you can draw this chapter from memory on a whiteboard, the rest of the interview is just zooming in.

[Figure — see HTML edition]
Life of one trade, nine steps. Steps 1–3 and 9 are FCM problems (identity, money, risk); steps 4–5 are venue problems; steps 6–8 are where FCMs die.

### The five roles

- DCM (designated contract market): the exchange. Lists contracts, matches orders, surveils the market. It never touches retail money. [PUBLIC-VERIFIED]

- DCO (derivatives clearing organization): the clearinghouse. Through novation it becomes counterparty to every cleared trade, collects margin, runs the default waterfall. KalshiEX clears through its own DCO (Kalshi Klear); CME markets clear at CME.

- FCM (futures commission merchant): you. Solicits/accepts orders and accepts customer money to margin/guarantee trades. That second clause is the whole business — and the whole regulatory burden. CEA §4d. [PUBLIC-VERIFIED]

- IB (introducing broker): solicits orders but never touches money; a carrying FCM holds funds. Exempt IBs exist; a non-exempt IB is NFA-registered. The IB/FCM line is drawn by custody of funds, not by branding.

- ISV (independent software vendor): the trading front-end / order-routing platform. ISVs move messages, not money. Your UI vendor, FIX gateway and drop-copy feeds live here.

### Life of one trade (the nine steps, with owners)

- Deposit. Customer funds an account (Chapter 5). Money lands in the segregated silo, not operations.

- Verify. CIP/CDD/OFAC checks complete; account state machine moves restricted → active (Chapter 4).

- Order + pre-trade risk. FCM checks available balance/collateral before sending anything (Reg 1.73, Chapter 8).

- Match on the DCM. The exchange matches buyer and seller; the FCM learns of the fill by drop-copy.

- Novation at the DCO. The original pair is replaced by two contracts vs the clearinghouse. Counterparty risk now sits with the DCO and its members.

- Segregate / reserve. The FCM holds the collateral that guarantees the customer's side (Chapter 2).

- Mark + prove. Nightly: ledger ↔ bank ↔ DCO tie-out; segregation computed and filed by noon next business day (Reg 1.32).

- Settle. Binary contract pays $1 or $0. Fully-collateralized venues hold the winner's money from the start — settlement is an accounting event, not a credit event.

- Withdraw. Return to source, after collectability and review clocks clear (Chapter 6).

Interview line“The DCM matches, the DCO guarantees, and the FCM is accountable for the customer's money and orders end-to-end. If any arrow in the diagram fails, the customer still calls us — so we build controls on every arrow we own and reconcile the ones we don't.”

CHAPTER 01 · REGISTRATION

## Become an FCM: the trigger, the forms, the people, the honest timeline
Registration is not a permit you buy. It is a supervised status NFA grants after it has seen your money, your principals, and your first financial report — before you touch a customer's dollar.

[Figure — see HTML edition]
The registration path. Note the order: capital is proved (1-FR) at application, before approval — NFA never grants the status on a business plan alone.

### The trigger (CEA §4d)

You are an FCM when you solicit or accept orders for futures/options/swaps and accept money or other assets from customers to margin, guarantee, or secure those trades. [PUBLIC-VERIFIED: CEA §4d, 7 U.S.C. §6d; CFTC FCM overview] Hold customer funds for trading and you are in this chapter, whatever your marketing calls you. Route orders to someone else's FCM and never touch money, and you are an IB instead (Chapter 11's build-vs-buy matrix turns on exactly this line).

### How registration works

- CFTC + NFA dual track: FCMs register with the CFTC; NFA (the futures industry SRO) processes applications through its Online Registration System (ORS) and is the front-line supervisor/examiner. [PUBLIC-VERIFIED]

- Form 7-R (firm) and Form 8-R (each principal/associated person), filed electronically in ORS, with fingerprints and background checks. [PUBLIC-VERIFIED]

- Principals: every person owning ≥10% and each control person the firm designates; the CCO must be a principal. Principals are individually vetted for fitness. [PUBLIC-VERIFIED]

- Associated Persons (APs): individuals soliciting orders or supervising them must register and pass Series 3 (futures law/solicitation exam). [PUBLIC-VERIFIED]

- 1-FR at application: the firm files its adjusted-net-capital financial report as part of getting registered — real, liquid capital on day one (Chapter 3). [PUBLIC-VERIFIED]

- Source of assets: NFA scrutinizes where the money proving capital came from; borrowed or encumbered capital fails. [GENERAL]

- Fees/dues (check current NFA schedule before quoting to an interviewer; figures in research notes): application/registration on the order of $500 firm and $85 per person, annual dues around $5,625 firm-level — treat exacts as UNVERIFIED until checked against NFA's current fee page. [UNVERIFIED-exacts]

### Timeline honesty

CFTC/NFA publish no application SLA. [PUBLIC-VERIFIED: absence] Plan on quarters, not weeks: entity setup, CCO hire, ORS drafting, deficiency responses, fingerprinting, capital seasoning, then — only after approval — depository acknowledgment letters and DCO clearing membership can be completed. The one public precedent in our research, PM Derivatives' NFA approval, took roughly four months [reported]. Saying “no published SLA; precedent is ~4 months; we staff for two quarters of deficiency cycles” is the interview-grade answer.

Interview line“Registration is gated by proved capital and vetted principals, not paperwork: 1-FR at application, CCO-as-principal, Series 3 APs. Our critical path is people and capital seasoning, so hiring the CCO and CFO precedes the product roadmap.”

CHAPTER 02 · SEGREGATION

## Segregation: customer money is not your money, provably, every day
Segregation is the FCM's defining duty and its fastest way to prison. Everything else in this book exists to make one sentence true daily: required segregated funds are held, titled, and acknowledged — with firm money covering any gap before customers can feel it.

[Figure — see HTML edition]
The three silos of §1.20. Omnibus (pooled customers) is fine inside a silo; commingling across silos or with firm money is the violation.

### Three silos, one rule (Reg 1.20)

All customer money and property must be segregated from firm property and held in accounts titled to identify it as customer segregated funds. [PUBLIC-VERIFIED: 17 CFR §1.20] Three pools must never mix: (1) futures/options (§1.20) customer funds, (2) cleared-swaps customer funds (§1.20 as extended to swaps), and (3) secured-amount funds for foreign futures (§30.7). Within a pool you may run one omnibus account for all customers — the ledger, not the bank account, allocates pennies to people — but a dollar in Silo 1 cannot cover a Silo 2 shortfall, ever.

### Titling and acknowledgment letters

- Titling: every depository/custody account is titled so its segregated character is unmistakable (the classic form: “Segregated Customer Futures Account”). Mis-titled accounts are an exam finding waiting to happen. [PUBLIC-VERIFIED: §1.20(b)]

- Acknowledgment letters: each depository signs a §1.20(d) letter (futures/swaps) or §30.7/§1.26 letter agreeing the funds are customer segregated property, will be held as the FCM directs for customers, and — critically — acknowledging the bank's waiver of setoff against firm debts. For swaps, Reg 1.26 requires execution within 3 business days of account opening and retention for required periods (research notes: 3 bd + 120-day retention tail — verify current text in eCFR before quoting days to a regulator). [PUBLIC-VERIFIED-structure; UNVERIFIED-exact-retention]

- Why engineers care: the ack letter is a runtime contract with the bank system. Your treasury runbook must refuse to fund an account whose letter is unsigned, expired, or held at a branch that hasn't acknowledged. Peregrine/MF Global both teach: title on paper, control in systems.

### The daily formula (§1.20(i)) and the debit add-back

Each day you compute the segregation requirement: the sum of every customer's net equity (credits − debits), floored account-by-account at zero, plus the undermargined add-on — the debits of undermargined accounts are added back so a losing customer can never shrink the pool owed to everyone else. [PUBLIC-VERIFIED: §1.20(i)] Then compare to what you actually hold in the silo. Any shortfall must be covered immediately by residual interest: firm money the FCM keeps permanently in the segregated account (§§1.22–1.23 family of rules; residual-interest and “cover by 6 p.m.” mechanics in research notes — verify pin cites with counsel). The deadline discipline: today's computation must be covered before the next business day's trading, and filed by noon next business day under §1.32 (see below).

### Worked segregation statement (illustrative)

Illustrative numbers — invented for teaching. Aggregate customer credits $10,000,000; aggregate debits $9,200,000; net equity summed per-account (losers floored at 0) $850,000; undermargined debit add-back $50,000; required = $900,000. Held in silo: $880,000. Shortfall $20,000 → residual interest transfer of $20,000 from the firm account before 6 p.m. That transfer is a journal (Chapter 7), a bank movement, and a line on the §1.32 filing — three systems, one fact.

### Daily computation and filing (Reg 1.32)

§1.32 requires the segregation computation daily, filed with the CFTC/regulator by noon of the next business day (electronic filing via NFA/CFTC systems; the 1-FR/seg schedules). [PUBLIC-VERIFIED] Treat noon as a hard SLO with paging, not a back-office batch: if the compute job or the bank feed is down at 11 a.m., that is an incident (Chapter 10), because a late or wrong filing is itself a regulatory event.

### Where segregated money may sit (Reg 1.25)

Segregated funds may only be invested in permitted investments under §1.25 — historically U.S. government obligations, government money-market funds, and similar high-quality liquid instruments (with maturity/quality limits). Research notes flag 2025 amendments removing certain categories — check the current §1.25 list in eCFR before designing a treasury portfolio; do not build on a remembered list. [PUBLIC-VERIFIED-structure; verify current list] The engineering translation: an allowlist in the treasury system, enforced in code, versioned against the rule.

The FDIC pass-through trap. $250k FDIC insurance is per depositor per bank — and omnibus segregated accounts raise pass-through/records questions: without meticulous records identifying each customer's interest, a bank failure can leave customers sharing a single $250k. Segregation protects you from yourself; bank concentration and record quality determine protection from your bank (SVB, Chapter 10). [GENERAL]

### Lab · Segregation proof calculator
Teaching math from logic.mjs — not filing software. Required = max(0, credits − debits) + undermargined add-back.

Customer credits ($) 
Customer debits ($) 
Undermargined add-back ($) 
Actually held in silo ($) 

Interview line“Segregation is a daily proof, not an account label: per-account net equity floored at zero, losing debits added back, firm residual interest covering any gap the same day, filed by noon. I would staff it like a payments SLO — paging at 11 a.m., not discovering at the exam.”

CHAPTER 03 · CAPITAL

## Capital and reporting: the greatest-of test that sizes your firm
Segregation protects customers from the firm. Capital protects customers (and the clearinghouse) when the firm's own bets and mistakes come due. Reg 1.17 is three calculations wearing one trench coat.

[Figure — see HTML edition]
Reg 1.17's greatest-of structure. The binding prong changes as you grow — the lab below makes you feel the crossover.

### The greatest-of test (Reg 1.17)

An FCM must maintain adjusted net capital (ANC) — net capital after prescribed haircuts on assets — at least equal to the greatest of: (a) $1,000,000 dollar floor for a typical (non-swap-dealer) FCM, (b) 8% of its risk margin requirement (the margin it must carry for customer positions), and (c) NFA-prescribed additional amounts. Swap dealers face a $20M floor. [PUBLIC-VERIFIED: §1.17(a)] Our lab implements exactly this greatest-of; the ANC haircut percentage table is UNVERIFIED in the research notes — haircuts enter the lab as an explicit input, never a hardcoded constant. Never invent a haircut % in an interview; say “haircuts per §1.17(c)/NFA schedules, which counsel confirms against the current table.”

### Lines engineers trip over

- §1.17(a)(4) wind-down clause: capital must also cover an orderly wind-down/self-liquidation of the firm — the rule bakes in “you could close without harming customers.” Design your runbook (and your data exports) as if liquidation is a normal mode. [PUBLIC-VERIFIED]

- Monthly 1-FR: file within 17 business days after month-end (unaudited FOCUS-style report: ANC computation, segregation schedules). [PUBLIC-VERIFIED]

- Annual audit: audited financials within 60 days of fiscal year-end (Reg 1.16). Between monthly reports, early-warning triggers (§1.12-type notification: capital below thresholds, segregation shortfalls) require same-day notice — Chapter 10's incident table. [PUBLIC-VERIFIED-structure]

- Records (Reg 1.31): books and records kept 5 years, in form permitting prompt electronic access for the entire retention period — “electronic-accessible-whole-period” means a cold backup nobody can query is a violation, not an archive. [PUBLIC-VERIFIED: §1.31]

### Lab · ANC requirement calculator
Greatest-of math only. Haircut/add-on dollars are your input — the % table is not hardcoded (UNVERIFIED in research).

Risk margin requirement ($) 
NFA add-ons + haircuts ($) 
 Swap dealer ($20M floor)

Interview line“Capital is a greatest-of, so growth changes which prong binds: floor first, then 8% of risk margin. I forecast all three prongs monthly against the 1-FR calendar, because an early-warning notice is a same-day phone call, not a month-end surprise.”

CHAPTER 04 · ONBOARDING + AML

## Onboarding and AML: identity is a state machine, not a form
Payments taught you KYC as vendor risk. At an FCM, customer identification, beneficial ownership, sanctions, supervision and disclosure are codified duties with clocks — and the account's state machine is where product, compliance and engineering collide.

[Figure — see HTML edition]
Account state machine. Every transition is logged, timestamped and reversible only by a named control — “active” is earned, and “restricted” is a first-class state, not an error.

### The legal stack

- CIP — 31 CFR 1026.220: Customer Identification Program. Verify four identifiers (name, date of birth/address, account number, government ID number for individuals) via documentary (inspect ID) or non-documentary (databases/KBA-style checks) methods, against risk-based procedures; retain records 5 years. [PUBLIC-VERIFIED]

- CDD / Beneficial Ownership — 31 CFR 1010.230: for legal-entity customers, identify every person owning ≥25% and one person with significant control; verify their identity. [PUBLIC-VERIFIED]

- BSA program — 31 CFR 1026.210: the “five pillars” — written policies, a designated compliance officer, training, independent testing, and CIP. Senior-management approved. [PUBLIC-VERIFIED]

- SAR — 31 CFR 1026.320: Suspicious Activity Reports for transactions ≥$5,000 with knowledge/suspicion of illicit funds, evasion, or no lawful purpose; file within 30 days (60 max if no subject identified). Never tip off the subject. [PUBLIC-VERIFIED]

- OFAC is separate: sanctions screening (SDN/consolidated lists) is not BSA and is not satisfied by CIP. Screen at onboarding and continuously; hits = block/reject duties. [PUBLIC-VERIFIED]

- NFA supervision (Rule 2-9): diligent supervision of employees/APs — training, surveillance, branch oversight. Your internal controls narrative for the exam lives here. [PUBLIC-VERIFIED]

- Disclosure (Reg 1.55(k)): required customer disclosures (including financial/marketing and risk statements) delivered pre-trade; marketing must be fair and balanced. Product copy is a compliance artifact. [PUBLIC-VERIFIED]

### Funnel vs compliance: design the trade-off explicitly

A payments funnel optimizes drop-off; an FCM funnel optimizes defensible activation. Non-documentary verification first (fast path for the majority), documentary/step-up on failure or high risk, manual review queue with SLAs, and a hard rule: no trading state without CIP + OFAC clear; no funding-withdrawal privileges without CDD where applicable. Measure both sides — pass rate, false-reject rate, review-queue age — because an examiner will ask for the second set and a growth PM will ask for the first. [INFERRED design]

Interview line“Identity is a state machine with regulators as stakeholders: CIP's four identifiers, BO at 25%-plus-control, OFAC always separate, SARs in 30 days on $5k suspicion. Product gets a fast non-documentary path; compliance gets hard state gates no growth experiment can bypass.”

CHAPTER 05 · MONEY IN

## Money in: every rail is a different credit decision
“Deposited” and “available to trade” are different sentences. A rail's speed, finality and return window decide how much provisional credit you dare extend — and who eats the loss when the money comes back.

[Figure — see HTML edition]
The rails ordered by finality. Your availability policy is this picture, priced.

### Rail table (verify caps/fees with your bank + Nacha rules before launch)

Rail | Speed | Finality | Return / reversal window | Who eats a return? | 

ACH debit pull (FCM-initiated) | 1–3 business days | Provisional until settlement | Days (unauthorized up to 60 days under Nacha rules) | FCM, unless customer account still funded | 

ACH push (customer sends) | 1–3 bd; Same-Day ACH same-day, $1M cap | Provisional | Return window still applies | Receiving FCM until final | 

Wire (Fedwire/CHIPS) | Same day | Final on acceptance | Generally irrevocable | Sender's fraud problem, not a return | 

RTP / FedNow | Seconds, 24×7 | Final, irrevocable | No return rail; recall is courtesy | Whoever was tricked — fraud controls are pre-send | 

Debit card | Instant-ish | Network authorization | Chargeback window (weeks) | Merchant/FCM per network rules | 

[GENERAL practice; caps $1M Same-Day ACH and $10M RTP/FedNow per current network limits in research notes — confirm at contracting.]

### Provisional credit is a credit decision

Showing a customer a spendable/tradable balance before funds are final is unsecured lending to that customer, collateralized by hope and a return window. Size it like credit: per-customer provisional limits by rail and tenure, haircuts for new accounts, and automatic clawback of trading privileges on return. Two balances, always distinct in data and UI: pending (initiated, not final) vs available (final/collectable). Conflating them in one balance column is the bug every fraudster monetizes (Chapter 6). [INFERRED design; GENERAL practice]

Interview line“I separate pending from available at the schema level, and provisional credit is a sized credit limit by rail: generous on wires and RTP, tight and decaying on ACH pull. Speed is a product feature; finality is a risk budget.”

CHAPTER 06 · MONEY OUT + FRAUD

## Money out: instant withdrawals are a fraud product with a marketing budget
Deposits are hopeful; withdrawals are where provisional credit, stolen accounts and mules get paid. The controls are boring — return-to-source, lot accounting, three clocks — and they are the entire game.

[Figure — see HTML edition]
Three clocks gate every withdrawal. Instant withdrawal is only honest when the money being withdrawn is already final.

### The boring controls that work

- First-party / return-to-source: withdrawals go back to the originating instrument/account (same bank account, same card) — never to a fresh destination chosen at withdrawal time. Destination changes require re-verification and cooling-off. [GENERAL anti-fraud practice, expected by examiners]

- FIFO lot ledger: deposits are lots with rail, finality time and holds; withdrawals consume oldest lots first, so “withdraw the money I just deposited provisionally” is structurally impossible.

- Three clocks: (1) collectability — has the rail actually settled/final? (2) availability — has the policy hold expired? (3) review — has the fraud/AML review window cleared for this customer/amount/velocity? All three, per lot, in code.

- Instant-withdrawal trade-off: instant out on provisional in = you are underwriting the deposit. Price it (limits, tenured customers, wire-funded balances only) or don't offer it. There is no third option.

### Threats, named plainly

- ATO (account takeover): stolen session → new destination → drain. Defenses: phishing-resistant auth for money movement, destination-change cooling-off, withdrawal holds on new devices/payees.

- Mules: real accounts, real KYC, funded by fraud and drained fast. Defenses: velocity/lot-age rules, first-withdrawal friction, network signals.

- Synthetic identity: fabricated identity aging until credit/trading limits are worthwhile. Defenses: bureau depth signals, slow limit ramps.

- Public examples (labeled, general): prediction/retail venues have publicly tightened first-withdrawal and instant-cash rules after fraud waves (Polymarket and Kalshi via their published terms/support docs, Robinhood via cash-account settlement messaging) — cite the venue's current docs in an interview, not memory. [GENERAL/UNVERIFIED-exacts]

### Dormant money and escheatment

Inactive accounts eventually trigger escheatment to the state of residence under unclaimed-property law (timelines vary by state; typically years of inactivity plus due-diligence mailings). Engineering duty: dormant-balance reporting, contact-attempt records, and segregation intact until the state takes custody — escheated money leaves the silo only to the state. [GENERAL; confirm state law]

Interview line“Withdrawals consume FIFO lots only when collectability, availability and review clocks are all green, and money returns to source. Instant withdrawal is a priced credit product for tenured, final-funded customers — never a default.”

CHAPTER 07 · LEDGER + RECON

## Ledger and reconciliation: one truth, three witnesses, zero unexplained pennies
The ledger is the firm. Banks and the clearinghouse are witnesses; reconciliation is cross-examination, nightly, in code. If the three disagree, nobody goes home — including the CEO's demo schedule.

[Figure — see HTML edition]
Three-way reconciliation. The bank leg must come directly from the bank — reconciling to your own payment processor's echo is how Peregrine hid a decade of theft.

### Double-entry schema (the non-negotiables)

Field | Rule | 

journal_entry | Every money movement = balanced entry (ΣDr = ΣCr per currency per silo). No UPDATE/DELETE after posting; corrections are reversing entries (reversal_of_id) with maker-checker. | 

idempotency_key | UNIQUE, derived from the business event (deposit_id, trade_id, settlement_run+account). Retries replay safely; duplicates impossible. | 

amount_cents | Integer cents everywhere. Floats are for display formatting only — never for money math. | 

Bitemporal time | effective_at (when it economically happened) vs recorded_at (when we learned it). Late bank/DCO files must restate history correctly, not rewrite it. | 

Hash chain | Each entry hashes the previous entry (+ payload). Tampering breaks the chain verifiably — auditors and examiners love a proof they can recompute. | 

Subledgers | Customer balances, position/collateral, fees, segregation pool and firm accounts are projections of the journal — rebuildable, never independently editable. | 

### Worked journals — $0.40 binary, 100 contracts (illustrative)

Deposit $1,000 (wire, final): Dr Segregated cash 100000¢ / Cr Customer payable—A 100000¢. Buy 100 YES @ $0.40: Dr Customer position premium 4000¢ / Cr Segregated cash-payable to DCO 4000¢ (plus fee lot per venue schedule). Settle YES wins ($100): Dr DCO settlement receivable 10000¢ / Cr Customer payable—A 6000¢ profit leg + 4000¢ premium return (two lines, one idempotency key per account). Withdraw $500 to source bank: Dr Customer payable—A 50000¢ / Cr Segregated bank cash 50000¢ — only after Chapter 6 clocks clear on the lots consumed. Every line carries effective_at = value date, recorded_at = posting time.

### Daily three-way recon and break taxonomy

Nightly: ledger ↔ bank (direct statement) ↔ DCO (positions/margin), account-level for DCO, silo-level for cash. The DCO leg produces the DEC (daily examination/confirmation) universe your examiners will re-perform. Break classes: timing (in-transit, legit, auto-ages out), amount (fee/margin dispute — venue question), missing (bank or DCO file gap — incident), unexplained (human-owned, escalates hourly). [GENERAL practice; DEC terminology per NFA audit practice]

### Runbook: $50,000 unexplained break, hour by hour

- H+0 Detect: recon job pages FinOps on-call; withdrawals for affected silo auto-hold. Break gets owner + ID.

- H+1 Freeze the blast radius: same-silo accounts flagged; no manual journals without maker-checker; preserve raw bank/DCO files as-received.

- H+2 Triage by class: re-pull bank direct statement (not processor echo); diff DCO by account; check in-transit aging and yesterday's reversals.

- H+4 Decide: timing → document + age; DCO dispute → file with evidence; missing → bank/DCO incident + regulator-notice assessment (segregation impact? §1.12 notice if shortfall).

- H+8+ Escalate or close: unexplained >1 business day → CCO/CFO + counsel; segregation proof cannot be filed “with a plug.” A plug is a false filing.

Interview line“One immutable, hash-chained, integer-cent journal with idempotency keys; balances are projections. Nightly I reconcile to the bank directly and to the DCO — never to our own echo — and an unexplained break freezes the silo until it's understood. Plugs are falsification.”

CHAPTER 08 · TRADING + CLEARING

## Trading and clearing: novation is the moment risk changes its address
Your order crosses a matching engine, then legally vanishes: the DCO replaces both traders. An FCM's job is to be a boring, correct pipe around that magic — and to know exactly which trades it cleared for whom.

[Figure — see HTML edition]
Novation: the DCO becomes counterparty to both sides. Your credit exposure moves from “the other customer” to “the clearing system and its members.”

### The plumbing, in order

- FCM → DCM: orders route (often via ISV/FIX) to the exchange; the FCM's drop-copy feed is your ground truth for fills — the customer's screen is not.

- Novation: on match, the DCO interposes itself. Settlement becomes: winners paid by the DCO, losers' collateral surrendered through members. [PUBLIC-VERIFIED: CEA clearing model; DCM/DCO rules]

- Pre-trade risk (Reg 1.73): the FCM must implement risk controls before orders leave: credit/collateral checks, fat-finger and velocity limits, kill switches. “The exchange will catch it” is not a control. [PUBLIC-VERIFIED: §1.73]

- Give-ups and drop-copy: a trade executed away (e.g., on a floor/venue via another broker) is given up to the carrying FCM/DCO member; drop-copy gives the carrying firm independent fill records for recon (Chapter 7). Paperwork tolerances and timelines are contractual — build for same-day give-up affirmation.

- Clearing membership (Reg 39.12): only approved clearing members may clear; membership criteria (capital, risk systems, default resources) are DCO-set under CFTC oversight. Your path is either membership, or clearing through a member (intermediated). [PUBLIC-VERIFIED: §39.12]

- Large-trader reporting: positions above DCM/CFTC thresholds are reported (CFTC large-trader data via DCM/DCO reporting). Build position aggregation per beneficial owner early — retrofitting identity across accounts is miserable. [GENERAL]

### Fully-collateralized settlement: $1 / $0 with no credit event

For a binary paying $1 or $0, fully-collateralized clearing means the losing side's $1 per contract is already held when the trade matches (Chapter 9 lab). Settlement day is therefore a transfer, not a collection. This is why Kalshi/Polymarket-style venues can promise payout at expiry: the money was never spent. The FCM's remaining risks are operational (wrong winner determination input, wrong account), not counterparty credit. [INFERRED from PUBLIC DCO fully-collateralized rules, Ch. 9]

### Self-clearing vs intermediated

 | Self-clearing (own clearing member) | Intermediated (clear via member FCM) | 

Capital/access | DCO membership capital + default fund | Member's margin/capital terms | 

Control | Full: files, timing, risk engine | As good as their reporting SLAs | 

Exam surface | Everything, directly | Everything, plus vendor oversight | 

Typical stage | Phase 2+ | Launch (partner/GIB phases, Ch. 12) | 

Interview line“Novation moves our risk from customers to the clearing system; pre-trade risk under 1.73 keeps bad orders from ever arriving. Drop-copy is our fill truth, and fully-collateralized settlement makes expiry a transfer, not a collection call.”

CHAPTER 09 · RISK + MARGIN

## Risk and margin: start with no leverage, earn the right to have some
A fully-collateralized book cannot default on a binary — the winner's dollar is in the room. Margin changes that physics. This chapter does the math for both worlds and lists exactly what must exist before leverage is switched on.

[Figure — see HTML edition]
The DCO default waterfall (simplified; exact layers per DCO rulebook). Fully-collateralized products rarely reach layer 2 — margined products are designed assuming they might.

### The fully-collateralized carve-outs

CFTC clearing rules expressly accommodate fully-collateralized products whose margin model is simply “hold the maximum payable” — see §39.13(h)(3) (risk-model provisions) and §39.16(e) (settlement/finality provisions) as cited in research notes [PUBLIC-VERIFIED-citations; read current eCFR text]. Coinbase Clearing's DCO and PM Derivatives/QC Clearing are described publicly as fully-collateralized-only (Chapter 11) — that restriction is a feature: it deletes margin-call liquidity risk, intraday liquidation, and most default-waterfall drama.

### Binary math (memorize this)

Contract pays $1 if YES, $0 if NO, price p. Long pays p, max loss p. Short receives p, max loss 1 − p, and must post the full $1 guarantee so the winner can be paid. At 40¢ × 100 contracts: long risks $40; short risks $60 but holds $100. Fee income is Chapter 12's concave curve.

### Lab · Fully-collateralized vs margined calculator
Teaching math from logic.mjs. Margined mode is Phase-2 illustrative — it does not exist in a fully-collateralized launch.

Side Long (buy YES)Short (sell YES)
Price ($0–1) 
Contracts 
Mode Fully-collateralizedMargined (Phase 2)
Margin fraction (%) 

### Phase 2: earning margin (what changes, what must exist)

- Initial vs variation margin: IM = buffer against future moves (posted upfront, bankruptcy-remote-ish at DCO); VM = daily settlement of realized moves. Fully-collat collapses both into “hold max payable.”

- SPAN-style portfolio margin: scenario-based scanning ranges with offsets — powerful, opaque, and a full-time risk function. [GENERAL]

- §39.13(g) standards: margin must cover at least 99% confidence over defined horizons, backtested, with add-ons for concentration/liquidity; §39.13(g)(8) gross-margining per customer context in research notes. Read current text before designing. [PUBLIC-VERIFIED-structure]

- Liquidation: when margin is breached: auto-liquidate, then porting/auction in default (waterfall above). Liquidation latency is a risk parameter, not an ops detail.

Decision | Batch (end-of-day) | Realtime | 

Fully-collateralized | Sufficient — exposure cannot grow past holdings | Unnecessary cost | 

Margined retail | Too slow in gaps/events | Required: pre-trade + intraday calls | 

Your launch | Batch everywhere; realtime only the pre-trade collateral check. | 

Interview line“Fully-collateralized is a risk decision disguised as a product limit: max loss is pre-funded, so there's no margin-call spiral. Before enabling margin I'd need 99% backtested models under 39.13(g), intraday liquidation, and a default-waterfall rehearsal — in that order.”

CHAPTER 10 · BANKING + OPS + EXAM

## Banking, operations and the exam: where firms actually fail
Nobody loses an FCM registration over a clever matching engine. Firms die at banks, in inboxes, and on filing calendars. This chapter is the calendar, the due-diligence file, and the four incident playbooks.

[Figure — see HTML edition]
The filing calendar. Daily items page like production incidents; monthly items are rehearsed like releases.

### Depositories: due diligence is a filing (Reg 1.11)

Before placing customer funds at a bank, the FCM must perform and document depository due diligence under §1.11: financial condition, regulatory standing, and the acknowledgment-letter commitment. [PUBLIC-VERIFIED] Concentration rule of thumb: multi-bank placement with per-bank limits — SVB's 2023 failure showed that a “safe” bank can become a weekend problem; segregated funds at a failed bank trigger FDIC/receivership mechanics where record quality (Chapter 2's trap) decides customer outcomes. [GENERAL]

### Filing calendar (hardcode these into your runbook system)

Obligation | Deadline | Owner | 

Segregation computation + filing (§1.32) | Daily, by noon next business day | FinOps (pager) | 

Residual-interest cover (§§1.22–1.23) | Same day / by 6 p.m. mechanics | Treasury | 

Monthly 1-FR (§1.17 reporting) | 17th business day after month-end | CFO/FinOps | 

Ack letters (§1.26 swaps; §1.20(d) futures) | Within 3 business days of opening | CCO/Treasury | 

CCO annual report (Reg 3.3) | 90 days after fiscal year-end | CCO | 

Risk Assessment (§1.15 family) | Periodic (per rule/counsel) | CCO/CRO | 

Annual audit (§1.16) | 60 days after fiscal year-end | CFO + auditors | 

Records (§1.31) | 5 years, electronically accessible throughout | Platform | 

### The NFA exam

Expect periodic — potentially unannounced — examinations re-performing segregation, capital, supervision (2-9), and books/records, plus follow-ups on prior findings. [GENERAL/PUBLIC NFA practice] Design evidence as a byproduct: every control emits an artifact your future examiner can re-perform without interviewing the author.

### Incident playbooks (first four pages)

- Segregation shortfall: immediate notice duties (§1.12(h)-family same-day notice to CFTC/NFA in research notes — confirm triggers with counsel), residual-interest cover, trading/withdrawal holds, CCO+CFO in the room. [PUBLIC-VERIFIED-structure]

- Bank break / depository failure: freeze rail, shift to secondary bank per pre-signed docs, FDIC pass-through record pack ready.

- DCO outage/fail: order halt, position freeze from last good drop-copy, customer comms from templates (no improvising numbers).

- Withdrawal surge (bank-run shape): liquidity ladder (segregated cash is already there — the risk is ops throughput), velocity controls stay on, comms as control.

### Staffing floor (day one, not “later”)

CCO (principal, Chapter 1), CFO/FinOps lead who can sign a 1-FR, treasury operator, and platform ownership of recon/seg jobs. A founder-as-CCO-as-CEO-as-oncall is an exam finding with a bus factor. [INFERRED from rule structure]

Interview line“Firms fail operationally: a bank, a deadline, a feed. So the calendar pages, depositories get §1.11 diligence files and concentration limits, and every playbook assumes the examiner arrives unannounced — because they can.”

CHAPTER 11 · LEADERS + AUTOPSIES

## Leaders compared, build-vs-buy scored, failures autopsied
Six paths to the same legal status, six different risk budgets. Learn the corrections first — they are the difference between an informed candidate and a confident one quoting a merger that never happened.

[Figure — see HTML edition]
Six paths. Every leader either bought a license, rented a clearinghouse, partnered with FCMs, or (eventually) built — in that order of speed.

### Corrections to say out loud

- Crypto.com NA is Nadex lineage, NOT LedgerX. LedgerX → MIAXdx → Rothera (Robinhood/SIG). [PUBLIC-VERIFIED in research]

- Connamara EP3 powers ForecastEx/Railbird, NOT Polymarket. Polymarket acquired QCEX. [PUBLIC-VERIFIED in research]

- Coinbase acquired FairX, rented Nodal Clear, then built Coinbase Clearing (own DCO, targeted Sep 2026, fully-collateralized only). [PUBLIC-VERIFIED in research]

- Polymarket acquired QCEX for $112M (QCX DCM + QC Clearing DCO); PM Derivatives is NFA-approved, fully-collateralized-only. Its CFTC operating authorization form is UNVERIFIED in our research — label it. [PUBLIC-VERIFIED-deal; UNVERIFIED-form]

Leader | Path | Clearing | Margin status | Lesson | 

Coinbase | Acquire (FairX) | Rented Nodal → own Coinbase Clearing DCO | Fully-collat only at launch | Rent speed, build control later | 

Crypto.com | Acquire (Nadex/Foris DAX) | Own DCM/DCO lineage | Product-dependent | Buy the license lineage, not the brand | 

Kalshi | Build (exchange + Klear) | Own DCO + partner FCMs incl. Webull/Robinhood distribution | Fully-collateralized core | Distribution FCMs ≠ your FCM | 

Polymarket | Acquire (QCEX $112M) | QC Clearing DCO; PM Derivatives FCM | Fully-collat only (PM Derivatives) | Acquisition buys exam history too | 

Rothera | Acquire (LedgerX/MIAXdx lineage) | Own DCO (MIAXdx) | Product-dependent | Lineage matters in diligence | 

Traditional (CME FCMs, Marex, StoneX) | Incumbent build/acquire | CME/Nodal membership | Full margin/SPAN | IBKR's ForecastEx: venue tech ≠ your FCM | 

### Build-vs-buy matrix (score 1–5, 5 = best for a launch)

Option | Time | Capital | Control | Regulatory | Float | Margin-ready | Exam risk | 

Own FCM (de novo) | 1 | 2 | 5 | 2 | 5 | 5 | 2 | 

White-label FCM | 4 | 4 | 2 | 4 | 2 | 2 | 3 | 

Guaranteed IB (GIB) | 5 | 5 | 1 | 5 | 1 | 1 | 5 | 

Acquire dormant FCM | 3 | 3 | 4 | 3 | 4 | 4 | 2* | 

*Dormant ≠ clean: inherited findings, supervision gaps and customer-file debt transfer with the license. Scores are [INFERRED] launch guidance, not research findings.

### Autopsy cards: failed control → engineering control

Failure | Failed control | Our control | 

MF Global (2011) | Segregated funds used for firm liquidity in crisis | Silo-isolated accounts + code-enforced transfer blocks + residual-interest-only top-ups | 

Peregrine / PFG (2012) | Fake bank confirmations for ~20 years; recon to own echo | Direct-from-bank statements; hash-chained journal; independent recon owner | 

Lehman LBIE (2008) | Client-asset records too weak to return property for years | Account-level entitlement ledger, exportable in wind-down (§1.17(a)(4) mindset) | 

FTX (2022) | Customer funds commingled with affiliate; no segregation at all | Titled silos, ack letters, daily §1.32 proof from day one | 

SVB (2023) | Depository concentration; payroll/cash frozen over a weekend | §1.11 diligence + multi-bank limits + weekend liquidity ladder | 

Wirecard (2020) | “Trustee-held” balances that did not exist; echo confirmation | Direct confirmation paths; no balance without a witness | 

Interview lines (one per autopsy)MF Global: “Customer money funded the firm — our silos make that a code-impossible transfer.” Peregrine: “Reconcile to the bank, never to yourself.” LBIE: “Records are the recovery.” FTX: “Segregation is day-one, non-negotiable.” SVB: “Your bank is a component with failure modes.” Wirecard: “No witness, no balance.”

CHAPTER 12 · ECONOMICS + ROADMAP + INTERVIEW

## Economics, roadmap, and the drills that decide the hire
You can brief the rules. This chapter makes you dangerous: where an FCM actually makes money, in what order to build, and model answers to the fifteen questions that separate “payments person” from “future FCM builder.”

[Figure — see HTML edition]
The phased roadmap. Each phase is gated by evidence (exams, recon streaks, backtests), not by a launch keynote.

### FCM P&L: the lines

- Commissions/fees: per-contract event fees (lab below), clearing pass-throughs, account/data fees. Exact Kalshi/Polymarket schedules are UNVERIFIED in research — never quote them as fact; quote the formula shape and label it illustrative.

- Float / §1.25 yield: earnings on permitted investments of segregated balances — real revenue, capped by the permitted-investment list (Ch. 2) and rate environment. Handling charges on customer funds are rule-constrained; counsel models this line.

- Costs: DCO membership/default fund, depository and ack overhead, NFA/CFTC dues, audit, exam remediation, FinOps/CCO staffing (the pager is a cost center), recon/seg platform.

- Loss lines: provisional-credit returns, fraud withdrawals, break write-offs, liquidation shortfalls (Phase 4+). Price them or they price you.

### Lab · Event fee calculator (illustrative formula)
fee ≈ 0.07·P·(1−P) per contract — concave, peaks at 50¢, zero at $0/$1. [INFERRED/illustrative; venue schedules UNVERIFIED]

Price ($0–1) 
Contracts 

### Phased roadmap with gates

- P1 Partner/GIB: launch distribution via a carrying FCM; gate out: volume, fraud rates, support load measured.

- P2 Restricted FCM: own registration, fully-collateralized only, intermediated clearing; gates: clean NFA exam cycle, 90-day recon streak, §1.32 on-time streak.

- P3 Clear own: DCO membership/self-clearing; gates: membership capital, default-fund readiness, §39.12 criteria met.

- P4 Margin/perps: §39.13(g) 99% backtested models, intraday liquidation, waterfall rehearsal; gate: risk sign-off independent of product.

- P5 International: per-regime entities (never one global silo); gates: local counsel + local exams.

### Org + first 30/60/90 days

Days 1–30: hire/confirm CCO + CFO, map silos and filing calendar, pick depositories (§1.11 files started). 31–60: ledger + recon + seg-proof in staging against synthetic bank/DCO files; ORS drafted; provisional-credit policy priced. 61–90: exam-evidence run-through (unannounced-exam rehearsal), incident game-days (Ch. 10 playbooks), P1 partner launch decision. [INFERRED plan]

### Fifteen interview questions — strong-answer skeletons

- How do you prove segregation daily? Per-account net equity floored at 0 + undermargined add-back; residual interest cover same-day; §1.32 by noon; pager at 11 a.m.

- Instant withdrawals: yes/no? Priced credit product for final-funded tenured accounts; FIFO lots + three clocks for everyone else.

- $50k unexplained break? Ch. 7 runbook verbatim: freeze silo, direct-bank re-pull, no plugs, escalate at 1 business day.

- Build vs buy the FCM? Ch. 11 matrix: partner/GIB → restricted FCM → clear own; scores by time/capital/control/regulatory/float/margin/exam.

- When do you enable margin? After 99% backtests, intraday liquidation, waterfall rehearsal — never to hit a launch date.

- Your bank fails Friday night? Multi-bank limits, §1.11 files, pass-through record pack, weekend ladder (SVB).

- Coinbase vs Crypto.com paths? FairX+Nodal→own DCO vs Nadex (not LedgerX); corrections from Ch. 11.

- Polymarket's edge? QCEX acquisition ($112M) bought QCX + QC Clearing; PM Derivatives fully-collat FCM; CFTC-form claim UNVERIFIED.

- Float ethics/rules? §1.25 permitted investments only; handling charges rule-bound; yield is a treasury allowlist in code.

- A losing customer wipes out — who pays? Nobody else: debits floored at 0 per account + add-back; firm residual interest absorbs pool integrity.

- ATO at 2 a.m.? Destination-change cooling-off, money-movement auth, clocks stay on; support cannot override states.

- Examiner asks for records from year 4? §1.31: electronically accessible for the whole 5 years, hash chain intact.

- Provisional ACH credit limit? Sized by rail/tenure like credit; pending ≠ available in schema and UI.

- DCO defaults? Waterfall layers (Ch. 9 figure); our lots are pre-funded, so retail settlement survives most scenarios.

- Why you, from payments? Rails, idempotency, recon and fraud clocks transfer directly; segregation/capital are the new physics — Chs. 2–3.

The 20-second close“An FCM is a daily proof that other people's money is intact, plus a ledger three witnesses can verify. I'll build the proof first — segregation, capital, recon — then earn product features like instant withdrawals and margin against evidence.”

REFERENCE · 48 TERMS

## Glossary
Plain-language definitions for interview use. Legal precision lives in the cited rules; check eCFR text before quoting pin cites to a regulator.

FCMFutures commission merchant: solicits/accepts orders and accepts customer money to margin trades (CEA §4d). See Ch. 1.

DCMDesignated contract market: the regulated exchange that lists and matches contracts.

DCODerivatives clearing organization: the clearinghouse; novates trades and mutualizes default risk.

IBIntroducing broker: solicits orders, never holds customer money (carrying FCM does).

ISVIndependent software vendor: front-end/order-routing technology; moves messages, not money.

NovationThe DCO replaces the original buyer/seller pair with two contracts facing the clearinghouse. See Ch. 8.

SegregationCustomer funds held apart from firm funds, in titled accounts, never usable for firm debts. See Ch. 2.

SiloOne of three legally separate customer pools (futures, cleared swaps, secured amount) that must never mix.

Omnibus accountOne bank account pooling many customers within a silo; the ledger allocates ownership.

Acknowledgment letterDepository's signed promise (§1.20(d)/§1.26) treating funds as customer segregated property.

Residual interestFirm money permanently held in the segregated account to cover shortfalls (§§1.22–1.23).

Net equityA customer's credits minus debits; in the seg proof, summed per-account floored at zero.

Undermargined (add-back)Account whose debits exceed equity; its debit is added back so it cannot shrink the segregated pool.

Adjusted net capital (ANC)Net capital after haircuts; must meet Reg 1.17's greatest-of test. See Ch. 3.

HaircutPrescribed percentage reduction in asset value when computing ANC. (Table UNVERIFIED here — verify.)

1-FRMonthly FCM financial report (capital + segregation schedules), filed within 17 business days.

CIPCustomer Identification Program (31 CFR 1026.220): verify four identifiers. See Ch. 4.

CDD / BOCustomer due diligence; beneficial ownership at ≥25% plus one control person (1010.230).

SARSuspicious Activity Report: ≥$5,000 suspicious transactions, filed in 30 days (1026.320).

OFACSanctions screening regime; separate from BSA/CIP duties.

CCOChief compliance officer; must be a firm principal for an FCM.

Associated Person (AP)Individual soliciting/supervising orders; registers and passes Series 3.

Principal≥10% owner or designated control person of the firm; individually vetted.

Provisional creditSpendable balance shown before funds are final — an unsecured credit decision. See Ch. 5.

Pending vs availableInitiated-but-not-final funds vs collectable funds; distinct balances always.

Return to sourceWithdrawals return to the originating instrument/account. See Ch. 6.

FIFO lotDeposit lots consumed oldest-first for withdrawals, with per-lot clocks.

ATOAccount takeover: stolen access redirected to drain funds to a new destination.

MuleReal account used to receive and forward fraud proceeds.

Double-entry ledgerEvery movement = balanced debits/credits; balances are projections. See Ch. 7.

Idempotency keyUnique business-event key making retries safe and duplicates impossible.

Bitemporaleffective_at (economic time) vs recorded_at (learning time) on every entry.

Hash chainEach journal entry hashes its predecessor, making tampering detectable.

BreakRecon difference between ledger, bank-direct, and DCO statements; aged and owned.

DECDaily examination/confirmation universe from DCO statements used in audits.

Drop-copyIndependent fill feed giving the carrying firm ground-truth executions.

Give-upTrade executed elsewhere, formally transferred to the carrying FCM/DCO member.

Pre-trade risk (1.73)Controls applied before orders leave the FCM: credit, limits, kill switches.

Fully-collateralizedMaximum payable pre-funded; no leverage. See Ch. 9.

MarginedPosition supported by a fraction (IM) plus daily VM settlement; can be liquidated.

Initial marginUpfront buffer against future exposure moves, sized to ~99% confidence (§39.13(g)).

Variation marginDaily settlement of realized gains/losses between accounts.

SPANScenario-based portfolio margining system (CME) with scanning ranges and offsets.

Default waterfallLoss layers: defaulter margin → defaulter fund → mutualized fund → assessments.

Float / 1.25 yieldEarnings on permitted investments of segregated balances under Reg 1.25.

GIBGuaranteed introducing broker: IB whose trades a carrying FCM guarantees.

EscheatmentTransfer of dormant unclaimed property to the state of residence.

Early warningSame-day regulatory notice triggers (capital/segregation breaches). See Ch. 10.

SOURCE LEDGER · CHECK BEFORE QUOTING

## Sources

Primary texts first. Items marked UNVERIFIED were searched in research and not confirmed — do not quote them as fact. Venue fee schedules and the ANC haircut table are UNVERIFIED-exacts; PM Derivatives' CFTC operating-authorization form is UNVERIFIED.

- CFTC — Futures Commission Merchants overview (registration, CEA §4d trigger).

- 17 CFR §1.17 — Adjusted net capital (greatest-of test).

- 17 CFR §1.20 — Segregation of customer funds (silos, titling, formula); §1.25 permitted investments; §1.31 records; §1.32 segregation filing; §1.73 risk controls; §1.11 depository due diligence.

- 17 CFR §39.12 — Clearing member criteria; §39.13 — Risk management (margin standards).

- NFA — Registration (ORS, Forms 7-R/8-R, Series 3) and NFA fee/dues schedules (verify current dollar figures).

- 31 CFR Part 1026 — BSA rules for futures commission merchants (§§1026.210, 1026.220 CIP, 1026.320 SAR); 31 CFR §1010.230 beneficial ownership.

- Nacha Operating Rules (ACH return windows, Same-Day ACH); Federal Reserve — FedNow; The Clearing House — RTP (caps/finality — confirm at contracting).

- Company precedents (see Ch. 11 labels): Coinbase/FairX and Coinbase Clearing DCO announcements; Crypto.com/Nadex (Foris DAX) acquisition reports; Kalshi/Klear and partner-FCM distribution; Polymarket/QCEX ($112M) acquisition reports; LedgerX→MIAXdx→Rothera lineage via CFTC/MIAX releases. Exact fee schedules: UNVERIFIED.

