const ruleScenes = [
  {
    section: 'FUNDING & WITHDRAWALS',
    title: 'Funding status: settled, credited, tradable, withdrawable',
    lead: 'A settled deposit can be tradable before it is withdrawable; settlement, ledger credit, tradable power and withdrawable cash are four separate states.',
    body: `
      <p>Section 1.20 is about where customer money sits and how it is named. Bank deposits must be <em>immediately available for withdrawal upon demand</em>, and customer funds must be held under an account name that identifies them as customer funds. That is a duty about the firm’s custody, not a promise to the client about the client’s own withdrawal.</p>
      <p>Section 1.33 governs what the client is told: a monthly statement with positions, unrealized P&amp;L, funds, charges and credits, and transaction confirmations no later than the next business day. Section 1.23(b) governs what the firm may take out: no non-customer withdrawal unless the prior close’s daily segregation calculation was prepared, and never more than the actual residual interest (the FCM’s own money left in the segregated customer account, not customer funds) as adjusted for later events.</p>
      <p>Show four statuses explicitly: rail submitted or settled; credited to the client ledger; tradable under a written funding policy; withdrawable after the firm’s release checks.</p>
      <p>Return and warranty-claim rights for an ACH entry are Nacha and customer-agreement questions, not §§ 1.20, 1.23 or 1.33. Identify the entry and the account type before stating any period.</p>
      <p>Assume a $1,000 deposit has settled. Policy allows $600 to trade and $0 to withdraw until release checks pass. The $600 is a firm credit policy, not a rule number.</p>
    `,
    rules: [
      {
        cite: '17 CFR § 1.20',
        sub: '(a)–(c), (e)(1)–(3), (h)',
        text: 'Separately account for futures customer funds and segregate them under a name identifying them as customer funds; maintain enough money, securities and property at all times to cover obligations to all futures customers; bank deposits must be immediately available for withdrawal upon demand.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.20',
        misstatement: 'That § 1.20 requires customer funds to be held in a bank. A derivatives clearing organization or another FCM also qualifies, and only a bank or trust company, DCO, or FCM is a permitted depository.'
      },
      {
        cite: '17 CFR § 1.33',
        sub: '(a), (b), (e), (g)',
        text: 'Send each customer a monthly statement with positions, unrealized profit and loss, customer funds, and charges and credits; send transaction confirmations no later than the next business day; get consent for electronic delivery.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.33',
        misstatement: 'That every customer gets a statement every month. An account with no open contracts and no balance changes may be served quarterly, but not less often than once every three months.'
      },
      {
        cite: '17 CFR § 1.23',
        sub: '(a)(1)–(2), (b)',
        text: 'The FCM may hold a residual financial interest and add its own funds. No non-customer withdrawal unless the daily segregation calculation for the prior close was prepared, and the withdrawal is capped at actual residual interest as adjusted for later events.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.23',
        misstatement: 'That any excess above the § 1.22 minimum may be withdrawn freely. The targeted residual analysis and the 25% gate still apply.'
      }
    ],
    caption: 'SETTLED ≠ TRADABLE ≠ WITHDRAWABLE.',
    comps: [
      'The entry settles and the client can trade, then alleges the debit was unauthorized: a return and a warranty claim are separate questions from the ledger credit.',
      'The client earns a gain and asks for it at once; apply the written release rule rather than assuming the deposit is final.',
      'A return arrives after a withdrawal: resolve it under the customer agreement and the actual rules, not an improvised ledger reversal.',
      'A consumer account and a business account do not share one claim period; identify the account and the specific entry.'
    ],
    follow: [
      'Which ledger state permits trading, and which separate evidence permits withdrawal?',
      'Who owns the risk limit that releases a pending-payment hold?'
    ],
    sources: [
      ['17 CFR § 1.20, futures customer funds to be segregated', 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.20'],
      ['17 CFR § 1.33, monthly statements and confirmations', 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.33'],
      ['17 CFR § 1.23, residual interest and withdrawals', 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.23']
    ],
    stage: 'FUNDING STATUS',
    flow: ['DEPOSIT', 'LEDGER', 'RELEASE']
  },
  {
    section: 'RESIDUAL INTEREST',
    title: 'Residual interest: whose money covers the undermargined gap',
    lead: 'When customer obligations exceed customer funds, the firm’s own residual interest must cover the gap before the deadline.',
    body: `
      <p>Section 1.22 is a use restriction: customer funds may not purchase, margin or settle another person’s trades or secure their credit. By each business day’s close the FCM computes undermargined amounts (a customer lacks funds for required margin) using DCO (clearinghouse) clearing initial margin (margin the clearinghouse requires) at the daily settlement that completes the next business day, less debit balances counted under § 1.20(i)(4), and less payments received from undermargined customers since the prior close.</p>
      <p>The deadline in § 1.22(c)(5) is tied to that settlement, subject to a phase-in. Do not treat one clock time as the permanent rule.</p>
      <p>A withdrawal on top of a thin residual interest is its own event: § 1.23(d) adds a 25% gate, written pre-approval, and immediate written notice to the Commission and DSRO (the FCM’s front-line regulator).</p>
      <p><strong>Illustrative example — assumptions only; not a regulatory threshold:</strong> a computed undermargined amount of $2.0 million and residual interest of $2.4 million leave $0.4 million of modeled headroom. The 25% gate on that $2.4 million residual is $0.6 million, so a $0.5 million request stays under the gate, but it would leave $1.9 million of residual, below the $2.0 million undermargined amount. Passing the gate does not authorize dropping below the § 1.22 minimum: before the deadline the firm must still hold at least the undermargined amount.</p>
    `,
    rules: [
      {
        cite: '17 CFR § 1.22',
        sub: '(a), (b), (c)(1)–(4)',
        text: 'Customer funds may carry only DCM-traded (exchange-traded) futures and options and may not secure another person’s credit. By each business day’s close, compute the undermargined amount with DCO clearing initial margin at the next business day’s settlement; before the deadline, hold residual interest at least equal to it.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.22',
        misstatement: 'That § 1.22 makes the customer fund the shortfall. The FCM’s residual interest, its own money, must cover it.'
      },
      {
        cite: '17 CFR § 1.22(c)(5)',
        sub: '(c)(5)(i)–(iii)',
        text: 'The deadline is the time of the settlement in (c)(2)(i) or (c)(4). During the phase-in it is 6:00 p.m. Eastern Time on the date of the settlement; the Commission may terminate or revise the phase-in by rulemaking after a staff report.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.22',
        misstatement: 'That 6:00 p.m. ET is the settled permanent deadline. The text frames it as a phase-in, and the default in (c)(5)(i) is the settlement time.'
      },
      {
        cite: '17 CFR § 1.23(d)',
        sub: '(d)(1)–(3)',
        text: 'A withdrawal or series exceeding 25% of the residual interest shown on the prior close’s calculation needs written pre-approval by the CEO, CFO or another listed principal, and immediate written notice to the Commission and DSRO with reasons, recipients, amounts, post-withdrawal estimate and a compliance representation.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.23',
        misstatement: 'That withdrawing over 25% needs Commission approval. The Commission receives notice; it does not approve.'
      },
      {
        cite: '17 CFR § 1.23',
        sub: '(a)(2), (e)',
        text: 'On discovering insufficient segregated funds, immediately deposit enough of the firm’s own money. Section 1.23(e) requires a deposit by next close for a targeted shortfall, but immediately for a § 1.22 shortfall.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.23',
        misstatement: 'That every shortfall gets until the next close. Only the targeted amount does.'
      }
    ],
    caption: 'RESIDUAL INTEREST COVERS THE GAP; THE 6 P.M. DEADLINE IS A PHASE-IN.',
    comps: [
      'The settlement time moves because of an exchange holiday: recompute the deadline, do not assume 6 p.m.',
      'A withdrawal is 24% of residual interest but follows two earlier withdrawals: treat the series, not each request alone.',
      'The prior close calculation is missing: § 1.23(b) blocks the withdrawal before any 25% analysis.',
      'A targeted shortfall and a § 1.22 shortfall appear in the same morning: they have different deposit deadlines.'
    ],
    follow: [
      'Which number is the § 1.22 requirement today, and which is the targeted residual amount?',
      'Who signs the 25% pre-approval, and who sends the notice?'
    ],
    sources: [
      ['17 CFR § 1.22, use of customer funds and residual interest',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.22'],
      ['17 CFR § 1.23, residual interest and withdrawal conditions',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.23']
    ],
    stage: 'DEADLINE',
    flow: ['CLOSE', 'COMPUTE', 'FUND']
  },
  {
    section: 'WEEKEND LIQUIDITY',
    title: 'Weekend liquidity: at all times, not only at the close',
    lead: 'A Saturday payment cutoff does not pause the at-all-times duty, and a positive close-of-day calculation is not proof of weekend liquidity.',
    body: `
      <p>Section 1.20(i)(4) is an at-all-times duty. Section 1.32 requires a computation as of each business day’s close, filed by noon the next business day, and its text keeps the at-all-times requirement in force. A filing does not replace the duty.</p>
      <p>Section 1.23(c) requires a written, reproducible targeted residual analysis. That analysis is what tells you whether the weekend number is still inside the target, not just above zero.</p>
      <p>Track three things separately: rail liquidity by the cutoff, eligible property in the right account, and headroom over the obligation and the targeted amount.</p>
      <p><strong>Illustrative example — assumptions only; not a regulatory threshold:</strong> obligations are $10.0 million and qualifying property is $10.4 million, so modeled headroom is $0.4 million. A $2.5 million clearing payment is due by cutoff, but only $2.0 million is cash reachable on the rail. That payment sits outside the coverage computation; on the rail it is $0.5 million short.</p>
    `,
    rules: [
      {
        cite: '17 CFR § 1.20(i)',
        sub: '(i)(4)',
        text: 'The requirement is the sum of each customer’s net liquidating equity (account value if positions were closed at current prices), and it applies at all times. Debit balances not secured by readily marketable securities must be added back, with SEC Rule 15c3-1(c)(2)(vi) haircuts.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.20',
        misstatement: 'That one customer’s net deficit may simply be netted against another customer’s surplus. Only secured debits may be offset, and only against that customer’s securities.'
      },
      {
        cite: '17 CFR § 1.32',
        sub: '(a), (c), (d), (e), (f), (j)',
        text: 'Compute currency by currency as of each business day’s close: funds on deposit, amount required, residual interest. Document it on the Form 1-FR-FCM (the daily segregation computation form) statement of segregation requirements and submit it to the Commission and DSRO by noon the following business day. The monthly depository listing, as of the 15th or the first business day after and as of the last business day, is due by 11:59 p.m. the next business day.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.32',
        misstatement: 'That the daily statement is due at the close of business. It is computed at the close and filed by noon the next business day, and filing does not replace the at-all-times duty in (c).'
      },
      {
        cite: '17 CFR § 1.23(c)',
        sub: '(c)',
        text: 'Maintain a written, reproducible targeted residual analysis that supports the amount of residual interest kept on deposit.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.23',
        misstatement: 'That holding the § 1.22 minimum is the same as holding the targeted amount. They are separate tests.'
      }
    ],
    caption: 'AT ALL TIMES IS NOT THE SAME AS AT THE CLOSE.',
    comps: [
      'A security is in the ledger but not eligible, not properly held, or not available at the clearing cutoff.',
      'The market moves over the weekend: the last close calculation is stale, and the duty is not.',
      'A client withdrawal and a firm residual withdrawal both look like cash out; only the second is a § 1.23 question.',
      'The payment rail is unavailable at the cutoff even though the coverage calculation is positive.'
    ],
    follow: [
      'What is the latest stress-tested weekend liquidity forecast, and who refreshes it?',
      'Which calculation and approvals must pass before any discretionary firm withdrawal?'
    ],
    sources: [
      ['17 CFR § 1.20, customer funds at all times',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.20'],
      ['17 CFR § 1.32, daily segregation computation',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.32'],
      ['17 CFR § 1.23, targeted residual analysis',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.23']
    ],
    stage: 'LIQUIDITY',
    flow: ['ESTIMATE', 'SOURCE', 'SETTLE']
  },
  {
    section: 'PERMITTED INVESTMENTS',
    title: 'Permitted investments: eligible is not the same as liquid',
    lead: 'A permitted investment must still be highly liquid, inside the concentration limits, within the 24-month maturity limit, and held in the right segregated account.',
    body: `
      <p>Section 1.25 lists what customer funds may be invested in, from U.S. government securities through qualifying government money market funds and a narrow set of foreign sovereign debt. Being on that list is only the first test. Section 1.25(b)(1) adds a separate liquidity test: convertible into cash within one business day without material discount.</p>
      <p>Section 1.25(b)(3) sets concentration limits against total assets held in segregation, and § 1.25(b)(4) sets a 24-month dollar-weighted average maturity with explicit exceptions. Section 1.26 then governs how the instrument is accounted for and segregated, with a distinct regime for government money market fund interests.</p>
      <p>Assume at 10:00 Treasury holds a 30-year Treasury bond. It is permitted, but it must still pass the one-business-day liquidity test and fit the 24-month dollar-weighted average maturity limit; if either fails, it cannot be counted.</p>
    `,
    rules: [
      {
        cite: '17 CFR § 1.25',
        sub: '(a)(1)–(3), (d)',
        text: 'Permitted investments include U.S. government securities, general obligations of States and political subdivisions, U.S. agency obligations, qualifying government money market funds, short-term U.S. Treasury ETFs, and limited foreign sovereign debt of Canada, France, Germany, Japan and the UK up to balances owed in that currency. Repo and resale agreements under paragraph (d) are also permitted.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.25',
        misstatement: 'That any money market fund or any Treasury instrument is permitted. Only the listed categories and qualifying funds are.'
      },
      {
        cite: '17 CFR § 1.25(b)(1)',
        sub: '(b)(1)',
        text: 'Investments must be highly liquid: convertible into cash within one business day without material discount in value.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.25',
        misstatement: 'That meeting the maturity limit implies liquidity. They are separate tests.'
      },
      {
        cite: '17 CFR § 1.25(b)(3)',
        sub: '(b)(3)(i)–(v)',
        text: 'Concentration limits on total assets held in segregation: none for U.S. government securities; 50% U.S. agency; 10% municipal; 25% single agency issuer; 5% single municipal issuer; 25% per repo counterparty. Government money market fund and Treasury ETF interests: 50% if the fund holds at least $1 billion and the manager at least $25 billion, otherwise 10%; 10% single fund; 25% single fund family.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.25',
        misstatement: 'That the limits apply only to customer funds. The text says total assets held in segregation.'
      },
      {
        cite: '17 CFR § 1.26',
        sub: '(a), (b)',
        text: 'Instruments bought with customer funds, except government money market funds, must be separately accounted for and segregated under § 1.20. Fund interests need a separate account, an identifying account name and a written acknowledgment filed per § 1.20.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.26',
        misstatement: 'That § 1.26 treats every investment the same. Paragraph (b) creates a distinct regime for government money market funds.'
      }
    ],
    caption: 'PERMITTED · LIQUID · WITHIN LIMITS · WITHIN 24 MONTHS · SEGREGATED.',
    comps: [
      'A fund qualifies by strategy but its manager is below the asset size that supports the 50% limit, so the 10% limit applies.',
      'A foreign sovereign position is permitted, but the balance owed in that currency is smaller than the holding.',
      'Repo is permitted, but the counterparty concentration is computed on total segregated assets, not just that account.',
      'An instrument is eligible and liquid, yet held at a depository without the required acknowledgment.'
    ],
    follow: [
      'Which test failed: eligibility, liquidity, concentration, maturity, or custody?',
      'Who owns the daily check that the fund family limit is not breached by a new purchase?'
    ],
    sources: [
      ['17 CFR § 1.25, permitted investments and limits',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.25'],
      ['17 CFR § 1.26, accounting for and segregation of customer funds',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.26']
    ],
    stage: 'INVESTMENT',
    flow: ['CLASSIFY', 'LIMIT', 'HOLD']
  },
  {
    section: 'SEGREGATION SHORTFALL',
    title: 'Segregation shortfall: notice now, deposit now',
    lead: 'A known shortfall starts notice at once. Section 1.12(h) notice is immediate on knowledge, for Cleared Swaps funds (derivatives the clearinghouse has accepted and stands behind) too. The deposit clock depends on the ledger: a § 1.22 futures shortfall is funded immediately under § 1.23(a)(2); a targeted residual shortfall under § 1.23(e) is funded by next close.',
    body: `
      <p>Three ledgers are tested separately and never netted: domestic futures (§ 1.20), cleared swaps (Part 22), and the foreign futures secured amount (Part 30).</p>
      <p>Section 1.12(h) covers funds on deposit for DCM customers, Cleared Swaps customers under Part 22, and Part 30 secured amounts (the sum owed to foreign futures and options customers, held in secured accounts, not a 110% buffer). The word is <em>immediately</em>. The 24-hour clock belongs to the capital notices in § 1.12(b), (d), (l) and (m), not to (h).</p>
      <p>Section 1.23(a)(2) supplies the money for futures customer funds: on discovering insufficient segregated funds, the FCM must immediately deposit enough. A filled-in notice with an unfunded shortfall is not compliance.</p>
      <p>At 10:00 a reconciliation shows a $250,000 shortfall in the Cleared Swaps ledger against required funds. That is a Part 22 segregation shortfall, under §§ 22.2(f) and 22.3, so notice goes out immediately under § 1.12(h). Do not cite § 1.22 or § 1.23(a)(2) for that ledger: they govern futures customer funds.</p>
    `,
    rules: [
      {
        cite: '17 CFR § 1.12(h)',
        sub: '(h), (n)(3)',
        text: 'An FCM that knows or should know that funds on deposit for DCM customers, Cleared Swaps customers or Part 30 secured amounts are less than required must immediately report the deficiency by notice to its DSRO and the Commission, filed electronically; on a systems failure, contact the regional office and FCMNotice@CFTC.gov.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.12',
        misstatement: 'That a deficiency notice is due within 24 hours. Paragraph (h) says immediately; 24 hours applies to the capital notices in (b), (d), (l) and (m).'
      },
      {
        cite: '17 CFR § 1.23',
        sub: '(a)(2), (e)',
        text: 'For futures customer funds: on discovering insufficient segregated funds, immediately deposit an amount sufficient to restore compliance. A targeted shortfall has until the next close; a § 1.22 shortfall does not.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.23',
        misstatement: 'That notice alone satisfies the rule. The deposit is a separate obligation.'
      }
    ],
    caption: 'NOTICE NOW → DEPOSIT NOW (§ 1.22) OR BY NEXT CLOSE (TARGETED)',
    comps: [
      'The shortfall is in the Part 22 ledger but futures funds are in surplus: each regime is tested on its own.',
      'A deposit is in flight but not posted: the shortfall still exists until the funds arrive.',
      'The cause is a stale price in the calculation: report and fund first, then correct the number.',
      'The electronic notice system is down: use the regional office and the notice email address.'
    ],
    follow: [
      'Who can sign the notice at 2 a.m., and who can authorize the wire?',
      'How do you document that the deposit matched the shortfall and not just the notice amount?'
    ],
    sources: [
      ['17 CFR § 1.12, maintenance of minimum financial requirements and notices',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.12'],
      ['17 CFR § 1.23, deposits to restore segregated funds',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.23']
    ],
    stage: 'SHORTFALL',
    flow: ['DETECT', 'NOTICE', 'DEPOSIT']
  },
  {
    section: 'CLEARED SWAPS',
    title: 'Cleared swaps: a separate customer class and ledger',
    lead: 'Cleared swaps customer collateral is segregated on its own ledger, and a debit balance is not netted away for free.',
    body: `
      <p>Part 22 creates a regime that runs beside the futures regime, not inside it. Section 22.2 requires the FCM to treat cleared swaps collateral as belonging to Cleared Swaps Customers, to hold it in a permitted depository, and not to commingle it with firm funds or futures funds absent a rule or order. No lien is permitted.</p>
      <p>Section 22.2(f) keeps the daily computation going, filed with the Commission and DSRO by noon the next business day. Section 22.15 is the customer-level attribution duty at the DCO and the collecting FCM. The industry label is LSOC; the text says <em>individual basis</em>, and it does not stop the DCO from liquidating on a default.</p>
      <p>Assume a customer’s collateral is $900,000 and its portfolio requirement is $1,000,000. The DCO holds collateral against that customer’s portfolio, not a share of a collective pool, so the $100,000 gap is that customer’s gap.</p>
    `,
    rules: [
      {
        cite: '17 CFR § 22.2',
        sub: '(a), (b), (d)(1)–(3), (f)(4)–(6), (g)',
        text: 'Treat and deal with cleared swaps and collateral as belonging to Cleared Swaps Customers; segregate in an FCM physical location or a Cleared Swaps Customer Account at a permitted depository; do not commingle with firm funds or futures funds absent a rule or order; no lien. Maintain an amount equal to the sum of credit and debit balances at all times.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-22/section-22.2',
        misstatement: 'That segregation makes the funds bankruptcy-proof. It is a segregation and accounting duty with a residual interest mechanism, not insurance against loss.'
      },
      {
        cite: '17 CFR § 22.2(f)',
        sub: '(f)(5), (f)(6), (g)(2)–(3), (g)(9)',
        text: 'Compute currency by currency daily on Form 1-FR-FCM and file with the Commission and DSRO by noon the following business day; file the depository list by 11:59 p.m. the next business day.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-22/section-22.2',
        misstatement: 'That debit balances can be netted freely. A debit balance must be added back unless secured by readily marketable securities with a security interest and written liquidation authority.'
      },
      {
        cite: '17 CFR § 22.15',
        sub: '(22.15)',
        text: 'The DCO and collecting FCM must treat collateral required for each customer’s portfolio as belonging to that Cleared Swaps Customer, and it may not be used to margin, guarantee or secure the obligations of the FCM or any other customer.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-22/section-22.15',
        misstatement: 'That the rule is literally called LSOC, or that it prevents the DCO from liquidating the portfolio on default.'
      }
    ],
    caption: 'PART 22 IS ITS OWN REGIME. DO NOT COMMINGLE IT WITH FUTURES FUNDS.',
    comps: [
      'A customer trades both futures and cleared swaps: the two ledgers are computed and reported separately.',
      'A cleared swaps debit is unsecured: add it back, do not offset it against another customer’s surplus.',
      'The depository acknowledgment is missing: the account is not a compliant Permitted Depository location.',
      'Collateral sits with a foreign branch: check the situs requirement in § 22.8 before assuming it counts.'
    ],
    follow: [
      'Which ledger does this collateral belong to, and which computation covers it?',
      'Who at the DCO can confirm the per-customer attribution in the event of a member default?'
    ],
    sources: [
      ['17 CFR § 22.2, cleared swaps customer collateral segregation',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-22/section-22.2'],
      ['17 CFR § 22.15, treatment of cleared swaps customer collateral',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-22/section-22.15'],
      ['17 CFR § 22.1, definitions',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-22/section-22.1']
    ],
    stage: 'CLEARED SWAPS',
    flow: ['RECEIVE', 'SEGREGATE', 'ATTRIBUTE']
  },
  {
    section: 'FOREIGN FUTURES',
    title: 'Foreign futures: the secured amount, not 110%',
    lead: 'Part 30 secured amounts are a balance-sum test, and the 110% figure people quote does not come from § 30.7.',
    body: `
      <p>Section 30.7 requires the FCM to maintain, in secured accounts, an amount sufficient to cover obligations to foreign futures and options customers, computed customer by customer as the rule prescribes. Read the text before repeating a percentage.</p>
      <p>Where does 110% come from? NFA Financial Requirements Section 2(a)(v) and § 1.12(a)(1)(i)(B). Those are capital rules, not customer-fund rules. Section 1.12(h) still requires immediate notice if Part 30 secured amounts are short.</p>
      <p>Assume foreign futures obligations are $4.0 million and secured property is $4.1 million. That is a $0.1 million modeled surplus under the balance-sum test; it says nothing about capital or about rail availability.</p>
    `,
    rules: [
      {
        cite: '17 CFR § 30.7',
        sub: '(rule text)',
        text: 'Maintain in secured accounts an amount sufficient to cover obligations to foreign futures and options customers, computed customer by customer as the rule prescribes. No 110% figure appears in the rule.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-30/section-30.7',
        misstatement: 'That § 30.7 requires 110% of foreign margin. It does not; the 110% numbers quoted are capital rules.'
      },
      {
        cite: '17 CFR § 1.12(h)',
        sub: '(h), (n)(3)',
        text: 'Applies to Part 30 secured amounts as well as futures and cleared swaps customer funds: report a deficiency immediately to the DSRO and the Commission.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.12',
        misstatement: 'That foreign futures funds are outside the notice rule. They are named in it.'
      }
    ],
    caption: 'PART 30: SECURED AMOUNT, NOT 110%.',
    comps: [
      'A customer’s margin is posted in a foreign currency: compute in the correct currency, as Part 30 and § 1.49 direct.',
      'The 110% warning number fires: check whether the issue is capital or a secured-amount shortfall before describing it.',
      'A foreign depository holds the funds: confirm the arrangement meets the rule before counting the balance.',
      'A shortfall is projected but not yet known: the immediate notice duty applies when the firm knows or should know.'
    ],
    follow: [
      'Which rule are you quoting: a customer-fund rule or a capital rule?',
      'How does the secured-amount computation differ from the domestic segregation computation in your control?'
    ],
    sources: [
      ['17 CFR Part 30, foreign futures and foreign options secured amount',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-30/section-30.7'],
      ['17 CFR § 1.12, notices of deficiencies',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.12']
    ],
    stage: 'FOREIGN FUTURES',
    flow: ['CLASSIFY', 'SECURE', 'RECONCILE']
  },
  {
    section: 'OMNIBUS & BUNCHED ORDERS',
    title: 'Omnibus and bunched orders: reconstructable records',
    lead: 'An omnibus account is an account structure carrying many customers in an intermediary’s name; a bunched order is a combined execution allocated to customers afterward. This scene tests the records that prove both.',
    body: `
      <p>Section 1.35 requires full, complete and systematic records of orders, filled, unfilled and canceled, plus trading cards, journals, ledgers, confirmations and statements. Section 1.31 sets how long each type is kept. Together they are what let you rebuild who owns which fill.</p>
      <p>Section 1.73 is the risk side for a clearing-member FCM: risk-based limits per account, order screening, intraday and overnight monitoring, weekly stress testing. Specific omnibus-account allocation requirements beyond these records rules are not covered here; check the rule text and the carrying agreement.</p>
      <p>Assume one 100-lot fill is allocated 40/35/25. If the allocation sheet is a post-hoc spreadsheet with no timestamp, you cannot show whether the split matched the agreed basis at execution.</p>
    `,
    rules: [
      {
        cite: '17 CFR § 1.35',
        sub: '(a)(1)(i)–(iii), (a)(5), (a)(8)',
        text: 'Keep full, complete and systematic records of commodity interest and related cash transactions: orders, trading cards, journals, ledgers, confirmations, statements, original source documents, and oral and written pre-trade communications including chat and email.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.35',
        misstatement: 'That chat and email records are optional. Paragraph (a)(1)(iii) names them.'
      },
      {
        cite: '17 CFR § 1.31',
        sub: '(b)(1)–(4), (c)–(d)',
        text: 'Unless otherwise specified: 5 years from creation for regulatory records; swap records 5 years after termination, maturity, expiration, transfer, assignment or novation; oral communications 1 year; paper records readily accessible at least 2 years; electronic records readily accessible for the whole period.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.31',
        misstatement: 'That all records are kept five years. Oral communications are one year and paper accessibility is two.'
      },
      {
        cite: '17 CFR § 1.73(a)',
        sub: '(a)(1)–(8)',
        text: 'A clearing-member FCM must set risk-based limits per proprietary and customer account, screen orders, monitor intraday and overnight, stress test at least weekly, evaluate margin ability weekly, evaluate orderly liquidation quarterly, test credit lines yearly, and keep written procedures and records.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.73',
        misstatement: 'That it applies to every FCM. It covers FCMs that are clearing members, plus separate-account FCMs under (c).'
      }
    ],
    caption: 'ALLOCATE AT THE FILL; KEEP THE RECORDS THAT PROVE IT.',
    comps: [
      'Allocation basis changes after the fill: the record must show the agreed basis at the time of execution.',
      'Two allocations share one price average: reconstruct each customer’s execution, not just the average.',
      'The order record exists but the pre-trade chat does not: an incomplete record set.',
      'A limit breach appears only intraday: overnight monitoring would have missed it.'
    ],
    follow: [
      'What is the documented allocation basis, and where is it timestamped?',
      'Which record proves the order was screened against the customer’s limit before it was routed?'
    ],
    sources: [
      ['17 CFR § 1.35, records of transactions',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.35'],
      ['17 CFR § 1.31, retention of records',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.31'],
      ['17 CFR § 1.73, clearing FCM risk management',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.73']
    ],
    stage: 'ALLOCATION',
    flow: ['ORDER', 'ALLOCATE', 'RETAIN']
  },
  {
    section: 'GIVE-UPS',
    title: 'Give-ups: the clearing firm sets the limits',
    lead: 'On a give-up (a trade executed by one FCM and passed to another carrying or clearing FCM), the clearing FCM sets the customer’s risk-based limits and must agree in advance that the executing firm screens to them.',
    body: `
      <p>Section 1.73(a)(2)(iv) puts the limit ownership on the clearing FCM, not the executing firm, and requires an agreement in advance plus controls verifying compliance. That is a written-contract and a monitoring duty, not a courtesy between desks.</p>
      <p>Part 38 and Part 39 set the venue and clearing house context. Give-up mechanics differ by market and clearing organization, so read the specific rulebook; the detailed procedure is not covered here.</p>
      <p>Section 1.35 keeps the order and communication records that let you prove who screened what.</p>
      <p>Assume the executing firm fills 50 lots while the clearing firm’s limit was 30. The question is not only the fill; it is whether the pre-agreed screen existed and why it did not stop the order.</p>
    `,
    rules: [
      {
        cite: '17 CFR § 1.73(a)(2)(iv)',
        sub: '(a)(2)(iv)(A)–(B)',
        text: 'On a give-up, the clearing FCM must establish risk-based limits for the customer and enter into an agreement in advance with the executing firm that requires the executing firm to screen orders for compliance with those limits; the clearing FCM must keep controls verifying compliance.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.73',
        misstatement: 'That the executing firm sets the limits. The clearing FCM sets them, by prior agreement.'
      },
      {
        cite: '17 CFR Part 38',
        sub: '(context)',
        text: 'Designated contract market rules govern order handling and give-up procedures on the venue. Read the specific market’s rulebook for the exact workflow.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-38',
        misstatement: 'That there is one give-up procedure across markets. The venue rulebook is specific.'
      },
      {
        cite: '17 CFR § 1.35',
        sub: '(a)(1)(i)–(iii), (a)(5)',
        text: 'Keep records of orders, confirmations and pre-trade communications so the screening and the limit can be reconstructed later.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.35',
        misstatement: 'That the record requirement ends at the fill. Communication records are included.'
      }
    ],
    caption: 'CLEARING FCM SETS THE LIMITS; EXECUTING FIRM SCREENS.',
    comps: [
      'The agreement exists but was signed after the first trade: check the date.',
      'The limit is per account while the give-up route aggregates several accounts.',
      'A manual order bypasses the screen: the control must cover manual and automated access.',
      'Part 39 clearing rules change the timing of acceptance: verify the current rulebook rather than assume.'
    ],
    follow: [
      'Who owns each limit, and where is the written agreement that binds the executing firm?',
      'What control log shows a pre-trade screen for every order, including manual ones?'
    ],
    sources: [
      ['17 CFR § 1.73, clearing FCM risk management',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.73'],
      ['17 CFR Part 38, designated contract markets',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-38'],
      ['17 CFR Part 39, derivatives clearing organizations',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-39']
    ],
    stage: 'GIVE-UP',
    flow: ['EXECUTE', 'GIVE UP', 'CLEAR']
  },
  {
    section: 'CONCENTRATION & LARGE-TRADER REPORTING',
    title: 'Concentration: the risk limit, the stress test, the secured debit',
    lead: 'This scene teaches the § 1.73 limit and stress test and the § 1.20(i) secured-debit add-back. Part 17 reportable levels are product-specific: quote them from the current Part 17 text and exchange notice before stating a number.',
    body: `
      <p>Part 17 contains the large-trader reporting rules. Reportable levels are product-specific: before you state a number, quote it from the current Part 17 text and the exchange notice.</p>
      <p>Section 1.73 asks the clearing FCM to stress test at least weekly and to monitor intraday and overnight. Concentration is a risk-limit input, not only a report. Section 1.20(i) then asks whether a debit balance is secured by readily marketable securities, and applies SEC haircuts if it is.</p>
      <p>Assume one account holds 60% of the open interest (total outstanding contracts) the FCM carries in one product; the 60% is measured against the contracts carried at that FCM, not the market-wide total. The reporting question, the limit question, and the debit-balance question each get a separate answer.</p>
    `,
    rules: [
      {
        cite: '17 CFR Part 17',
        sub: '(context)',
        text: 'Large-trader reporting rules. Read the specific sections for reportable levels and the form and timing of reports before stating a threshold.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-17',
        misstatement: 'That a position is reportable at a round number you remember. The level is set in the rules and in exchange notices.'
      },
      {
        cite: '17 CFR § 1.20(i)',
        sub: '(i)(4)',
        text: 'The at-all-times requirement adds back debit balances not secured by readily marketable securities, with SEC Rule 15c3-1(c)(2)(vi) haircuts for secured debits; readily marketable means a ready market under Rule 15c3-1(c)(11).',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.20',
        misstatement: 'That one customer’s deficit may be netted against another’s surplus. Only secured debits are offset, and only against that customer’s securities.'
      }
    ],
    caption: 'CONCENTRATION IS A REPORT, A LIMIT AND A DEBIT QUESTION AT ONCE.',
    comps: [
      'A position is below the reportable level but above the internal limit: still a risk event.',
      'A debit is “secured” by a security with no ready market: it is added back.',
      'Haircuts are applied by hand and differ from the SEC formula: reconcile to Rule 15c3-1.',
      'A report is filed late but the position is within limits: the filing failure is its own issue.'
    ],
    follow: [
      'Which exact section sets the reportable level for this product, and when did you last verify it?',
      'Does the stress test include a liquidation of this concentrated position, or only a price move?'
    ],
    sources: [
      ['17 CFR Part 17, reports by traders',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-17'],
      ['17 CFR § 1.73, clearing FCM risk management',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.73'],
      ['17 CFR § 1.20, customer funds coverage and secured debits',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.20']
    ],
    stage: 'CONCENTRATION',
    flow: ['POSITION', 'REPORT', 'LIMIT']
  },
  {
    section: 'MARGIN CALLS & CAPITAL',
    title: 'The capital floor and its notice clocks',
    lead: 'An undermargined customer and a capital shortfall look alike on a dashboard but run on different rules and different notice clocks.',
    body: `
      <p>Section 1.17 is a “greatest of” test. The $1,000,000 figure is a floor, not the requirement, and if the FCM is also a swap dealer the floor is $20,000,000. The risk-based component is 8% of the total risk margin requirement for positions carried in customer and noncustomer accounts, plus 2% of uncleared swap margin for a swap dealer.</p>
      <p>A margin call demands that the customer add funds; a capital shortfall is the FCM’s own § 1.17 capital below its minimum: different obligor, different rule.</p>
      <p>Notice clocks differ. Section 1.12(a) is immediate on knowing of a capital shortfall; § 1.12(b) is an early warning within 24 hours. NFA Financial Requirements Section 1 imposes its own parallel minimum.</p>
      <p>Assume adjusted net capital is $1.2 million, the dollar floor is satisfied, and the risk-based amount is $1.5 million. The greatest-of test gives $1.5 million, so the firm is short, even though it is above $1 million.</p>
    `,
    rules: [
      {
        cite: '17 CFR § 1.17(a)(1)(i)(A)',
        sub: '(a)(1)(i)(A)–(D)',
        text: 'Keep adjusted net capital at or above the greatest of $1,000,000, or $20,000,000 if also a swap dealer, or the risk-based amount, or the NFA amount, or the SEC 15c3-1(a) amount for a broker-dealer.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.17',
        misstatement: 'That $1 million is the whole requirement. It is a floor inside a greatest-of test.'
      },
      {
        cite: '17 CFR § 1.12(a)',
        sub: '(a)(1)–(2), (n)',
        text: 'On knowing or having reason to know that adjusted net capital is below § 1.17 or any applicable SRO or SEC minimum, give notice immediately and provide documentation of the capital condition.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.12',
        misstatement: 'That notice is due within 24 hours. This one is immediate.'
      },
      {
        cite: '17 CFR § 1.12(b)',
        sub: '(b)(1)–(5)',
        text: 'Early warning: notice as soon as possible and no later than 24 hours if capital is below the greatest of 150% of the dollar minimum, 110% of the risk-based amount, 150% of the RFA amount (110% where the RFA amount is margin-based and at least the CFTC margin-based amount), SEC 17a-11(b), or SEC 18a-8(b).',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.12',
        misstatement: 'That early warning is a fixed dollar figure. It is a percentage of each component.'
      },
      {
        cite: 'NFA Financial Requirements Section 1',
        sub: 'Section 1(a)(i)–(vi), 1(c)',
        text: 'A member FCM must hold adjusted net capital at or above the greatest of: $1,000,000 ($20,000,000 if also a swap dealer); $6,000 per remote location and $3,000 per AP sponsored if ANCP is below $2,000,000; the SEC 15c3-1 amount; 8% of risk maintenance margin or performance bond, plus 2% of uncleared swap margin for a swap dealer; and $20,000,000 for a forex counterparty.',
        url: 'https://www.nfa.futures.org/rulebooksql/rules.aspx?Section=7',
        misstatement: 'That NFA requires 8% of customer funds. The rule says 8% of risk maintenance margin and performance bond requirements.'
      }
    ],
    caption: 'A CAPITAL FLOOR IS A GREATEST-OF TEST, NOT $1 MILLION.',
    comps: [
      'The customer is undermargined but the firm is fully capitalized: the margin call is a customer question.',
      'The firm is below the early-warning line but above the minimum: the 24-hour clock runs.',
      'A withdrawal would drop capital to 115% of the minimum: § 1.17(e) blocks it.',
      'The NFA amount is higher than the CFTC risk-based amount: the greater one governs.'
    ],
    follow: [
      'Which of the five components governs today, and who recomputes it?',
      'Which notice clock applies, and who can send it?'
    ],
    sources: [
      ['17 CFR § 1.17, minimum financial requirements for FCMs',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.17'],
      ['17 CFR § 1.12, notices of capital and segregation deficiencies',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.12'],
      ['NFA Financial Requirements, Section 1',
        'https://www.nfa.futures.org/rulebooksql/rules.aspx?Section=7']
    ],
    stage: 'CAPITAL',
    flow: ['COMPUTE', 'COMPARE', 'NOTICE']
  },
  {
    section: 'AML, CIP & SARs',
    title: 'AML: the program, the identity check, the confidential report',
    lead: 'The AML program, the customer identification program, and the SAR duty are three separate obligations with separate records.',
    body: `
      <p>31 CFR 1026.210 requires a written program with five elements: policies and controls, independent testing, a designated person, training, and risk-based ongoing CDD. 1026.220 is the CIP: collect name, date of birth for individuals, address and identification number, and verify within a reasonable time before or after opening.</p>
      <p>1010.230 sits inside the CDD element: identify and verify beneficial owners of legal entities, each 25% owner plus one control person. 1026.320 is the SAR rule: at least $5,000, 30 calendar days from initial detection, up to 60 if no suspect is identified, five-year retention, and confidentiality.</p>
      <p>NFA Compliance Rule 2-9(c) makes the written program a membership requirement too, and NFA Compliance Rule 2-30 requires customer information and risk disclosure for individuals and non-ECPs. A SAR is confidential: do not tell the customer.</p>
      <p>This text describes rules only: whether specific transfers must be filed is a compliance or counsel decision on the full facts.</p>
      <p>Assume a cluster of transfers totals $4,900. The total alone does not decide the SAR duty: name the transaction, the person involved, and the suspected predicate, then apply the $5,000 test to that described activity.</p>
    `,
    rules: [
      {
        cite: '31 CFR 1026.210',
        sub: '(a), (b)(1)–(5)',
        text: 'An FCM or IB-C must keep a written AML program approved by senior management, with policies and controls, independent testing, designated person(s), ongoing training, and risk-based ongoing CDD covering customer risk profiles, monitoring, and beneficial-owner information for legal entities.',
        url: 'https://www.ecfr.gov/current/title-31/section-1026.210',
        misstatement: 'That the AML program is just a CIP. It also needs independent testing, a designated person, training and ongoing CDD.'
      },
      {
        cite: '31 CFR 1026.220',
        sub: '(a)(1)–(5)',
        text: 'A written, risk-based CIP. Before opening, collect name, date of birth for an individual, address and identification number; verify identity within a reasonable time before or after opening using documents, non-documentary methods, or both. Keep identification records 5 years after the account closes.',
        url: 'https://www.ecfr.gov/current/title-31/section-1026.220',
        misstatement: 'That CIP always verifies before the account opens, or that it always requires a document check.'
      },
      {
        cite: '31 CFR 1026.320',
        sub: '(a)(1)–(2), (b)(3), (d), (e)(1)',
        text: 'File a SAR with FinCEN for suspicious transactions the FCM or IB-C conducts or attempts involving at least $5,000, within 30 calendar days of initial detection, up to 60 if no suspect is identified. Keep the SAR and supporting records 5 years. Disclosure is prohibited.',
        url: 'https://www.ecfr.gov/current/title-31/section-1026.320',
        misstatement: 'That $5,000 means currency only, that filing a SAR satisfies other reporting duties, or that you may tell the customer.'
      },
      {
        cite: '31 CFR 1010.230',
        sub: '(a)–(b), (d), (i)(1)–(2)',
        text: 'Written procedures to identify and verify beneficial owners of legal entity customers: each individual owning 25% or more of equity plus one individual with control. Keep identification records 5 years after closing and verification records 5 years after creation.',
        url: 'https://www.ecfr.gov/current/title-31/section-1010.230',
        misstatement: 'That only 25% owners count. One control person is always required.'
      },
      {
        cite: 'NFA Compliance Rule 2-9(c)',
        sub: '(c)(1)–(5)',
        text: 'An FCM or IB must have a written AML program approved in writing by senior management, reasonably designed to comply with the BSA and CFTC rules, with a designated person, training, independent testing and risk-based ongoing CDD including beneficial owners.',
        url: 'https://www.nfa.futures.org/rulebooksql/rules.aspx?Section=4',
        misstatement: 'That the NFA AML program is optional if a FinCEN program exists. NFA imposes it as a Membership rule too.'
      },
      {
        cite: 'NFA Compliance Rule 2-30',
        sub: '(a)–(d), (c)(1)–(5), (g)',
        text: 'Before opening a futures or cleared swaps account, or granting discretion, use due diligence to obtain customer information and give risk disclosure to individuals and non-ECP customers: true name and address, occupation, income and net worth, age and date of birth for individuals, and trading experience. The carrying FCM must contact active individual customers at least annually.',
        url: 'https://www.nfa.futures.org/rulebooksql/rules.aspx?Section=4',
        misstatement: 'That 2-30 applies to all customers. It applies to individuals and non-ECPs.'
      }
    ],
    caption: 'PROGRAM ≠ CIP ≠ SAR. AND THE SAR IS CONFIDENTIAL.',
    comps: [
      'A customer is verified after opening: permitted within a reasonable time, but document the decision.',
      'A SAR is filed and the customer asks why the wire is delayed: say nothing about the SAR.',
      'A legal entity has no 25% owner: the control person is still required.',
      'CIP records are kept for five years after closing, but verification records run five years from creation.'
    ],
    follow: [
      'Which element failed: program, CIP, beneficial ownership, or SAR decision?',
      'Who is the designated AML person, and who approves the written program?'
    ],
    sources: [
      ['31 CFR 1026.210, AML program requirements',
        'https://www.ecfr.gov/current/title-31/section-1026.210'],
      ['31 CFR 1026.220, customer identification program',
        'https://www.ecfr.gov/current/title-31/section-1026.220'],
      ['31 CFR 1026.320, suspicious activity reports',
        'https://www.ecfr.gov/current/title-31/section-1026.320'],
      ['31 CFR 1010.230, beneficial ownership',
        'https://www.ecfr.gov/current/title-31/section-1010.230']
    ],
    stage: 'AML',
    flow: ['IDENTIFY', 'MONITOR', 'REPORT']
  },
  {
    section: 'RECORDS, CHAT & OUTAGE EVIDENCE',
    title: 'Records: chat, voicemail and the outage timeline',
    lead: 'Pre-trade chat and oral communications are regulatory records with their own retention clocks, and an outage does not suspend them.',
    body: `
      <p>Section 1.35 names oral and written pre-trade communications: phone, voicemail, instant messaging, chat rooms, email and mobile devices. Section 1.31 sorts them: 5 years from creation for most regulatory records, 1 year for oral communications, paper records readily accessible at least 2 years, and electronic records readily accessible for the whole retention period.</p>
      <p>NFA Interpretive Notice 9046 covers supervision of automated order-routing systems: written procedures for security, capacity, and credit and risk controls. It sets general standards and leaves the form to the Member.</p>
      <p>During an outage, capture the timeline as it happens. A missing acknowledgement is a data gap, not proof that an order did not execute.</p>
      <p>Assume a chat thread about a limit change is captured but a voicemail on the same day is not. The voicemail has the shorter retention clock, but it still has to exist for that year.</p>
    `,
    rules: [
      {
        cite: '17 CFR § 1.35',
        sub: '(a)(1)(i)–(iii), (a)(5), (a)(8)',
        text: 'Keep full, complete and systematic records, including oral and written pre-trade communications on phone, voicemail, instant messaging, chat rooms, email and mobile devices, and produce them to the Commission or DOJ.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.35',
        misstatement: 'That chat and email records are optional. They are named in the rule.'
      },
      {
        cite: '17 CFR § 1.31',
        sub: '(b)(1)–(4), (c)–(d)',
        text: 'Retention: 5 years from creation for regulatory records; swap records 5 years after termination, maturity, expiration, transfer, assignment or novation; 1 year for oral communications; paper records readily accessible at least 2 years; electronic records readily accessible for the whole period.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.31',
        misstatement: 'That all records are kept five years. Oral communications are one year.'
      },
      {
        cite: 'NFA Interpretive Notice 9046',
        sub: '(AORS sections)',
        text: 'Guidance under NFA Compliance Rule 2-9 on supervision of automated order-routing systems: written procedures for security, capacity, and credit and risk controls.',
        url: 'https://www.nfa.futures.org/rulebooksql/rules.aspx?Section=9&RuleID=9046',
        misstatement: 'That Rule 2-9 requires a specific technology. NFA sets general standards and leaves the form to the Member.'
      }
    ],
    caption: 'CHAT IS A RECORD. THE OUTAGE IS AN EVIDENCE PROBLEM.',
    comps: [
      'A trader uses a personal phone: the record requirement does not disappear with the device.',
      'Chat is archived but unsearchable in the retention period: “kept” is not the same as accessible.',
      'During an outage, the runbook entry is timestamped in local time across a time-zone change.',
      'A vendor deletes logs on its own schedule: the Member’s retention duty is not the vendor’s default.'
    ],
    follow: [
      'Where is each communication type captured, and for how long?',
      'During an outage, who writes the timeline and who preserves the raw logs?'
    ],
    sources: [
      ['17 CFR § 1.35, records of transactions',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.35'],
      ['17 CFR § 1.31, retention of records',
        'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.31'],
      ['NFA Interpretive Notice 9046, supervision of automated order-routing systems',
        'https://www.nfa.futures.org/rulebooksql/rules.aspx?Section=9&RuleID=9046']
    ],
    stage: 'RECORDS',
    flow: ['CAPTURE', 'RETAIN', 'PRODUCE']
  },
  {
    section: 'FINAL ANSWER FRAMEWORK',
    title: 'Framework: the citation habit',
    lead: 'Answer in four steps: cite the section and subsection, paraphrase the operative phrase, state one limit on what the rule does not do, then apply it to the facts.',
    body: `
      <p><strong>1. Cite the section and subsection.</strong> “§ 1.20(i)(4)” is an answer; “the segregation rule” is not. <strong>2. Paraphrase the operative phrase.</strong> Say what the rule requires in plain words. <strong>3. State the limit.</strong> One sentence on what the rule does not do: not a guarantee, not a permanent deadline, not every FCM.</p>
      <p>Then apply it: the fact, the rule, the conclusion. If you do not know the number, say so and name the source you would check. An invented threshold is worse than an admitted gap.</p>
    `,
    rules: [
      {
        cite: '17 CFR § 1.20(i)',
        sub: '(i)(4)',
        text: 'At all times, the requirement is each customer’s net liquidating equity sum, with debit balances not secured by readily marketable securities added back. What it does not say: that one customer’s deficit can be netted against another’s surplus.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.20',
        misstatement: 'That the daily close calculation satisfies a continuous duty.'
      },
      {
        cite: '17 CFR Part 1',
        sub: '(method)',
        text: 'To state what a rule does not say: read the subsection, find the qualification (a percentage, a phase-in, a “greatest of”), and name one thing a reader would wrongly assume.',
        url: 'https://www.ecfr.gov/current/title-17/chapter-I/part-1',
        misstatement: 'That a rule’s title describes its scope. Subtitles and definitions often narrow it.'
      }
    ],
    caption: 'CITE → PARAPHRASE → LIMIT → APPLY.',
    comps: [
      'Common miss: quoting a rule without its subsection.',
      'Common miss: treating a percentage in a capital rule as a customer-fund threshold.',
      'Common miss: asserting a deadline you have not read in the current text.',
      'Common miss: a confident number where the honest answer is “I would check the rule.”'
    ],
    follow: [
      'For each answer, which single citation carries the most weight, and what does it not say?',
      'Which number would you refuse to state without the rule in front of you?'
    ],
    sources: [
      ['17 CFR § 1.20, customer funds coverage', 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.20'],
      ['17 CFR § 1.12, notices', 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.12'],
      ['17 CFR § 1.17, minimum capital', 'https://www.ecfr.gov/current/title-17/chapter-I/part-1/section-1.17']
    ],
    stage: 'CITE → PARAPHRASE → LIMIT → APPLY',
    flow: ['CITE', 'LIMIT', 'APPLY']
  }
];
