import { ownership, fiveForces } from "../labs/g-strategy.mjs";

export default {
  id: "G",
  slug: "strategy",
  title: "A few houses lead, thousands compete below them, and size is not the only way to win",
  topic: "Industry structure",
  intro:
    "Chapters A to F explained what the products are, how they are made, who sells them and how the money flows. This chapter zooms out to the shape of the whole industry: how big it is, who holds the largest shares, which deals reshaped it and who owns which brand today. It then applies one classic strategy tool, Porter's five forces, to see why the economics are good, where they are not, and how a family firm of Amoretti's kind finds room between giants. It closes with the trends that are changing demand, graded by how strong the evidence is.",
  lessons: [
    {
      id: "g-size-and-shares",
      title: "Flavor is a mid-sized market where four houses sell more than half of the compounds",
      concept: "Market size and share",
      predict: {
        q: "Givaudan sells to global brands and to smaller local and regional companies. In 2024, which group bought more of its sales?",
        choices: ["Global brands, by a wide margin", "About equal", "Local and regional customers, by a clear margin"],
        answer: 2,
        why: "Local and regional customers took 58% of Givaudan's 2024 sales against 42% for global customers. Even the largest house depends on the long tail of smaller buyers.",
      },
      definition:
        "The global market for flavors and fragrances together was US$33.8 billion in 2021 in one widely sold industry study, and flavors were about 57% of it, or roughly US$19 billion (our arithmetic). Beverages were the biggest end use of flavors at 33%. By taste family, citrus was 20% of demand and vanilla 14%. Givaudan, the largest house, quotes a bigger market: about CHF 42 billion in its 2024 report and CHF 66 billion in its 2025 report, for a wider space that includes functional and nutrition ingredients and beauty. A market size is a definition before it is a number, so always ask what is counted, who counted it and for which year. The same 2021 study put the compound sales of Givaudan, IFF, Firmenich and Symrise at about 55% of the global market. Firmenich has since merged with DSM, so today's top four are Givaudan, IFF, dsm-firmenich and Symrise. Kerry is another large supplier, with Taste & Nutrition sales of €6.9 billion in 2024 across a broader scope than flavor alone.",
      why: "Size and share tell you how much room a firm has and who sets the terms. When four houses sell more than half of the compounds, a mid-size firm is not competing for the whole market. It lives in segments, customer types and formats that the giants treat as secondary. It also explains why mid-size flavor companies make attractive acquisition targets, which is the subject of the next lesson.",
      example:
        "Givaudan reported 2024 sales of CHF 7,412 million. Of those, 42% went to global customers and 58% to local and regional ones; its 2025 report gives 41% and 59%. IFF reported 2024 net sales of US$11.48 billion, but since its 2021 merger with DuPont's Nutrition & Biosciences business it sells far more than flavors, so the two totals are not like for like. In 2018 Frutarom told investors it sold over 70,000 products to more than 30,000 customers, with about 70% of sales going to small and mid-sized customers including private label. At the top the industry is concentrated, and below the top sits a long tail of customers and suppliers.",
      amoretti: [
        ["Company says", "Amoretti says it serves over 3,500 products to bakeries, ice creameries, chocolatiers, craft beverage makers, restaurants, hotels, bars and directly to consumers."],
        ["Inferred", "Those are mostly the local and regional kinds of customers that made up 58% of Givaudan's 2024 sales. Amoretti's competition with the big houses is therefore for small accounts, not for global brands."],
      ],
      insider:
        "Market size figures come from a few places. Consultancies build industry reports from interviews and company sales and sell them; the 2021 figures above come from a report that says it rests on an extensive programme of interviews throughout the industry. Each house's strategy and investor relations teams publish their own view and revise it, as Givaudan's moved between two annual reports. A corporate strategy analyst starts from end uses such as beverages or dairy, estimates how much flavor goes into each, and cross checks against what the big houses report. Treat every figure as an estimate with an author.",
      fact: "Vanilla was 14% of global flavor demand by taste family in 2021, second only to citrus at 20%.",
      trap: "Quoting one market size without its scope, year and author. 'The flavor market' can mean about US$19 billion of flavors in 2021 or CHF 66 billion of expanded spaces in a 2025 report, and both are sourced.",
      deeper:
        "Three distinctions matter before using any number. First, compound versus ingredient: houses sell compounds (finished blends a customer drops into a product) and ingredients (single molecules and extracts, often sold to other houses), and the top four share quoted above is of compounds. Second, merchant versus captive: some food companies make their own flavors, which a supplier market study may not count. Third, value versus volume: a market measured in dollars moves with price and mix, so the 4.4% a year growth the 2022 study forecast for 2022 to 2026 could hide falling volume. Ask whether a growth rate is volume or value. For a mid-size client the useful figure is its serviceable market: the customers, formats and regions it can actually reach, which is a fraction of any total above.",
      jots: ["Always ask what is counted", "Top four plus a long tail", "Beverages lead flavor end uses", "Serviceable market beats headline"],
      terms: [
        ["Compound", "A finished flavor blend that a customer adds to a product."],
        ["Taste family (tonality)", "A group of related tastes such as citrus or vanilla, used to measure demand."],
        ["Local and regional customers", "Smaller food and beverage companies, as opposed to global brands; Givaudan's own split of its buyers."],
        ["Market share", "A company's sales divided by the sales of everyone in the defined market."],
      ],
      refs: ["g-ial-rm", "g-giv-ir24", "g-giv-ir25", "g-iff-fy24", "g-kerry-fy24", "g-iff-frutarom", "g-amoretti-about"],
      check: {
        q: "A study says flavors were about US$19 billion in 2021, and Givaudan says its markets total CHF 42 billion in 2024. What is the best explanation for the gap?",
        choices: ["One of them must have made an error", "They count different things, in different years, by different authors", "Givaudan's figure includes sales to the other three houses"],
        answer: 1,
        why: "Scope, year and author differ. Givaudan's figure covers expanded spaces beyond flavor compounds. Neither is automatically wrong, and neither can be compared until the definitions are lined up.",
      },
      ask: [
        "The client says its market is about $5 billion and it has a 2% share. What do you ask?",
        "Ask what is counted, who estimated it and for which year. Then rebuild a serviceable market from the customers and formats the client can actually reach. A 2% share of a loosely defined $5 billion is a weaker fact than a measured share of the three segments where it really competes.",
      ],
    },
    {
      id: "g-consolidation",
      title: "A decade of deals turned a field of rivals into a few large groups",
      concept: "Consolidation",
      definition:
        "Consolidation means fewer, larger companies after a run of acquisitions and mergers. In flavors it came in three shapes. Scale deals buy a rival or a neighboring ingredient business, as IFF did with Frutarom in 2018. Capability deals buy technology or a natural ingredient base, as Givaudan did with Naturex in 2018. Mergers combine peers: IFF with DuPont's Nutrition & Biosciences unit, closed in 2021, and DSM with Firmenich, completed in 2023. Alongside them, food and ingredient groups bought flavor houses to sell flavor next to their other products: ADM bought WILD Flavors (announced 2014), Kerry bought Da Vinci Gourmet (2003) and McCormick bought FONA (2020). The industry study cited in lesson one notes that supplying packages of products to customers has become more attractive to the houses, which is why they moved sideways and backwards into neighboring ingredients.",
      why: "Deals change who a mid-size firm competes with, who can buy it and what it is worth. They also set the price reference: what acquirers paid for flavor businesses is the market's own opinion of how valuable a customer base and a set of formulas are.",
      example:
        "IFF announced the Frutarom purchase on May 7, 2018 and closed it on October 4, 2018, at about US$7.1 billion including debt. IFF's own release put that at 20.3 times Frutarom's expected 2018 EBITDA (operating profit before depreciation), or 14.3 times once the full savings were counted. It expected about US$145 million a year of savings by the third year, from procurement, footprint optimization and lower overhead. Frutarom sold over 70,000 products to over 30,000 customers, and about 70% of its sales went to small and mid-sized customers and private label. So the deal bought a long tail of customers, with savings from buying materials and running plants together.",
      amoretti: [
        ["Inferred", "Amoretti sits where these acquirers shop: a family-owned maker of specialty products with a broad catalog and small and mid-sized customers. Nothing in the public sources reviewed says Amoretti is for sale or has received an offer."],
        ["Company says", "Amoretti describes itself as family-owned, with the next generation helping run the plant."],
      ],
      insider:
        "Deals are run by corporate development teams with outside bankers and lawyers. After closing, an integration management office tracks the promised savings: the procurement team merges purchasing of the same raw materials, operations decides which plants to close or combine, and sales teams are told which customers to cross sell. Regulatory review and closing conditions can add months: Symrise announced ADF/IDF on January 31, 2019 and closed on November 1, 2019. Customers often keep a second supplier during the integration, which is a risk the buyer prices in.",
      fact: "McCormick paid US$710 million for FONA, which was expected to sell US$114 million in 2020: about 6.2 times sales (our arithmetic).",
      trap: "Assuming the savings arrive on closing day. IFF expected about 25% of its US$145 million Frutarom savings in the first full year after closing, and the rest over three years.",
      deeper:
        "Other deals in the same wave: Givaudan bought a 40.6% stake in the plant extract maker Naturex for €522 million (€135 a share), announced March 26, 2018, then took the whole company for about €1.3 billion, completed September 19, 2018. Symrise agreed on January 31, 2019 to buy ADF/IDF, a US maker of natural meat and egg based taste and nutrition ingredients, for US$900 million, closed November 1, 2019. IFF's merger with DuPont's Nutrition & Biosciences business was announced December 15, 2019 and closed February 1, 2021 as a Reverse Morris Trust, a structure where the parent's shareholders end up owning part of the combined company: DuPont received a US$7.3 billion cash payment and its shareholders owned 55.4%. DSM and Firmenich announced their merger of equals on May 31, 2022. After a merger, houses sell overlaps: IFF sold its Flavor Specialty Ingredients unit to the private equity firm Exponent for US$220 million in 2023. Ask of any target: who are its shared customers with the buyer, and which products overlap?",
      jots: ["Scale, capability and merger deals", "Buyers want the long tail", "Savings arrive over three years", "Overlaps get sold off"],
      terms: [
        ["EBITDA", "Earnings before interest, taxes, depreciation and amortization: a rough measure of operating profit used to price companies."],
        ["Synergy", "Savings or extra sales a buyer expects only because two businesses are combined."],
        ["Reverse Morris Trust", "A tax efficient structure where a parent spins off a unit that merges with another company, leaving the parent's shareholders owning part of the result."],
        ["Enterprise value", "The price of a company's equity plus its net debt."],
      ],
      refs: ["g-ial-rm", "g-iff-frutarom", "g-iff-frutarom-close", "g-giv-naturex", "g-giv-naturex-offer", "g-symrise-adf", "g-symrise-ar19", "g-iff-nb", "g-mccormick-fona", "g-dsm-firmenich", "g-dsm-announce", "g-adm-wild", "g-kerry-davinci", "g-exponent-fsi", "g-amoretti-about"],
      check: {
        q: "Why did IFF say the Frutarom deal made sense?",
        choices: [
          "It would let IFF stop competing with a rival and raise prices",
          "It added natural products and a base of small and mid-sized customers, with savings in procurement, plants and overhead",
          "It gave IFF a technology that no other flavor house could copy",
        ],
        answer: 1,
        why: "The announcement stressed naturals, roughly 70% of sales to small and mid-sized customers and private label, and about US$145 million of run-rate savings. It did not claim pricing power or unique technology.",
      },
      ask: [
        "A client's largest customer was just acquired by a bigger company. What do you ask?",
        "Ask which of the client's products the new parent already buys elsewhere, when the customer's supplier list will be reviewed, and what share of the client's revenue and margin is at stake. Then ask what the client can offer in service, speed or custom work that a bigger house will not match on a smaller account.",
      ],
    },
    {
      id: "g-who-owns-whom",
      title: "Family, strategic and private equity owners sit side by side, even in syrup",
      concept: "Ownership map",
      definition:
        "Ownership decides time horizon, appetite for investment and how a company eventually exits. Three owner types matter. A family owns and often runs the business across generations. A strategic owner is a larger operating company, such as Kerry or ADM. A financial owner is private equity: an investment fund that buys companies, improves or combines them over several years and sells them. Syrup brands show all three. Monin, founded in Bourges in 1912, is still owned by the Monin family. Torani, founded in San Francisco in 1925, announced a minority investment from the fund Satori Capital in January 2022 and launched an employee stock ownership plan, with the third generation of family owners staying in. Da Vinci Gourmet has belonged to Kerry since October 2003. The 1883 syrup brand belongs to Groupe Routin, which the fund Argos Climate Action invested in during October 2024, with SWEN Capital Partners as co-investor. A brand name is not an owner: always look up who stands behind it.",
      why: "An owner's goals set what a consultant can recommend. A family may refuse to sell, a fund needs a growth story and an exit, and a strategic owner wants savings. Recommendations that ignore this get ignored. Ownership also tells you where capital comes from: a fund can finance a roll-up of small firms, a family usually funds growth from its own cash flow, and a strategic owner draws on a larger parent's budget.",
      example:
        "FlavorSum shows the private equity playbook. National Flavors, Bonnie & Don Flavours and GSB Flavor Creators joined The Riverside Company's flavor platform in 2020 and took the single name FlavorSum in April 2021. Under Riverside it completed four add-on acquisitions and expanded a facility, then agreed on July 28, 2025 to sell to Warburg Pincus, which said it would keep pursuing add-ons. Terms were not disclosed. An earlier chain: ADM paid about €2.3 billion for WILD Flavors in 2014, buying from Dr Hans-Peter Wild and KKR-affiliated funds. So a fund-owned flavor firm can exit to a strategic buyer or to another fund.",
      amoretti: [
        ["Company says", "Amoretti says it is a family-owned business started in 1989 by Jack, Ara and Maral Barsoumian, with Levon and Paul Barsoumian now helping run the plant."],
        ["Inferred", "No public record of outside investors in Amoretti was found in the sources reviewed for this book. Ownership and the family's plans for it are an open question to ask the owner, not a fact to assume."],
      ],
      insider:
        "On the sell side, a family firm's owner hires an investment bank to prepare a book of financials and approach buyers; FlavorSum used Houlihan Lokey and Cascadia Capital as advisors for its sale. On the fund side, deal partners find targets, operating partners work with management on pricing, purchasing and plants, and a finance team manages debt. At the company, the controller spends a surprising share of a deal year answering diligence questions, and the owner decides which employees are told when.",
      fact: "Argos Climate Action, the fund behind the 1883 syrup group, aims to cut the carbon intensity of its portfolio companies by at least 7.5% each year.",
      trap: "Reading 'family-owned' on a label as 'no outside capital'. Torani still describes its third generation owners, yet it took a minority investor and set up an employee ownership plan in 2022.",
      deeper:
        "Why would a fund like flavor and ingredient firms? This is our inference, supported by the deals above. The market is fragmented, so small firms can be added to a platform. Revenue comes from repeat projects once a flavor is specified into a customer product, which makes cash flows steadier. Natural and clean label demand gives a growth story. And there are proven exits to strategic buyers and larger funds. The risk is the same set of features in reverse: bought at a high multiple and sold into a slowing market, a roll-up struggles. For family owners the options are to keep the business, sell to a strategic or a fund, sell a minority stake (Torani), set up an employee ownership plan (Torani), or merge: Firmenich, which called itself the world's largest privately owned fragrance and taste company and had been family-owned for 125 years, merged with DSM in 2023. Ask the owner which of these they would never do.",
      jots: ["Brand name is not the owner", "Three owner types, three horizons", "Funds buy platforms, then add-ons", "Families have more exit options"],
      terms: [
        ["Private equity", "Investment funds that buy companies, often with borrowed money, improve them and sell them later."],
        ["Add-on acquisition", "A small purchase made by a company a fund already owns, to grow the platform."],
        ["Minority investment", "Buying part of a company, without control."],
        ["ESOP", "An employee stock ownership plan that gives employees a share of company ownership."],
      ],
      refs: ["g-monin", "g-monin-pasco", "g-torani-satori", "g-kerry-davinci", "g-kerry-foodservice", "g-routin-argos", "g-flavorsum-riverside", "g-flavorsum-warburg", "g-adm-wild", "g-exponent-fsi", "g-dsm-firmenich", "g-amoretti-about"],
      check: {
        q: "A syrup brand's website says 'family company since 1925'. What does that tell you about who owns it today?",
        choices: ["The family owns all of it", "Very little: ownership has to be checked in filings or press releases", "A private equity fund controls it"],
        answer: 1,
        why: "A founding story is a brand claim. Torani's family owners took a minority outside investor in 2022. Another syrup brand, 1883, is held by a group that a fund invested in during 2024.",
      },
      ask: [
        "The owner says, 'We will never sell.' How does that change your work?",
        "It narrows the recommendations to growth, margin and resilience under family control, and it makes succession and key person risk central. Ask what 'never' covers: a full sale, a minority investor, or a merger. Torani and Firmenich show different paths that families have taken without losing their identity.",
      ],
    },
    {
      id: "g-five-forces",
      title: "Flavor is a good business because switching is hard, with pressure from big buyers and crop prices",
      concept: "Five forces",
      definition:
        "Michael Porter's five forces framework, restated in the Harvard Business Review in January 2008, says an industry's long run profit depends on five pressures: rivalry among existing firms, threat of new entrants, threat of substitutes, bargaining power of buyers and bargaining power of suppliers. Apply it to flavors. Buyers are big, especially global brands that bid out projects, but once a flavor is specified into a product, changing supplier means reformulating and re-testing the taste, which is costly and risky. Suppliers matter because natural ingredients are crops: Madagascar vanilla's average export price fell 40.2% in the fourth quarter of 2025 to US$38 a kilogram from US$63.6 a year earlier, according to the central bank. Substitution of flavor itself is weak, since no one can launch a drink without it, but substitution within it is real: a cheaper grade, a synthetic version, an in-house flavor team. New entrants face formula secrecy, food safety certification and the time it takes to be specified into customer products. Rivalry is a few large houses plus many small firms.",
      why: "The five forces explain why the industry earns good margins and where each firm is exposed. Givaudan reported an adjusted EBITDA margin of 24.3% in the first half of 2026 and 25.2% a year earlier. Smaller firms have less of the protection that produces such margins, so the same forces affect them differently.",
      example:
        "Buyer power flows down the chain. In September 2020 Walmart told suppliers that on-time, in-full delivery had to reach 98% from September 15, with a fine of 3% of the cost of goods when they missed; the report said suppliers were then meeting about a 70% completion rate. A food maker facing that pressure passes it to its ingredient suppliers as tighter lead times and bigger safety stocks. Supplier power looks like vanilla: one merchant reports Gourmet grade prices above US$600 a kilogram at the 2017 peak, against an average export price of US$38 in late 2025 by central bank data.",
      amoretti: [
        ["Inferred", "For a mid-size maker the buyer side is lopsided: a handful of larger accounts could carry a big share of sales while thousands of small buyers pay list price. This is a hypothesis to test with the customer file, not a known fact."],
        ["Company says", "Amoretti says its pistachio cream uses California pistachios and that it makes nut pastes, so its input costs depend on nut crops. Its plant is SQF certified, which is a food safety barrier that newcomers must also clear."],
      ],
      insider:
        "Buyers' procurement teams run formal bid events where several houses and mid-size suppliers submit samples against a brief. Inside the supplier, a key account manager decides which briefs to pursue and which to decline, because each costs lab time. Procurement at the flavor company watches commodity markets and brokers, signs contracts ahead of crops and sets safety stock. The product's formula is the supplier's asset: Givaudan names the unauthorized disclosure of formulas by employees or partners as a risk, which shows how central secrecy is.",
      fact: "Walmart's September 2020 memo asked suppliers to move from a reported 70% on-time, in-full rate to 98%, with a fine of 3% of the cost of goods.",
      trap: "Rating each force with adjectives instead of evidence, or applying one industry average to every firm. A global house and a nut paste maker sit in the same industry and face very different buyers.",
      deeper:
        "Three refinements. First, the forces describe an industry, but profit depends on position inside it: a firm can have weak buyers in a niche while the industry average is strong. Second, power shifts: a vanilla grower had power when prices were high in 2017 and almost none when stocks piled up. Third, forces interact: when a food maker passes retailer fines down, the supplier's contract terms matter more than the price. Ask for the evidence behind each rating: share of sales to the top five customers, how many suppliers qualify for the top three inputs, and how often customers actually switched in the last five years. Use the lab to feel how the read changes.",
      jots: ["Switching a flavor is costly", "Buyers big, suppliers volatile", "Rate with evidence, not adjectives", "Position beats industry average"],
      terms: [
        ["Five forces", "Porter's framework: rivalry, new entrants, substitutes, buyer power and supplier power."],
        ["Spec-in", "Being written into a customer's product specification so that switching supplier needs re-testing."],
        ["Switching cost", "The cost and risk a customer takes on by changing supplier."],
        ["Safety stock", "Extra inventory held in case of delays or demand spikes."],
      ],
      refs: ["g-porter", "g-vanilla-ecofin", "g-vanilla-manitra", "g-walmart-otif", "g-giv-h1-26", "g-giv-ir24", "g-amoretti-about", "g-amoretti-pr"],
      check: {
        q: "A student concludes that substitutes are a weak force for flavor houses because 'food always needs flavor'. What is missing?",
        choices: [
          "Nothing, flavor has no substitutes at all",
          "Substitution happens inside flavor: cheaper grades, synthetic versions, in-house teams and other suppliers",
          "Substitutes only matter for fragrance, not for flavor",
        ],
        answer: 1,
        why: "The category cannot be replaced, but a customer can swap grade, source or maker. The relevant substitutes are the next best way to get the same taste.",
      },
      ask: [
        "The client says its customers 'would never leave' because of its great flavors. How do you test that?",
        "Ask for the last ten customers lost and the last ten won, and why. Check how much of the product is specified in customer formulas and how long re-approval would take. If customers have left quickly over price, the switching barrier is weaker than the client believes.",
      ],
    },
    {
      id: "g-family-firm-play",
      title: "A mid-size family firm wins on breadth, speed, custom work and culinary credibility",
      concept: "How a smaller firm competes",
      definition:
        "A mid-size firm cannot match a big house on global research budgets or plants on six continents, so it competes where the big houses are weaker or uninterested. Six moves recur. Breadth in a niche: many products for one type of buyer, so one order covers the whole shopping list. Speed and small minimums: shipping and sampling for small customers that a global house treats as a low priority. Custom work: building a flavor or paste to a customer's own specification. Culinary credibility: being trusted by chefs and bakers because the product works in a real kitchen. A product niche where quality is visible, such as nut pastes. And direct to consumer sales, which give a brand relationship and margin that distributors take elsewhere. The giants are not ignoring this: Givaudan's 2025 report says local and regional customers play a vital role as a natural hedge, and its CEO said in July 2026 that its acquisition strategy aims to extend reach, especially in local and regional customers.",
      why: "This is the core strategic question for the case: not whether Amoretti can beat Givaudan, but which customers and needs it can serve better than anyone. Every recommendation in Chapter H comes back to it. If a firm's edge is speed and breadth, anything that slows the plant or thins the catalog needs a strong reason.",
      example:
        "Three syrup companies chose three paths. Monin stayed family-owned and, as reported in July 2026, planned a new production and distribution facility in Pasco County, Florida with more than US$100 million of investment, and Difford's Guide counted six production sites worldwide in 2023. Torani added a minority investor and an employee ownership plan in 2022, aiming to grow direct to consumer sales, distribution and new products. Da Vinci Gourmet went inside Kerry in 2003 and is sold through Kerry Foodservice. None is the obviously right choice; each trades independence, capital and reach differently.",
      amoretti: [
        ["Company says", "Amoretti says it offers over 3,500 products, runs 120,000 square feet of manufacturing in Oxnard, California, is SQF certified and sells to professionals and directly to consumers. It says customers using its ingredients have won world championships in pastry, confection and beverage."],
        ["Company says", "In a March 2025 paid press release, Amoretti said its Pistachio Cream contains over 56% roasted pistachios, against about 8% for most pistachio creams. This is a marketing claim and was not independently verified."],
        ["Inferred", "Breadth, speed on small orders and chef credibility are the strengths a firm of this kind can claim. Plant capacity, key person knowledge and regulatory load are the constraints, and Chapter H is about measuring which one binds."],
      ],
      insider:
        "The culinary or technical salesperson in this model is often a chef, not a salesperson: they bring a stand mixer to the customer's kitchen and make the product work in the customer's own recipe. The order desk and the planner are the other half of the pitch, because speed on small orders depends on how the plant schedules short runs. The owner usually holds the biggest relationships personally.",
      trap: "Trying to beat the big houses on price or global scale. A mid-size firm that copies the giants' research agenda buys cost without the benefit. Choose the three customer needs where the firm is truly better and defend only those.",
      deeper:
        "Where family firms struggle: capacity to fill a big order when a trend arrives, the cost of compliance (food safety audits, allergen controls and labeling) spread over fewer units, dependence on a few people who know the formulas, and thin finance functions. The giants' response matters too: Givaudan's own example in July 2026 was a majority stake in a regionally rooted fragrance house, and the flavor deals in lesson two follow the same logic, which both validates the model and removes independent competitors. Ask three questions: which three customer needs does the client serve better than the big houses, with evidence from lost and won business; which constraint binds first if demand doubled; and what happens to the formulas, the relationships and the plant if the owner steps back.",
      jots: ["Compete where giants are weak", "Chef credibility is a moat", "Capacity is the hidden constraint", "Giants now chase local customers"],
      terms: [
        ["Niche", "A narrow product or customer segment that a smaller firm can lead."],
        ["Minimum order quantity", "The smallest order a supplier will accept; lower minimums attract small buyers."],
        ["Direct to consumer (D2C)", "Selling to end consumers through the firm's own online store instead of through distributors or retailers."],
        ["SQF", "A global food safety certification scheme that many buyers require from suppliers."],
      ],
      refs: ["g-amoretti-about", "g-amoretti-pr", "g-giv-ir25", "g-giv-h1-26", "g-monin", "g-monin-pasco", "g-torani-satori", "g-kerry-davinci", "g-kerry-foodservice"],
      check: {
        q: "A family-owned ingredient maker wants to grow. Which strategy is most consistent with how mid-size firms win in this industry?",
        choices: [
          "Match the global houses on price to win their largest accounts",
          "Pick the customer needs where it is clearly better, such as small orders, custom work and chef credibility, and defend them",
          "Copy the big houses' global research budget at smaller scale",
        ],
        answer: 1,
        why: "Price and scale are where the giants are strongest. The defensible space is where breadth, speed, customization and credibility count more than size.",
      },
      ask: [
        "What would you want to know about Amoretti's customers before recommending a growth strategy?",
        "Revenue and margin by customer and channel, order size distribution, how much is custom or specified into customer formulas, and why customers left or joined in the last three years. That shows whether the strengths are real, how concentrated the book is, and which constraint binds first.",
      ],
    },
    {
      id: "g-trends-demand",
      title: "Four demand trends are visible in data: cold drinks, less sugar, plant-based milk and natural",
      concept: "Demand trends",
      definition:
        "A trend matters to a flavor business when it changes what is flavored, how much sugar is available to carry the flavor, or what customers will accept on a label. Four trends have measurable evidence. Cold coffee: US out-of-home spending on cold coffee reached about US$17.7 billion in 2023, against US$8.5 billion in 2016, per the research firm Technomic, and cold drinks were about 75% of Starbucks' beverage sales in its fiscal 2024 third quarter, up from 37% in 2013. Less sugar: the UK announced a soft drinks levy in 2016 and applied it from April 2018; sugar sold in soft drinks per person fell 30% between 2015 and 2018, mostly through reformulation. Plant-based milk: it is large but flat. Natural and clean label: Givaudan lists clean label among the growth drivers of the taste market.",
      why: "Trends decide which products a firm should extend and which it should quietly stop. Cold drinks and sugar-free options expand syrup use; sugar reduction creates demand for sweetness and masking systems; plant-based milk changes the base that flavor must work in.",
      example:
        "The cold coffee data in numbers: Technomic put out-of-home cold coffee spending at US$8.5 billion in 2016 and US$17.7 billion in 2023, and CNBC noted that syrups, toppings and cold foam are built into many popular cold drinks and that a large frozen mocha at Dunkin' or Dutch Bros can have more than 100 grams of sugar. That is the tension: demand for flavored cold drinks is up while pressure on sugar is up too. Torani says its range includes sugar-free flavors. On plant-based milk, US retail sales were US$2.7 billion in 2025 and 13% of retail milk dollars, but dollar sales fell 2% from 2024; Starbucks removed its US surcharge on plant milk on November 7, 2024.",
      amoretti: [
        ["Company says", "Amoretti sells premium flavoring syrups, beverage infusions and extracts, and says it serves craft beverage makers, bars and hotels. That places it in the cold drink and flavored beverage trend."],
        ["Inferred", "Without Amoretti's sales by product we cannot say how much of its revenue rides on cold drinks, sugar-free items or plant-based bases. Ask for sales by line and year."],
      ],
      insider:
        "The marketing manager and the culinary salesperson watch trend reports and menu launches at chains, then ask the flavorist to build a matching syrup or extract. The regulatory specialist checks claims such as sugar free or no artificial flavors before launch. The planner then has to decide whether a new sugar-free syrup, which may need different sweeteners and a different filling run, is worth a place on the schedule.",
      trap: "Treating all four trends as equally proven. Cold coffee and sugar reduction have strong data. Plant-based milk is a plateau with a large base. 'Natural' is a direction named by suppliers, with weaker public numbers.",
      deeper:
        "Evidence grades. Strong: cold drinks (spending data and a chain's own sales mix) and sugar reduction under a levy (a study of actual sales, though a levy is a policy shock that may not repeat elsewhere). Mixed: plant-based milk, which has share but flat to falling dollars in the US data cited. Directional: natural and clean label. Frutarom said in 2018 that over 75% of its sales were natural products, and in July 2026 Givaudan's CEO said its pipeline for natural colors was strengthening with the 'MAHA movement', the US Make America Healthy Again agenda. That is supplier testimony, not a market measurement. A consultant asks which trend the client's sales data already show, in which products, and which is merely in the client's pipeline of ideas.",
      jots: ["Cold drinks keep growing", "Sugar rules push reformulation", "Plant milk is large but flat", "Natural is direction, not data"],
      terms: [
        ["Reformulation", "Changing a product's recipe, for example to reduce sugar, while keeping the taste."],
        ["Clean label", "A marketing term for short, familiar ingredient lists; it has no single legal definition."],
        ["Sugar-free syrup", "A flavored syrup sweetened without sugar, usually with sugar substitutes."],
        ["Masking", "Using ingredients that hide unwanted tastes, such as bitterness or off notes."],
      ],
      refs: ["g-cnbc-cold", "g-uk-sdil", "g-plant-milk", "g-starbucks-surcharge", "g-giv-ir24", "g-giv-h1-26", "g-iff-frutarom", "g-torani-satori", "g-amoretti-about"],
      check: {
        q: "Which statement about plant-based milk in the US retail data is supported?",
        choices: [
          "It is shrinking toward irrelevance",
          "It holds about 13% of retail milk dollars, but its dollar sales fell in the latest figures",
          "It is growing at double digit rates every year",
        ],
        answer: 1,
        why: "2025 retail sales were US$2.7 billion and 13% of milk dollars, with a 2% dollar decline from 2024. It is a large category that stopped growing, not a vanished one.",
      },
      ask: [
        "The client says sugar-free syrups are the future. What do you ask?",
        "Ask for sugar-free sales by quarter for three years, the margin of those SKUs against regular ones, and how many sugar-free flavors the plant can run without extra changeovers. A trend in the market only helps if the product earns its place in the plant.",
      ],
    },
    {
      id: "g-trends-shocks",
      title: "Tariffs, AI and GLP-1 drugs are real, but their effects on flavor demand are less proven",
      concept: "Shocks and evidence",
      predict: {
        q: "A Cornell University and Numerator study of US shoppers tracked households after someone started a GLP-1 weight-loss drug. By about how much did their grocery spending fall within six months?",
        choices: ["About 1%", "About 6%", "About 20%"],
        answer: 1,
        why: "The study reported about 6% overall, with larger drops in savory snacks (about 11%), chips, baked goods and cookies. The effect is real but far from a collapse.",
      },
      definition:
        "Three developments dominate the headlines. Tariffs: in April 2025 the US announced a 47% reciprocal tariff rate on Madagascar, a leading vanilla producer, and on November 14, 2025 an order exempted coffee, tea, cocoa and spices from the reciprocal tariffs. Later, Givaudan said after a Supreme Court decision it had started to receive partial refunds of tariffs it paid, and would pass them back to customers. AI: Symrise and IBM unveiled Philyra for fragrance in 2018, and McCormick and IBM announced in February 2019 a collaboration to use AI in flavor development. GLP-1 drugs: weight-loss and diabetes medicines that suppress appetite, which food companies fear will cut snacking. The common thread: each is real, none has yet been measured on flavor sales.",
      why: "Tariffs change input costs and contract clauses immediately. AI and GLP-1 are plausible long run forces, but acting on them as certainties would be a mistake. A consultant separates what is observed, what is claimed by interested parties and what is a forecast.",
      example:
        "GLP-1 evidence by level. Observed: the Cornell and Numerator study (reported by Food Dive in January 2025) found households with a GLP-1 user cut grocery spending by about 6% within six months, nearly 9% for households earning over US$125,000, and savory snacks by about 11%. Company opinion: Givaudan's CEO said in July 2026 'GLP-1 is positive', because sugar, salt and fat reduction create demand for taste and masking technology. IFF says GLP-1 drugs alter taste perception and that it is building bitter-masking and mouthfeel systems. Not yet shown: any effect on a flavor house's revenue by category. Givaudan's Taste & Wellbeing sales grew just 0.5% like for like in the first half of 2026, and on the call management described North American consumers as selective, especially at lower incomes.",
      amoretti: [
        ["Inferred", "Amoretti's exposure is indirect. A tariff on vanilla or nuts changes its costs, and fewer snacks and desserts would reduce what bakers and chocolatiers buy. Both are hypotheses until tested against its own sales and cost data."],
        ["Company says", "Amoretti sells to bakeries, ice creameries and chocolatiers, a customer base tied to indulgent products."],
      ],
      insider:
        "Procurement and the controller own tariffs: they review which inputs cross the border, which contract clauses let costs be passed on and how long inventory covers a cost shock. R&D and marketing own AI and GLP-1 questions, and their question is practical: can a flavorist use a prediction tool to shorten the first draft, and which customers are asking for reduced sugar or protein-masking briefs.",
      fact: "Madagascar's average vanilla export price fell 40.2% in the fourth quarter of 2025 to US$38 a kilogram, per the country's central bank.",
      trap: "Writing the strategy slide around one dramatic headline. AI claims come from the companies selling or using the tools, and GLP-1 spending data covers six months of grocery receipts, not flavor sales.",
      deeper:
        "Evidence ladder for each. Tariffs: documented policy dates and company statements, but the rules changed several times in 2025 and 2026, so the right action is a pass-through clause and a scenario range rather than a forecast. AI: the evidence is announcements and vendor claims; IBM said its system helped McCormick find flavor combinations up to three times faster, and no independent measure of how many flavors are made this way is public in the sources reviewed. Givaudan's CEO listed investing in data, digital and AI capabilities among priorities. In practice a flavorist still tastes and approves. GLP-1: one study, a short window and a population who chose to take the drug, so the six month effect may not hold at full scale. What to ask the client: which customers have already asked for a brief tied to any of the three, and what share of revenue sits in categories the study shows fall most, such as snacks and baked goods.",
      jots: ["Separate observed, claimed, forecast", "Tariff rules changed repeatedly", "AI shortens drafts, not tasting", "GLP-1 data is early"],
      terms: [
        ["Tariff", "A tax on imported goods, charged at the border."],
        ["Pass-through clause", "A contract term that lets a supplier raise prices when its costs rise, or lower them when costs fall."],
        ["GLP-1", "A class of drugs, including semaglutide, used for diabetes and weight loss, which reduce appetite."],
        ["Like for like", "Sales growth excluding currency effects and acquisitions."],
      ],
      refs: ["g-tariffs-madagascar", "g-tariffs-exemption", "g-giv-h1-26", "g-glp1-cornell", "g-iff-glp1", "g-symrise-philyra", "g-mccormick-ibm", "g-vanilla-ecofin", "g-amoretti-about"],
      check: {
        q: "Which claim about GLP-1 drugs and flavor demand is best supported by the evidence reviewed?",
        choices: [
          "Flavor houses are already losing about 6% of their revenue",
          "Grocery spending of households with a user fell about 6% within six months in one study, and the effect on flavor revenue is not yet measured",
          "Flavor demand will rise because the drugs make food taste better",
        ],
        answer: 1,
        why: "The 6% is grocery spending in a study of households, not flavor house revenue, and the Givaudan optimism is a management view.",
      },
      ask: [
        "The client's CEO wants an AI flavor-creation project because a competitor announced one. What do you ask?",
        "Ask what decision it would speed up, what data the client owns that a tool could learn from, and what it would cost compared with the lab hours saved. Without a formula database that is clean and large, the first investment is the data, not the model.",
      ],
    },
  ],
  labs: [ownership, fiveForces],
  sources: {
    "g-ial-rm": [
      "Research and Markets · A Global Overview of the Flavours and Fragrances Market (2022 edition, 2021 base year)",
      "Total flavor and fragrance market US$33.8bn in 2021, flavours about 57%, top four compound sales about 55% of the global market, beverages 33% of flavor demand, citrus 20% and vanilla 14% of tonalities, 4.4% a year forecast.",
      "https://www.prnewswire.com/news-releases/global-flavours-and-fragrances-market-study-and-forecast-2022-2026-leading-players-are-givaudan-iff-firmenich-and-symrise-301683689.html",
    ],
    "g-giv-ir24": [
      "Givaudan · 2024 Integrated Report",
      "Combined market size of about CHF 42bn, 2024 sales CHF 7,412m, 42% global and 58% local and regional customers, clean label named as a growth driver, formula disclosure named as a risk.",
      "https://www.givaudan.com/files/giv-2024-integrated-report.pdf",
    ],
    "g-giv-ir25": [
      "Givaudan · 2025 Integrated Report",
      "Combined market size of about CHF 66bn, 41% global and 59% local and regional customers, local and regional customers as a natural hedge.",
      "https://www.givaudan.com/sites/givaudanweb.int/files/2026-01/giv-2025-integrated-report.pdf",
    ],
    "g-iff-fy24": [
      "IFF · Fourth quarter and full year 2024 results",
      "IFF reported 2024 net sales of US$11.48bn.",
      "https://ir.iff.com/news-releases/news-release-details/iff-reports-fourth-quarter-and-full-year-2024-results",
    ],
    "g-kerry-fy24": [
      "ESM Magazine · Kerry Group reports marginal revenue decline in FY 2024",
      "Kerry's Taste & Nutrition division reported revenue of €6.9bn in 2024.",
      "https://www.esmmagazine.com/a-brands/kerry-group-reports-marginal-revenue-decline-in-fy-2024-282851",
    ],
    "g-iff-frutarom": [
      "IFF and Frutarom · IFF to combine with Frutarom (May 7, 2018)",
      "US$7.1bn price, 20.3x expected EBITDA, US$145m run-rate savings, 70,000 products, 30,000 customers, about 70% of sales to small and mid-sized customers and private label, over 75% natural.",
      "https://www.globenewswire.com/news-release/2018/05/07/1497210/31285/en/iff-to-combine-with-frutarom-to-create-a-global-leader-in-taste-scent-and-nutrition.html",
    ],
    "g-iff-frutarom-close": [
      "Cleary Gottlieb · IFF in US$7.1 billion acquisition of Frutarom",
      "Announced May 7, 2018 and completed October 4, 2018.",
      "https://www.clearygottlieb.com/news-and-insights/news-listing/international-flavors-fragrances-in-7-1-billion-acquisition-of-frutarom-industries",
    ],
    "g-iff-nb": [
      "IFF · IFF to complete merger with DuPont's Nutrition & Biosciences business (February 1, 2021)",
      "Reverse Morris Trust, announced December 15, 2019, US$7.3bn cash to DuPont, 55.4% to DuPont shareholders, 2020 pro forma revenue over US$11bn.",
      "https://ir.iff.com/news-releases/news-release-details/iff-complete-merger-duponts-nutrition-biosciences-business",
    ],
    "g-giv-naturex": [
      "Givaudan · Givaudan completes the acquisition and delisting of Naturex (September 19, 2018)",
      "Acquisition and delisting of Naturex completed on September 19, 2018.",
      "https://www.givaudan.com/files/giv-2018-naturex-acquisition-and-delisting-enpdf",
    ],
    "g-giv-naturex-offer": [
      "FashionNetwork · Givaudan launches 1.3 billion euro bid for France's Naturex (March 2018)",
      "Reuters, March 26, 2018: a 40.6% stake for €522m at €135 a share, then a mandatory cash offer for the rest at the same price; about €1.3bn in total.",
      "https://ww.fashionnetwork.com/news/Givaudan-launches-1-3-billion-euro-bid-for-france-s-naturex,961884.html",
    ],
    "g-symrise-adf": [
      "Perfumer & Flavorist · Symrise successfully closes acquisition of ADF/IDF (November 6, 2019)",
      "Announced January 31, 2019, valued at US$900m, a US meat and egg based protein and natural ingredient specialist.",
      "https://www.perfumerflavorist.com/home/news/21883725/symrise-9280-symrise-successfully-closes-acquisition-of-adf-idf",
    ],
    "g-symrise-ar19": [
      "Symrise · Annual Report 2019",
      "Symrise acquired the ADF/IDF group, headquartered in Springfield, Missouri, on November 1, 2019.",
      "https://www.annualreports.com/HostedData/AnnualReportArchive/s/symrise-ag_2019.pdf",
    ],
    "g-mccormick-fona": [
      "Food Business News · McCormick acquires FONA International for $710 million",
      "US$710m cash, December 30, 2020; FONA projected US$114m of 2020 sales.",
      "https://www.foodbusinessnews.net/articles/17584-mccormick-co-acquires-fona-international-for-710-million",
    ],
    "g-dsm-firmenich": [
      "dsm-firmenich · Firmenich completes merger of equals with DSM (May 9, 2023)",
      "Merger completed May 2023 (annual report says effective May 8); Firmenich described as the world's largest privately owned fragrance and taste company, family-owned for 125 years.",
      "https://our-company.dsm-firmenich.com/en/our-company/news/press-releases/legacy-archive/firmenich/firmenich-completes-merger-equals-dsm.html",
    ],
    "g-dsm-announce": [
      "DSM · dsm-firmenich investor page",
      "DSM and Firmenich announced their intention to merge on 31 May 2022.",
      "https://www.dsm.com/corporate/investors/dsm-firmenich.html",
    ],
    "g-adm-wild": [
      "ADM · ADM expands food-ingredient offering with acquisition of WILD Flavors (July 7, 2014)",
      "About €2.3bn enterprise value, bought from Dr Hans-Peter Wild and KKR-affiliated funds.",
      "https://www.adm.com/en-us/news/news-releases/2014/7/adm-expands-food-ingredient-offering-with-acquisition-of-wild-flavors",
    ],
    "g-kerry-davinci": [
      "Just Food · Kerry acquires Da Vinci Gourmet and Crystals International (October 13, 2003)",
      "US$62m for both; Stearns and Lehman bought in 2002; DaVinci Gourmet described as a Seattle maker of flavored syrups and sauces.",
      "https://www.just-food.com/news/ireland-usa-kerry-acquires-da-vinci-gourmet-and-crystals-international",
    ],
    "g-kerry-foodservice": [
      "Kerry Foodservice · DaVinci Gourmet Classic Banana Syrup product page",
      "DaVinci Gourmet syrups are still sold through Kerry Foodservice.",
      "https://eu.kerryfoodservice.com/products/davinci-gourmet-classic-banana-syrup-20393697",
    ],
    "g-exponent-fsi": [
      "Food Business News · Private equity firm to acquire IFF specialty flavor, aroma business (February 21, 2023)",
      "Exponent agreed to buy IFF's Flavor Specialty Ingredients unit for US$220m, a unit with over US$100m of revenue.",
      "https://www.foodbusinessnews.net/articles/23255-private-equity-firm-to-acquire-iff-specialty-flavor-aroma-business",
    ],
    "g-monin": [
      "Difford's Guide · Monin history",
      "Founded 1912 in Bourges; owned and run by Olivier Monin, the founder's grandson (2023); six production sites.",
      "https://www.diffordsguide.com/producer/1159/monin/history",
    ],
    "g-monin-pasco": [
      "Business Observer · French food and beverage firm to invest $100M in Pasco facility (July 14, 2026)",
      "Monin described as family-owned for three generations; planned production and distribution facility in Pasco County, Florida with more than US$100m of investment.",
      "https://www.businessobserverfl.com/news/2026/jul/14/french-food-company-invest-pasco-facility",
    ],
    "g-torani-satori": [
      "Satori Capital and Torani · Announce investment (January 18, 2022)",
      "Minority investment, employee stock ownership plan, third generation family owners, sugar-free and Puremade flavors.",
      "https://markets.financialcontent.com/stocks/article/bizwire-2022-1-18-torani-and-satori-capital-announce-investment-to-accelerate-growth-innovation-and-impact",
    ],
    "g-routin-argos": [
      "Argos Wityu and SWEN Capital Partners · Co-investment in Groupe Routin (October 16, 2024)",
      "Argos Climate Action fund with SWEN co-investment in Groupe Routin (1883, Eyguebelle, Cappuccine, Artonic); 7.5% annual carbon intensity target.",
      "https://argos.fund/wp-content/uploads/2024/10/24-10-16-argos-routin-swen-en.pdf",
    ],
    "g-flavorsum-riverside": [
      "citybiz · National Flavors, B&D Flavours, and GSB Flavor Creators unite as FlavorSum (April 13, 2021)",
      "The three companies joined the Riverside Flavor Platform in 2020 and unified as FlavorSum in April 2021.",
      "https://www.citybiz.co/article/40954/national-flavors-bd-flavours-and-gsb-flavor-creators-unite-as-flavorsum/",
    ],
    "g-flavorsum-warburg": [
      "Warburg Pincus · Agreement to acquire FlavorSum (July 28, 2025)",
      "Sale from Riverside, four add-on acquisitions, terms undisclosed, plan to pursue add-ons.",
      "https://warburgpincus.com/2025/07/28/warburg-pincus-announces-agreement-to-acquire-flavorsum",
    ],
    "g-porter": [
      "Harvard Business Review · The Five Competitive Forces That Shape Strategy (Porter, January 2008)",
      "The five forces framework used in this chapter.",
      "https://hbr.org/2008/01/the-five-competitive-forces-that-shape-strategy",
    ],
    "g-vanilla-ecofin": [
      "Ecofin Agency · Madagascar's vanilla buyback plan may fail to solve oversupply crisis",
      "Average export price fell 40.2% in Q4 2025 to US$38/kg from US$63.6/kg, citing the Central Bank of Madagascar.",
      "https://www.ecofinagency.com/news-agriculture/2306-56699-madagascar-s-vanilla-buyback-plan-may-fail-to-solve-oversupply-crisis-exporters-say",
    ],
    "g-vanilla-manitra": [
      "Comptoir Manitra · The Madagascar vanilla market in 2025/2026",
      "A vanilla merchant's report that Gourmet grade passed US$600 a kilogram in 2017, and of later oversupply. Merchant source, treat as indicative.",
      "https://comptoirmanitra.com/en/blogs/le-guide-de-la-vanille-de-madagascar/marche-de-la-vanille-a-madagascar-en-2025-2026-ce-qui-influence-les-prix",
    ],
    "g-walmart-otif": [
      "Talk Business & Politics · Walmart demands all suppliers comply with 98% on-time in-full shipment rule (September 3, 2020)",
      "98% on-time in-full requirement from September 15, 2020, fine of 3% of cost of goods.",
      "https://talkbusiness.net/2020/09/walmart-demands-all-suppliers-comply-with-98-on-time-in-full-shipment-rule",
    ],
    "g-giv-h1-26": [
      "Investing.com · Givaudan H1 2026 earnings call transcript (July 23, 2026)",
      "24.3% adjusted EBITDA margin, tariff refunds to be passed back, GLP-1 seen as an opportunity, local and regional acquisition strategy, natural colors and MAHA, Taste & Wellbeing +0.5% like for like.",
      "https://ng.investing.com/news/transcripts/earnings-call-transcript-givaudan-h1-2026-sales-rise-but-profit-and-cash-flow-soften-93CH-2613259",
    ],
    "g-cnbc-cold": [
      "CNBC · Cold coffee grows more popular in the U.S. (November 15, 2024)",
      "US$17.7bn out-of-home cold coffee in 2023 vs US$8.5bn in 2016 (Technomic); cold drinks about 75% of Starbucks beverage sales in fiscal Q3 2024 vs 37% in 2013.",
      "https://www.cnbc.com/2024/11/15/cold-coffee-grows-more-popular-in-the-us.html",
    ],
    "g-uk-sdil": [
      "PubMed Central · Reductions in sugar sales from soft drinks in the UK from 2015 to 2018",
      "Sugar sold from soft drinks per person per day fell 30% from 2015 to 2018 (total tonnes fell 29%), mostly through reformulation; six of the top ten companies reformulated or removed over half of their levy-eligible products.",
      "https://pmc.ncbi.nlm.nih.gov/articles/PMC6956503",
    ],
    "g-plant-milk": [
      "Food Business News · Plant-based sales in the US continue to slide",
      "Plant-based milk US$2.7bn in 2025, 13% of retail milk dollars, dollar sales down 2% from 2024.",
      "https://www.foodbusinessnews.net/articles/30327-plant-based-sales-in-the-us-continue-to-slide",
    ],
    "g-starbucks-surcharge": [
      "Green Queen · Starbucks scraps dairy-free milk surcharge",
      "Starbucks removed the non-dairy milk surcharge in the US and Canada from November 7, 2024.",
      "https://www.greenqueen.com.hk/starbucks-non-dairy-free-milk-surcharge-plant-based-oat-almond-coffee",
    ],
    "g-tariffs-madagascar": [
      "TheJournal.ie · What Trump's order means for vanilla prices, after Madagascar gets hit with 47% tariff (April 2025)",
      "April 2025 announcement of a 47% US tariff rate on Madagascar.",
      "https://www.thejournal.ie/trump-tariffs-vanilla-prices-6669160-Apr2025",
    ],
    "g-tariffs-exemption": [
      "Thompson Hine SmarTrade · Executive order exempting various agricultural products from the reciprocal tariff regime (November 2025)",
      "November 14, 2025 order exempting coffee, tea, cocoa, spices and other products not grown in sufficient quantity in the US.",
      "https://www.thompsonhinesmartrade.com/2025/11/president-trump-issues-executive-order-exempting-various-agricultural-products-from-the-reciprocal-tariff-regime",
    ],
    "g-glp1-cornell": [
      "Food Dive · GLP-1 drug use cuts grocery spending by 6%, study finds (January 2, 2025)",
      "Cornell University and Numerator: about 6% lower grocery spending within six months, nearly 9% for higher-income households, savory snacks down 11%.",
      "https://www.fooddive.com/news/glp-1-drug-use-cuts-grocery-spending-by-6-study-finds/736313",
    ],
    "g-iff-glp1": [
      "IFF · How GLP-1 medications are rewiring taste palates",
      "IFF's view that GLP-1 medications alter taste perception and its work on bitter masking and mouthfeel. Company source.",
      "https://www.iff.com/media/stories/how-glp-1-medications-are-rewiring-taste-palates-and-what-it-means-for-fb-innovation",
    ],
    "g-symrise-philyra": [
      "WWD · IBM and Symrise create fragrance with artificial intelligence",
      "Symrise and IBM unveiled the Philyra AI system for fragrance in 2018.",
      "https://wwd.com/beauty-industry-news/beauty-features/ibm-and-symrise-create-fragrance-with-artificial-intelligence-1202890491",
    ],
    "g-mccormick-ibm": [
      "VentureBeat · IBM and McCormick blend new seasonings with AI (February 4, 2019)",
      "February 2019 collaboration; IBM's claim that its system helped McCormick find flavor combinations up to three times faster.",
      "https://venturebeat.com/business/ibm-and-mccormick-stir-new-spice-blends-with-ai",
    ],
    "g-amoretti-about": [
      "Amoretti · About us",
      "Company says: family-owned since 1989, Oxnard, over 3,500 products, 120,000 sq ft, SQF certified, next generation in the plant, customers include bakeries and direct consumers.",
      "https://amoretti.com/pages/about-us",
    ],
    "g-amoretti-pr": [
      "Amoretti · Pistachio Cream press release (March 27, 2025, paid release)",
      "Company says: over 56% roasted pistachios, California pistachios, SQF-certified facility. Paid marketing release.",
      "https://finance.yahoo.com/news/dubai-chocolate-pistachio-craze-sweeps-214000759.html",
    ],
  },
};
