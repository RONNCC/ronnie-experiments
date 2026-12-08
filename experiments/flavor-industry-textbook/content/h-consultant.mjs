import lab from "../labs/h-consultant.mjs";

export default {
  id: "H",
  slug: "consultant",
  title: "Two weeks is enough to find where the money leaks, if you start with data and the floor",
  topic: "Diagnosis",
  intro:
    "Chapter G showed the shape of the industry. This chapter puts you in the seat of the consultant who has two weeks to diagnose a company like Amoretti. You will learn which data to ask for, how to turn it into a KPI tree, which value levers usually matter, how to size the long tail of products, how to listen on the plant floor and to a family owner, and how to turn findings into a recommendation. All case numbers here are Illustrative. They are not Amoretti's data: Amoretti is private and has not published its revenue, margins or sales by product.",
  lessons: [
    {
      id: "h-data-request",
      title: "Send a data request on day one: ten extracts show where the money is before anyone is interviewed",
      concept: "Data request",
      definition:
        "A diagnostic starts with a written data request, because data takes the longest to arrive. For a manufacturer like Amoretti the core ten are: (1) sales by SKU, customer, channel and month for two to three years, with units, gross and net revenue; (2) price lists, discount and rebate terms and customer contracts; (3) bills of materials and standard costs by SKU; (4) actual materials, labor and overhead cost by month; (5) production runs with batch sizes, line, hours and changeovers; (6) plant capacity and downtime logs; (7) scrap, rework and yield; (8) delivery performance, such as on time and in full (OTIF), by customer; (9) inventory with age by item, plus open purchase orders; (10) new product launches with dates and sales since. Add the org chart, the budget and a list of the reports the ERP produces. Ask for native files, not summaries, and note which numbers come out of a system and which from spreadsheets kept by hand.",
      why: "Interviews tell you what people believe, and data tells you what happened. The gaps between the two are your first findings. The request also tests the company: how long it takes to produce sales by SKU, and whether two reports agree, is itself a diagnosis of its systems.",
      example:
        "Illustrative, not Amoretti: Company X, an invented ingredient maker, sends sales by customer within a day but needs nine days to produce sales by SKU, because item data lives in a different system. When the two files arrive, their totals differ by 2.1%. The consultant's first note says revenue by SKU cannot be trusted yet, so any long tail analysis waits for a reconciled file, and asks the controller to name who owns the reconciliation. Note what was learned before a single interview: the company has two versions of its own sales.",
      amoretti: [
        ["Company says", "Amoretti says it offers over 3,500 products across nut pastes, extracts, syrups, purées and more, so a SKU file for it would be large."],
        ["Inferred", "With a catalog that size and several channels (professional customers, distributors, direct to consumers), sales by SKU by customer by channel is the most important file and probably the hardest to assemble."],
        ["Illustrative", "Illustrative: the nine day delay and the 2.1% gap in the example are invented to show the method. They are not drawn from Amoretti."],
      ],
      insider:
        "Different people own different pieces. The controller holds financials and costs. Customer service and the ERP administrator can export orders. The planner holds schedules and inventory. QA holds scrap, holds and complaints. The warehouse holds counts. In a small firm one person exports from the ERP (SAP, NetSuite or Infor are common) into Excel and everything depends on that person. A good consultant agrees a named owner and a date for each extract on day one, and holds a short call to agree on definitions, such as whether OTIF is counted by order, by line or by case.",
      trap: "Asking for everything. A sixty item request buries the ten extracts that matter and burns two weeks of the company's time. Ask for the core ten with an owner and a date each, and add after reading them.",
      deeper:
        "Run quality checks before analysis. Do totals reconcile to the financial statements within a stated tolerance? Does every SKU in sales exist in the item master? Are units of measure consistent, for instance a syrup sold by the bottle, the case or the liter? Are returns and credits netted? Are customers grouped to a parent, so a chain's forty stores count as one buyer? Keep a data log with file, owner, date received and known issues. Check how old the standard costs are: Madagascar's average vanilla export price fell 40.2% in one quarter (Q4 2025, central bank data cited by Ecofin), so a standard cost set a year ago can be wrong by more than the margin. In family firms, cost knowledge is often either excellent in the owner's head or stale in the system.",
      jots: ["Send the request on day one", "Ask for native files", "One named owner per extract", "Reconcile before you analyze"],
      terms: [
        ["SKU", "Stock keeping unit: one distinct product in one size or pack that is sold and tracked."],
        ["Bill of materials (BOM)", "The list of ingredients and packaging, with quantities, that go into one unit of a product."],
        ["OTIF", "On time, in full: the share of orders delivered on the promised date and in the complete quantity."],
        ["ERP", "Enterprise resource planning software that holds orders, inventory, purchasing and accounting."],
        ["Standard cost", "The planned cost of one unit, used to value inventory and set prices until it is updated."],
      ],
      refs: ["h-ecofin-vanilla", "h-amoretti-about"],
      check: {
        q: "The company sends a one page summary of sales by channel instead of the sales file. What do you do?",
        choices: [
          "Use the summary, because someone already checked it",
          "Ask again for the file by SKU, customer and month, and reconcile the summary to it",
          "Skip the data and rely on interviews",
        ],
        answer: 1,
        why: "A summary hides exactly the detail a diagnosis needs, and its definitions are unknown. Reconciling it to the underlying file also tells you how reliable the company's numbers are.",
      },
      ask: [
        "What do you ask the controller on day one?",
        "Ask for the monthly sales file by SKU, customer and channel, the standard cost file with its last update date, and a named person who can answer definition questions. Then ask which report the owner uses each week, because that number is the one the company really manages by.",
      ],
    },
    {
      id: "h-kpi-tree",
      title: "Every problem sits on one branch of a KPI tree: volume, price, mix, cost, service or capital",
      concept: "KPI tree",
      predict: {
        q: "A filling line has availability 90%, performance 90% and quality 95%. What is its OEE, overall equipment effectiveness?",
        choices: ["About 92%", "About 77%", "About 85%"],
        answer: 1,
        why: "OEE multiplies the three: 0.90 × 0.90 × 0.95 is about 0.77. It is a product, not an average, so small losses in each stack up. The commonly cited world class benchmark of 85% is 90% × 95% × 99%.",
      },
      definition:
        "A KPI tree breaks the result into drivers so a symptom can be traced to its cause. Revenue is units times average net price, and a change in revenue splits into volume, price and mix, where mix is the shift between higher and lower priced or margin products. Gross margin is revenue minus cost of goods: materials, labor, overhead and scrap. A gross margin bridge walks from last year's margin dollars to this year's through volume, price, mix, material cost, conversion cost and scrap. Service is OTIF. Plant health is OEE, which multiplies availability, performance and quality, and changeover hours. Capital is inventory days: inventory divided by daily cost of goods. Risk is customer concentration: the share of revenue from the top five or ten customers. Growth is new product vitality: the share of revenue from products launched in the last three or five years.",
      why: "A tree stops a team from arguing about everything at once. When revenue is up and margin is flat, the bridge shows whether price failed to cover costs, mix moved the wrong way, or scrap rose. Each answer points to a different owner and a different fix.",
      example:
        "Illustrative, not Amoretti: Company X grew revenue from US$44.0 million to US$48.0 million, up 9.1%, but gross margin went from 38% (US$16.72 million) to 36% (US$17.28 million): only US$0.56 million more margin on US$4.0 million more sales. The bridge: volume +1.90, price +0.95, mix −0.55, material costs −1.70, scrap −0.04 (all in US$ million). Price recovered 56% of the material cost increase (0.95 of 1.70), and the product mix tilted toward lower margin items. That is two specific questions, about pass-through and about mix, not a general 'costs are up'.",
      amoretti: [
        ["Inferred", "Amoretti's revenue, margins and capacity are not public, so the tree is a list of numbers to request, not a set of facts about it."],
        ["Company says", "Amoretti says its rebuilt SQF certified facility raised production capacity by 50 times or more. Capacity on paper says nothing about utilization, so the OEE and hours run per line are the numbers to ask for."],
        ["Illustrative", "Illustrative: the bridge above is invented to show how the tree is used."],
      ],
      insider:
        "Each branch has an owner. The controller owns the margin bridge. The planner owns OTIF and inventory days. The plant manager owns OEE, scrap and changeover hours. The R&D manager owns vitality. The key account manager owns concentration and price realization. Part of a diagnostic is discovering that two owners define the same KPI differently: for example, 'OTIF' counted by order versus by line can differ by many points.",
      fact: "3M tracks the percentage of revenue from recently launched products in a measure it calls the New Product Vitality Index; companies usually count products from the last three or five years.",
      trap: "Quoting a KPI without its definition. 'OTIF 96%' by order is not 'OTIF 96%' by line or by case, and 'OEE 85%' is a goal tied to one definition of availability, performance and quality.",
      deeper:
        "Mix is where tidy bridges break. Revenue up and margin dollars flat usually means price failed to follow cost, or growth came from lower margin lines. Inventory days can look healthy overall while old, slow SKUs hide in the total, so ask for aging by item. Customer concentration needs a floor: a customer with 20% of sales and below average margin is more dangerous than the number alone shows. Vitality is high by design in a custom flavor business, so ask the harder question: how many launches reach a second order? The 85% benchmark is associated with Seiichi Nakajima's total productive maintenance and is quoted for discrete manufacturing; the same guide gives about 90% for process industries and about 70% for pharma, so it is not universal. A plant with thousands of SKUs and constant changeovers should expect lower availability (our inference), and the useful comparison is its own line over time.",
      jots: ["Revenue splits into volume, price, mix", "Margin bridge names the leak", "OEE multiplies, never averages", "Define each KPI in writing"],
      terms: [
        ["OEE", "Overall equipment effectiveness: availability times performance times quality, a measure of how much of planned time produces good product."],
        ["Gross margin bridge", "A chart that walks from one period's gross margin dollars to another's through price, volume, mix and cost changes."],
        ["Price volume mix", "The three ways revenue changes: more units, a higher price, or a shift toward different products."],
        ["Inventory days", "Inventory value divided by cost of goods per day: how long stock would last."],
        ["Customer concentration", "The share of revenue that comes from the largest few customers."],
        ["New product vitality", "The share of revenue from products launched in a recent window, usually three to five years."],
      ],
      refs: ["h-oee", "h-npvi", "h-wellspring", "h-amoretti-about"],
      check: {
        q: "Revenue grew 9% and gross margin dollars grew 3%. What is the most useful first question?",
        choices: [
          "Which branch of the bridge moved: price, volume, mix, material cost or scrap?",
          "Which salesperson sold the most?",
          "Is the company growing fast enough?",
        ],
        answer: 0,
        why: "A bridge turns a vague gap into named causes, each with a different owner. Rankings of salespeople or growth targets do not explain where the margin went.",
      },
      ask: [
        "The plant manager says 'we run at 85% OEE, which is world class.' How do you respond?",
        "Ask how it is defined: which hours count as planned time, whether changeovers and cleaning count as downtime, and whether it is measured on the filler or the whole line. Then compare the same line over twelve months. An 85% under a generous definition is less informative than a 65% under a strict one that is improving.",
      ],
    },
    {
      id: "h-value-levers",
      title: "Six levers explain most improvement, and price and purchasing usually move faster than plants and portfolios",
      concept: "Value levers",
      definition:
        "Six levers recur in manufacturers like Amoretti. Price realization and pass-through: collect list price, trim discounts and rebates, and write contract terms that pass cost changes to customers. Procurement and hedging: buy better, qualify a second source, and contract ahead of crops. Plant performance: raise OEE, schedule runs to cut changeovers, and reduce scrap. Shigeo Shingo's SMED method, developed at Toyota in the 1950s and 1960s, separates changeover steps that need the machine stopped from those that can be done while it runs. SKU and customer rationalization: manage the long tail. Channel strategy: foodservice, retail, direct to consumer and industrial customers differ in margin and in cost to serve. Innovation pipeline: launches that reach a reorder, not just a sample. Rank levers by size, speed, certainty and risk. As a rule of thumb to test, not a law, contract and price levers can move in weeks while plant and portfolio levers take quarters.",
      why: "The levers decide where a two week diagnosis points the owner. Picking the wrong first lever, such as a plant project when the margin leak is price, wastes the owner's attention and credibility. Ranking the levers honestly, by size, speed and certainty, is much of what a client pays for.",
      example:
        "Evidence from the industry shows each lever. Pass-through: in July 2026 Givaudan said it expected low single digit input cost inflation in the second half, that tariff refunds would be passed back to customers, and that it expected no meaningful net pricing contribution, which shows costs and prices move together by contract. Procurement and plants: IFF's 2018 Frutarom announcement expected about US$145 million of annual savings from procurement, footprint and overhead. Channel cost to serve: Walmart set a 98% on-time in-full requirement in 2020 with a 3% fine, so one channel can demand a service level that changes the cost of selling to it. Procurement risk: vanilla's export price fell 40.2% in one quarter of 2025.",
      amoretti: [
        ["Company says", "Amoretti sells to bakeries, ice creameries, chocolatiers, craft beverage makers, restaurants, hotels and bars, and directly to consumers. That is several channels with different cost to serve."],
        ["Inferred", "Without its sales by channel, price terms and plant data, no lever can be sized. The first two weeks are about getting those numbers, not about picking the answer."],
      ],
      insider:
        "Price lives with the key account manager and the controller, who often disagree about which customers can take an increase. Procurement buys and holds supplier relationships and watches commodity markets. The plant manager and planner own OEE and schedules. Marketing and the R&D manager own the pipeline. The owner often holds the biggest customer relationships personally, which makes price talks with those accounts a family decision as much as a commercial one.",
      trap: "Starting with the plant because efficiency feels concrete, while price realization and procurement often move margin faster. Also, treating levers as additive: a price increase can cost volume, and cutting SKUs changes scrap and changeovers at the same time.",
      deeper:
        "Size each lever with a formula, an owner and a data source. Price: accounts below target margin times the gap to target, less an allowance for volume loss. Procurement: addressable spend times a savings rate, only on categories with real alternatives. Plant: hours freed times what an hour is worth, which is only real if the line is the bottleneck. Contract terms matter more than list prices: ask which customer contracts have cost pass-through clauses, how often prices were adjusted in the last three years and how much of each cost increase was recovered. Hedging means fixing a price ahead, for instance with a forward purchase contract, which trades possible savings for certainty. For a family firm, add a fifth test: is the lever consistent with the owner's values, such as long relationships with certain customers? That is not a blocker, it is a constraint to design around.",
      jots: ["Rank by size, speed, certainty", "Pass-through clauses protect margin", "Plant hours need a bottleneck", "Levers overlap, do not add"],
      terms: [
        ["Price realization", "The share of list price a company actually collects after discounts, rebates and allowances."],
        ["Pass-through clause", "A contract term that moves the price when a named cost moves."],
        ["Hedging", "Fixing a future price in advance, for example with a forward contract, to cut exposure to price swings."],
        ["Cost to serve", "The cost of selling to and delivering to a customer or channel, beyond the product cost."],
        ["SMED", "Single minute exchange of die: a method for shortening changeovers by doing steps while the machine still runs."],
      ],
      refs: ["h-giv-h1-26", "h-iff-frutarom", "h-walmart-otif", "h-ecofin-vanilla", "h-smed", "h-amoretti-about"],
      check: {
        q: "A company's margin fell because ingredient costs rose and price increases lagged. Which lever should come first?",
        choices: [
          "A plant efficiency program to cut labor",
          "Price realization and pass-through terms, with procurement as the second step",
          "Removing a large share of the product catalog",
        ],
        answer: 1,
        why: "The leak is price recovery against cost, so fix the contract and price mechanism first. Plant and portfolio work can help but do not address the cause named by the bridge.",
      },
      ask: [
        "How would you test whether the client's pricing is the problem?",
        "Pull ten years of price changes by account against ingredient cost moves. Compare list price with net price after rebates. Then read the five largest contracts for pass-through language. If costs rose more than prices over several years, price realization is the first lever.",
      ],
    },
    {
      id: "h-sku-tail",
      title: "The long tail is rarely cut with a knife: basket linkage decides what can go",
      concept: "SKU long tail",
      definition:
        "The Pareto principle says a small share of items earns most of the revenue; in many catalogs about 20% of items earn about 80%. The rest is the long tail. Each tail SKU still costs something: raw materials in stock, a batch and a changeover, a label and a specification, QA checks, allergen controls, a forecast and warehouse space. It may also earn something that revenue does not show: a customer who orders it with head items in the same order, a custom product that locks in a relationship, or an entry product. SKU rationalization means deciding which tail items to delist, make to order, reprice or move to a minimum order. The key test is basket linkage: do the customers who buy a tail SKU also buy head SKUs in the same order, and would they switch to a competitor that offers the whole basket? Revenue rank alone cannot answer that. Frutarom's 70,000 products for 30,000 customers show how large tails can get in this industry.",
      why: "The tail is the most visible lever in a catalog business and the easiest to get wrong. Done well it frees plant hours, cash and complexity. Done badly it removes the one item that made a customer buy everything else from you.",
      example:
        "Illustrative, not Amoretti: the lab uses a made up portfolio with 3,500 SKUs and US$48 million of revenue, built so the top 300 earn about 80%. In it, 59 SKUs earn half of revenue and 1,363 earn 95%. The bottom 1,500 SKUs earn US$1.28 million, 2.7% of revenue, but take 2,250 of 11,871 changeover hours, about 19%, because each tail SKU runs one batch a year and every batch needs a changeover. Try the slider: cutting to the top 30% of SKUs keeps 93% of revenue and frees nearly a third of the hours. Then raise the basket linkage and watch the revenue at risk move.",
      amoretti: [
        ["Company says", "Amoretti says it offers over 3,500 products, and its company brochure says nearly 3,500 ingredients. The lab's 3,500 SKUs echoes that catalog size only."],
        ["Inferred", "A catalog this broad probably has a long tail, and breadth is a stated strength, so any cut needs to protect it. Amoretti's actual distribution of sales by SKU is not public."],
        ["Illustrative", "Illustrative: all revenue, batch and changeover figures in the lab are invented by a seeded generator."],
      ],
      insider:
        "The planner sees the pain: a one batch SKU still needs a full changeover and cleaning. Customer service knows which customers order which items together. The key account manager knows which tail items are favors for a good customer. QA knows which SKUs trigger allergen cleaning. The controller can estimate the cost of complexity, though usually only roughly. A good analysis puts all four views on one page before anything is recommended.",
      trap: "Cutting by revenue rank alone, or declaring that the tail is 'only 3% of sales'. The question is what the tail's buyers also buy, and whether the plant hours freed have any use.",
      deeper:
        "Three tests before cutting an SKU. Economics: contribution margin after its share of changeover and scrap, not just gross margin. Linkage: the share of its revenue that is bought with head SKUs, and whether a substitute exists in the range. Role: is it an entry product, a custom lock in, or a showcase item? Then options short of delisting: raise minimum order quantity, add a small batch surcharge, make to order from a standard base, move to a co-packer, or bundle. Finally the capacity test: freed hours are worth the margin of the extra product they could make only if the line is the bottleneck and there is demand to fill it. Otherwise the saving is only the variable cost of the hours. The lab's default shows the trade: cut deep and you free many hours but expose head revenue and lose real sales.",
      jots: ["Tail costs hours, not just revenue", "Basket linkage decides the cut", "Freed hours need a bottleneck", "Try options before delisting"],
      terms: [
        ["Pareto principle", "The observation that a small share of causes, here SKUs, produces most of the effect, here revenue."],
        ["SKU rationalization", "Deciding which products to keep, reprice, make to order or drop."],
        ["Basket linkage", "The extent to which customers buy a tail item in the same order as head items."],
        ["Contribution margin", "Revenue minus the variable costs of making and selling a product."],
        ["Make to order", "Producing only when a customer order arrives, instead of holding finished stock."],
      ],
      refs: ["h-frutarom", "h-amoretti-about", "h-amoretti-brochure"],
      check: {
        q: "The bottom 1,500 SKUs earn 2.7% of revenue. A manager says 'drop them all, it is only 2.7%.' What is the best response?",
        choices: [
          "Agree, because anything below 5% of revenue is not worth carrying",
          "First check whether their buyers also buy head SKUs, and whether the plant is the bottleneck, before cutting",
          "Reject the idea, because every SKU is a strategic asset",
        ],
        answer: 1,
        why: "Small revenue share is not the test. Basket linkage and capacity are. Cutting without checking either can lose more head revenue than the tail freed in value.",
      },
      ask: [
        "The owner says, 'Every SKU came from a customer request.' How do you proceed?",
        "Respect that: those requests built the business. Then ask for the order history of each tail SKU, who buys it, what else they buy, and when each was last ordered. Propose options that keep the customer, such as made to order or a minimum quantity, before any delisting, and let the data show which requests are still alive.",
      ],
    },
    {
      id: "h-mini-case",
      title: "A worked mini-case: size four levers for Company X and rank them by certainty",
      concept: "Mini-case",
      definition:
        "Illustrative: Company X is invented, and none of its numbers are Amoretti's or any real firm's. Company X makes syrups, pastes and extracts. Revenue is US$48.0 million and gross margin is 36%, or US$17.28 million. Materials are 42% of revenue, US$20.16 million. It sells 3,500 SKUs and the top 300 earn about 80% of revenue. It runs 11,871 changeover hours a year. This year material costs rose US$1.70 million, and price increases recovered only US$0.95 million of that. The method has four steps: set the baseline, size each lever with a formula and an owner, split the results into certain and conditional tiers, then sequence by speed. The aim is a ranked list the owner can act on, with ranges and conditions stated, not one precise total.",
      why: "The order of the list is the recommendation. A consultant who presents four equally weighted ideas leaves the owner to guess which to do first. Tiers also protect credibility: the certain items are those the company controls, the conditional ones depend on a fact still to be checked.",
      example:
        "Illustrative sizing, US$ million a year. Pricing: unrecovered cost increase is 1.70 − 0.95 = 0.75. Recover half through a mid year adjustment on accounts below target margin: 0.38. Scrap: reduce scrap from 3.0% to 2.0% of the 20.16 of materials: 0.20. Procurement: re-bid and qualify second sources on 8.0 of addressable spend and save 3%: 0.24. These three total 0.82, which is 1.7% of revenue and is mostly within the company's own control. All three are estimates until validated against the company's own files.",
      amoretti: [
        ["Illustrative", "Illustrative: every number in this lesson belongs to the invented Company X. Using them for Amoretti would be an error."],
        ["Inferred", "The method, not the numbers, is what carries over: ask for the same files, build the same bridge and size the same levers with Amoretti's data."],
      ],
      insider:
        "Sizing needs help from the people who own the data. The controller confirms the margin bridge and cost base. Procurement lists which categories have real alternatives. The plant manager and QA own the scrap figure and its causes. The planner supplies changeover hours. Two of these people usually do not agree on the baseline at first, and resolving that is half the work.",
      trap: "Adding the four levers into one headline total. They overlap and interact: a price move changes volume, cutting SKUs changes scrap and changeovers, and procurement savings depend on suppliers who may want volume that cuts the tail would remove.",
      deeper:
        "The fourth lever, the tail, shows why tiers matter. Cut the bottom 1,500 SKUs, which earn about US$1.28 million, or 2.7% of revenue, at an assumed 20% gross margin because small batches run at low margins. Lost gross profit: 0.256. With 30% basket linkage, two dollars of head revenue per dollar of tail, and 25% of those customers walking, about US$0.19 million of head revenue is lost, and at 36% margin that is 0.068. The cut frees 2,250 changeover hours. If the plant is the bottleneck and an hour of line time makes US$600 of revenue, or US$216 of margin at 36%, the hours are worth 0.486, so the net is +0.16. If the plant is not the bottleneck and the hours save only US$40 each in variable cost, they are worth 0.090 and the net is −0.23. The same lever is positive or negative depending on one fact to check on the floor.",
      jots: ["Baseline first, then lever formulas", "Certain tier versus conditional tier", "Tail result depends on bottleneck", "Never add overlapping levers blindly"],
      terms: [
        ["Baseline", "The starting numbers before any change, agreed with the company."],
        ["Run rate", "The yearly value of a change once it is fully in effect."],
        ["Price realization gap", "Cost increases a company has not recovered through price."],
        ["Certainty tier", "A grouping of results by how sure the estimate is and who controls it."],
      ],
      refs: ["h-amoretti-about"],
      check: {
        q: "In the case, which lever's value is least certain, and why?",
        choices: [
          "Scrap reduction, because quality rules change often",
          "The tail cut, because its net depends on basket linkage and on whether the plant is the bottleneck",
          "Pricing, because customers always accept increases",
        ],
        answer: 1,
        why: "The tail result flips from +0.16 to −0.23 depending on whether freed hours are worth anything. The other levers rely on facts the company controls more directly.",
      },
      ask: [
        "The owner looks at the four levers and says, 'So the answer is to cut SKUs?' What do you say?",
        "Say no: the first tier is price recovery, scrap and purchasing, worth about US$0.8 million in this invented case, and the company controls all three. The tail is a conditional bet that depends on whether the plant is the bottleneck. Propose a pilot on the lowest linkage items, and measure the hours and customer behavior before cutting more.",
      ],
    },
    {
      id: "h-people",
      title: "The facts that matter most are not in the ERP: floor interviews and the owner conversation",
      concept: "People and family firms",
      definition:
        "Data shows what happened. People explain why. On the floor, a gemba walk, from the Japanese word for the place where work happens, means going to the line and watching. Ask operators and line leads four things. What stops the line most often? What do you do that is not in the procedure? When did you last wait for material or a decision? What would you change first? Time a changeover with a stopwatch, watch a shift handover and look at the whiteboards, since informal tools show informal processes. Family firms add four risks. Key person knowledge: formulas, customer histories and supplier relationships held by a few people. Informal processes: verbal approvals and rules nobody wrote down. Succession: no clear plan for who leads, owns and holds formulas. Mixed incentives: family and business roles blur. Talking to the owner needs its own care: start with their story and goals, ask what they are proudest of and what worries them, and frame findings as questions.",
      why: "In a family company the owner's goals set what can change. A recommendation the owner cannot accept will be shelved, and a risk the floor knows but no report shows will surface later as a crisis. Interviews also build the trust needed for the data to be shared freely.",
      example:
        "Illustrative, not Amoretti: on a night shift, a line lead explains that the filler jams whenever a thick fruit purée follows a thin syrup, so the team runs a 20 minute flush that is not in any work instruction. The planner on the day shift schedules purées after syrups because the ERP says there is no restriction. The fix is a scheduling rule and an updated procedure, and it could only be found by asking the lead. The ERP data would have shown only an unexplained pattern of long changeovers.",
      amoretti: [
        ["Company says", "Amoretti says it was started in 1989 by Jack, Ara and Maral Barsoumian and that Levon and Paul Barsoumian now help run the plant, with the next generation growing the business."],
        ["Inferred", "Where knowledge of formulas, supplier terms and key customer relationships sits is an open question. A consultant would map who can make each of the top products and who holds the main customer relationships."],
        ["Illustrative", "Illustrative: the night shift jam is invented to show how floor interviews find what systems do not."],
      ],
      insider:
        "Interviews work best in a set order: floor first, then supervisors and managers, and the owner last, once you have specific questions. Ask each person to describe a recent bad day. Do not repeat what one person said to another. Tell the owner up front what you will share and with whom. The controller and the plant manager usually have the clearest picture of how the business really runs, and also the strongest opinions about each other's area.",
      fact: "Firmenich, which merged with DSM in 2023, described itself as the world's largest privately owned fragrance and taste company and said it had been family-owned for 125 years.",
      trap: "Treating the owner as the obstacle, or the opposite: treating the owner's view as data. The owner knows the business better than any document, and also has views and loyalties that need testing against numbers.",
      deeper:
        "Succession work has practical parts. Who makes each top product, and could a second person do it from written instructions? Are formulas in the system, or in a notebook, or in someone's head? What would happen to each major customer relationship if the owner stepped back? What ownership paths has the family considered? Torani took a minority investor and set up an employee ownership plan in 2022 with its third generation owners remaining, and Firmenich merged with a larger partner, so families have more options than keep or sell. A diagnostic cannot decide succession, but it can show the exposure and propose documenting formulas and processes now. Separate family roles from business roles in meetings: a relative's weak performance in a role is a business fact that should be handled with a plan and respect, not in front of the team.",
      jots: ["Ask what stops the line", "Floor first, owner last", "Map who holds the formulas", "Frame findings as questions"],
      terms: [
        ["Gemba walk", "Going to the place where work happens, to observe and ask, instead of relying on reports."],
        ["Key person risk", "The danger that a company depends on knowledge or relationships held by one or two people."],
        ["Succession plan", "An agreed answer to who will lead, own and hold critical knowledge after the current leaders step back."],
        ["Tribal knowledge", "Know-how that is held by people and not written down."],
      ],
      refs: ["h-amoretti-about", "h-dsm-firmenich", "h-torani-satori"],
      check: {
        q: "In your first meeting with a family owner, which opening is most likely to build trust?",
        choices: [
          "Presenting a list of problems the data already shows",
          "Asking about the history of the company, what they are proudest of and what worries them most",
          "Asking which relatives are not performing",
        ],
        answer: 1,
        why: "Listening first shows respect and gives you the owner's goals, which set what is possible. Opening with problems or with family performance puts the owner on the defensive.",
      },
      ask: [
        "The owner's daughter runs sales and the data shows her accounts have the lowest margin. What do you do?",
        "Keep it as a business fact, not a verdict. Show account margins for all accounts, agree the facts with the controller first, and bring them to the owner and the daughter together as a question: what is behind the price on these accounts? Offer a plan, such as repricing or service changes, with the daughter as its owner.",
      ],
    },
    {
      id: "h-readout",
      title: "Week two ends with three bets, each with an owner, a number and a first move",
      concept: "The readout",
      definition:
        "A good first readout fits on a few pages. Page one answers: here is where the money leaks and what we recommend, with a range. Then the fact base: revenue, margin and mix by channel, customer and product line, and the KPI tree with the numbers filled in. Then the diagnosis: which branches are weak and why, with evidence from data and interviews. Then three bets, ranked by certainty, size and speed, each with an owner, a number as a range, a first move for the next 30 days and a measure of success. Then risks and unknowns: what the data could not show and what would change the answer. Then a 30, 60, 90 day plan and the decisions needed from the owner. Mark every number as measured, estimated or assumed. Three bets is a rule of focus: a list of twenty ideas teaches the owner that nothing is first.",
      why: "The readout is the product. The owner will remember a page, three bets and one date. A readout that the owner's team can run without the consultant is worth more than a longer one that cannot be executed. The first meeting also sets the tone: the owner decides whether the team are partners or auditors.",
      example:
        "Illustrative, not Amoretti: the Company X readout. Bet 1, repricing: recover about US$0.38 million with a mid year adjustment on accounts below target margin; owner: head of sales with the controller; first move: list the accounts by day 10 and agree three price rules. Bet 2, scrap and purchasing: about US$0.44 million (0.20 plus 0.24); owner: plant manager and buyer; first move: scrap causes by line in two weeks, and a re-bid on the five largest spend categories. Bet 3, a tail pilot: cut the 200 lowest linkage items, measure hours freed and customer reactions over 90 days; owner: planner with customer service. The page states that bet 3 is conditional on the plant being the bottleneck.",
      amoretti: [
        ["Inferred", "The format is the point. A real Amoretti readout would depend on its own data, which this book does not have, and on what the owners want to achieve."],
        ["Illustrative", "Illustrative: the three bets and their numbers belong to the invented Company X."],
      ],
      insider:
        "In a consulting team, the manager shapes the storyline and the analyst builds the pages. Before the meeting, the team walks each function head through their part, so nobody is surprised in front of the owner. That pre-wiring is routine and is how the readout becomes a plan their people own. The meeting itself is short, and most of it is the owner's questions.",
      trap: "Presenting a plan the company cannot own. If no named person takes a bet, it will not happen, and a plan that depends on the consultant's presence fails when they leave.",
      deeper:
        "Handling facts that contradict a family belief: bring the evidence in private before the group meeting, present it as a question about causes, and offer a test. For example, if the owner believes a favorite product is a winner but it loses money after changeovers, propose pricing or batch size changes before delisting. Always show the downside case: what if price increases cost 3% of volume? Finally, say what you did not look at. A diagnosis in two weeks cannot cover everything, and an owner who hears what is missing trusts the rest more. Ask for decisions in the room: who owns each bet, which data is still needed, and when to meet again in 30 days.",
      jots: ["Answer first, then evidence", "Three bets, one owner each", "Label measured versus assumed", "Say what you did not check"],
      terms: [
        ["Readout", "The meeting and document where findings and recommendations are presented."],
        ["Storyline", "The chain of answer and supporting points that structures a presentation."],
        ["Pre-wiring", "Sharing findings with each affected person before the group meeting."],
        ["30, 60, 90 day plan", "A plan with first actions for the next month, two months and three months."],
      ],
      refs: ["h-amoretti-about"],
      check: {
        q: "The team has found nine good ideas. What should the readout do?",
        choices: [
          "Present all nine equally so the owner can choose",
          "Rank them, put three as the bets with owners and numbers, and list the rest as later options",
          "Present only the one with the biggest number",
        ],
        answer: 1,
        why: "Focus is the value. Three ranked bets with owners are actionable, and the remaining ideas stay available without competing for attention.",
      },
      ask: [
        "The owner says, 'This is a lot for my team to take on.' What do you do?",
        "Take it seriously: ask which bet the team can really own in the next 30 days and start there. Reduce scope before the owner's team is overloaded, and agree the measure that will show the first bet worked. A smaller plan that is executed beats a complete plan that is shelved.",
      ],
    },
  ],
  labs: [lab],
  sources: {
    "h-oee": [
      "OEE Benchmark · What is world-class OEE? Why 85% is the benchmark",
      "World class OEE of 85% attributed to Seiichi Nakajima's total productive maintenance, from 90% availability, 95% performance and 99% quality.",
      "https://oee-benchmark.org/en/guides/world-class-oee",
    ],
    "h-npvi": [
      "CNBC · 3M CEO: Research is 'driving this company'",
      "3M tracks an internal measure called the New Product Vitality Index, the percentage of revenue from newer products.",
      "https://www.cnbc.com/2013/06/10/3m-ceo-research-is-driving-this-company.html",
    ],
    "h-wellspring": [
      "Wellspring · Innovation metrics: why NPV and product vitality aren't enough",
      "Product vitality is usually measured over the past three or five years.",
      "https://www.wellspring.com/blog/innovation-metrics-npv-product-vitality",
    ],
    "h-smed": [
      "Lean Management Instituut · Single minute exchange of die (SMED)",
      "SMED developed by Shigeo Shingo in the 1950s and 1960s, largely from his work at Toyota; separates internal from external changeover steps.",
      "https://en.leaninstituut.nl/lean-lexicon/single-minute-exchange-of-die-smed",
    ],
    "h-walmart-otif": [
      "Talk Business & Politics · Walmart demands all suppliers comply with 98% on-time in-full shipment rule (September 3, 2020)",
      "98% on-time in-full requirement from September 15, 2020, fine of 3% of cost of goods.",
      "https://talkbusiness.net/2020/09/walmart-demands-all-suppliers-comply-with-98-on-time-in-full-shipment-rule",
    ],
    "h-frutarom": [
      "IFF and Frutarom · IFF to combine with Frutarom (May 7, 2018)",
      "Frutarom sold over 70,000 products to over 30,000 customers.",
      "https://www.globenewswire.com/news-release/2018/05/07/1497210/31285/en/iff-to-combine-with-frutarom-to-create-a-global-leader-in-taste-scent-and-nutrition.html",
    ],
    "h-iff-frutarom": [
      "IFF and Frutarom · IFF to combine with Frutarom (May 7, 2018)",
      "About US$145m of expected run-rate savings from procurement, footprint and overhead.",
      "https://www.globenewswire.com/news-release/2018/05/07/1497210/31285/en/iff-to-combine-with-frutarom-to-create-a-global-leader-in-taste-scent-and-nutrition.html",
    ],
    "h-giv-h1-26": [
      "Investing.com · Givaudan H1 2026 earnings call transcript (July 23, 2026)",
      "Low single digit input cost inflation expected for H2 2026, tariff refunds to be passed back to customers, no meaningful net pricing contribution.",
      "https://ng.investing.com/news/transcripts/earnings-call-transcript-givaudan-h1-2026-sales-rise-but-profit-and-cash-flow-soften-93CH-2613259",
    ],
    "h-ecofin-vanilla": [
      "Ecofin Agency · Madagascar's vanilla buyback plan may fail to solve oversupply crisis",
      "Average export price fell 40.2% in Q4 2025 to US$38/kg from US$63.6/kg, citing the Central Bank of Madagascar.",
      "https://www.ecofinagency.com/news-agriculture/2306-56699-madagascar-s-vanilla-buyback-plan-may-fail-to-solve-oversupply-crisis-exporters-say",
    ],
    "h-dsm-firmenich": [
      "dsm-firmenich · Firmenich completes merger of equals with DSM (May 9, 2023)",
      "Firmenich described as the world's largest privately owned fragrance and taste company, family-owned for 125 years.",
      "https://our-company.dsm-firmenich.com/en/our-company/news/press-releases/legacy-archive/firmenich/firmenich-completes-merger-equals-dsm.html",
    ],
    "h-torani-satori": [
      "Satori Capital and Torani · Announce investment (January 18, 2022)",
      "Minority investment, employee stock ownership plan, third generation family owners.",
      "https://markets.financialcontent.com/stocks/article/bizwire-2022-1-18-torani-and-satori-capital-announce-investment-to-accelerate-growth-innovation-and-impact",
    ],
    "h-amoretti-about": [
      "Amoretti · About us",
      "Company says: founded 1989, family-owned, Oxnard, over 3,500 products, customers include bakeries, restaurants and direct consumers, next generation in the plant, capacity increase of 50+ fold after rebuilding the SQF certified facility.",
      "https://amoretti.com/pages/about-us",
    ],
    "h-amoretti-brochure": [
      "Amoretti · Company brochure (November 2025)",
      "Company says: nearly 3,500 pastry, savory and beverage ingredients.",
      "https://cdn.shopify.com/s/files/1/1143/3886/files/BR1055_Amoretti_Company_Brochure_111925.pdf?v=1764103969",
    ],
  },
};
