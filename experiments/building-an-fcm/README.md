# Building an FCM — From Registration to Margin

An interview-grade field guide for an engineering + product leader with a payments background and zero FCM background, interviewing to build an FCM at a fully-collateralized prediction venue. Thirteen chapters (0–12): the DCM/DCO/FCM/IB/ISV map and life of one trade, CEA §4d registration via CFTC/NFA ORS (Forms 7-R/8-R, principals, Series 3, 1-FR at application), Reg 1.20 segregation with a worked proof and lab, Reg 1.17 capital with an ANC lab, CIP/CDD/AML onboarding (31 CFR 1026), money-in rails and provisional credit, money-out controls and fraud clocks, double-entry ledger + three-way recon with worked $0.40-binary journals, trading/clearing novation, fully-collateralized vs Phase-2 margin with a collateral lab, banking/exam operations and filing calendar, leaders compared (Coinbase, Crypto.com/Nadex, Kalshi, Polymarket/QCEX, Rothera/LedgerX lineage, traditional FCMs) with a build-vs-buy matrix and six autopsy cards, and economics/roadmap/15 interview drills with a fee lab. 48-term glossary, source ledger with evidence labels (PUBLIC-VERIFIED / GENERAL / INFERRED / UNVERIFIED), and printable `TEXTBOOK.md`.

## Run

Open `index.html` via any static server from the repo root, e.g. `python3 -m http.server 8000`, then visit `/experiments/building-an-fcm/`.

## Maintain

```sh
node --test experiments/building-an-fcm/tests/logic.test.mjs
python3 -m pytest experiments/building-an-fcm/tests/test_structure.py -q
node scripts/build-pagefind.mjs
```

Lab math is pure functions in `logic.mjs` (`segregationProof`, `ancRequirement`, `positionCollateral`, `eventFee`), wired by `app.js`. No external CDNs; Geist fonts are vendored under `assets/fonts/`. Unverified items (ANC haircut table, exact venue fee schedules, PM Derivatives CFTC authorization form, NFA fee exacts) are labeled in-text — verify against eCFR/NFA before quoting.
