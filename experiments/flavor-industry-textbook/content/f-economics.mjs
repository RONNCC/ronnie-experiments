import lab from "../labs/f-economics.mjs";

export default {
  id: "F",
  slug: "economics",
  title: "Flavor makes money in the gap between a small cost share, a protected formula and a lagging raw material price",
  topic: "The money",
  intro:
    "Chapters A to E showed what is made, how, and how it is sold. This chapter follows the dollar through the company. It shows how to read a flavor company's income statement, what real public peers earn and why the numbers differ, how a syrup bottle's cost stack adds up to a cafe's invoice, why cash gets stuck in inventory and receivables, how commodity swings eat margin before prices catch up, and why a full plant and a short product list are worth so much. It comes after selling because every number here is set by the prices and contracts of Chapter E. Real figures carry a year and a source; teaching numbers say Illustrative.",
  lessons: [
    {
      id: "f-pnl",
      title: "A flavor company's income statement reads top down: sales, cost of goods, gross profit, then the cost of selling and inventing",
      concept: "Reading the P&L",
      definition:
        "The income statement, or P&L, starts with revenue, also called net sales: what customers paid after discounts and rebates. Cost of goods sold (COGS) is what it cost to make what was sold: raw materials such as sugar, nuts and flavor ingredients; packaging such as bottles, caps, labels and cases; direct labor, the people on the line; and manufacturing overhead, meaning plant costs such as utilities, maintenance, quality testing and depreciation. Revenue minus COGS is gross profit, and gross profit divided by revenue is gross margin. Below it sit operating expenses. Selling and administrative expense (S&A, often called SG&A) covers sales teams, marketing and head office. Research and development (R&D) covers flavorists and application labs. What remains is operating income. EBITDA adds depreciation and amortization back to operating income, which approximates operating cash profit and lets you compare companies with different amounts of plant and acquisitions. Companies sort costs into these lines differently, so compare structure, not just labels.",
      why: "Each line points to a lever and an owner. Gross margin shows pricing and plant cost. R&D as a share of sales shows how much the company reinvests in new flavors. S&A shows the cost of selling and running the business. Reading them in order tells a consultant where to look next.",
      example:
        "IFF's 2024 annual report shows the stack for a global flavor and ingredient group. Net sales were $11.48 billion. Gross profit was $4.124 billion, 35.9% of sales. Research and development was $671 million, 5.8% of sales. Selling and administrative expense was $1,995 million, about 17% of sales. Adjusted operating EBITDA was $2.21 billion, a margin of 19.2%. McCormick's fiscal 2024 gross margin was 38.5% and its operating margin 15.8%. Givaudan's 2024 group gross profit of CHF 3,271 million on sales of CHF 7,412 million is a gross margin of about 44.1%, and its EBITDA margin was 23.8%. IFF's mix includes lower margin ingredient businesses, which is likely one reason its gross margin sits below Givaudan's.",
      amoretti: [
        ["Inferred", "Amoretti is private, so its income statement is not public. A consultant would start with revenue, gross margin and EBITDA by product line and channel."],
        ["Illustrative", "Illustrative: Lab F builds a bottle level version of the stack: cost per bottle, maker margin and a distributor markup, using made up defaults."],
      ],
      insider:
        "The controller closes the books each month and posts costs to accounts. A cost accountant assigns plant costs to products, and that allocation decides which products look profitable. The FP&A analyst (financial planning and analysis) builds the budget and the monthly variance report: price, volume, mix and cost against plan. Buyers and plant managers see the gross margin line; sales leaders see S&A; the CEO sees EBITDA. Finance also keeps a separate view of one off items, such as plant closing costs or deal fees, so the underlying run rate is visible. Many reporting differences hide in how overhead is allocated, so the first question to the controller is which costs sit in COGS and which sit below it.",
      trap: "Comparing gross margins across companies without checking what sits in COGS. One company may put quality, warehouse and freight in COGS while another books them as selling expense, so a 5 point gap can be a labeling difference, not better operations.",
      deeper:
        "Three subtleties matter. Mix: a company's margin moves when its product mix shifts, even with no change in any price, so ask for margin by product and customer, not only in total. Adjusted versus reported: companies publish adjusted EBITDA that excludes restructuring or deal costs; check the reconciliation to see what was removed and whether the same items recur every year. Time: the P&L records cost when a product is sold, while cash goes out when materials are bought, so profit and cash can diverge sharply (Lesson F5). To judge quality of earnings, ask whether gross margin rose from price, mix or lower cost, and whether R&D and selling spend were cut to help the number.",
      jots: ["Revenue minus COGS is gross profit", "R&D share shows reinvestment", "EBITDA approximates operating cash profit", "Check what sits in COGS"],
      terms: [
        ["COGS", "Cost of goods sold: materials, packaging, direct labor and plant overhead for what was sold."],
        ["Gross margin", "Gross profit divided by revenue."],
        ["S&A", "Selling and administrative expense: sales, marketing and head office costs; often written SG&A."],
        ["EBITDA", "Earnings before interest, taxes, depreciation and amortization, a rough measure of operating cash profit."],
      ],
      refs: ["f-iff-10k", "f-iff-fy24", "f-mkc-fy24", "f-giv-fy24"],
      check: {
        q: "Two flavor companies show gross margins of 38% and 43%. What should a consultant do first?",
        choices: [
          "Conclude the 43% company is better run",
          "Check what each puts in cost of goods sold and compare product mix",
          "Average the two to get an industry margin",
        ],
        answer: 1,
        why: "Gross margin depends on classification and on mix. Until costs are lined up, the gap may not mean anything about efficiency.",
      },
      ask: [
        "Which costs sit in cost of goods sold, and what is gross margin by product line?",
        "A strong answer lists the cost lines in COGS (materials, packaging, labor, overhead, freight) and gives margin by line. A weak answer gives one company wide margin.",
      ],
    },
    {
      id: "f-peer-margins",
      title: "Public peers earn roughly 19 to 22 percent on flavor systems and around 11 to 13 percent on lower differentiation businesses",
      concept: "Peer margins",
      predict: {
        q: "In 2025 IFF reported two segments: Taste (flavors) and Food Ingredients (proteins, texturants and similar). Which earned the higher adjusted EBITDA margin?",
        choices: [
          "Food Ingredients, because it sells in larger volumes",
          "Taste, by roughly six points",
          "They were almost the same",
        ],
        answer: 1,
        why: "Taste earned 19.3% and Food Ingredients 12.9%. Custom flavor is protected by formula and specification; many ingredients are closer to commodities with more competitors.",
      },
      definition:
        "Public companies disclose segment results, which lets you compare the part of each business that sells flavor. Givaudan's Taste & Wellbeing and Symrise's Taste, Nutrition & Health report EBITDA margin: EBITDA as a share of sales. IFF reports adjusted operating EBITDA by segment. McCormick and Sensient report segment operating income, which is after depreciation, so their percentages sit a few points below an EBITDA margin for the same business. That difference between EBITDA and operating income is why the table of numbers must be read with its labels. Segments also hold different things: Givaudan's segment includes beverage, savoury, sweet and dairy flavors and related ingredients; McCormick's Consumer segment sells brands to shoppers; Sensient's Flavors & Extracts mixes extracts and ingredients. Use the numbers to see the pattern, not to rank firms to the decimal.",
      why: "Peer margins give a client its benchmark. A custom flavor supplier that earns 12% EBITDA is either more commodity like, or less efficient, than peers earning 20%, and the question is which. Always state the year and the measure used.",
      example:
        "Segment results for flavor focused units, with the measure and year. Givaudan Taste & Wellbeing, 2024: sales CHF 3,752 million, EBITDA CHF 780 million, margin 20.8%. Symrise Taste, Nutrition & Health, 2024: sales EUR 3,091 million, EBITDA EUR 686 million, margin 22.2%. IFF Taste, 2025: sales $2.48 billion, adjusted operating EBITDA $478 million, margin 19.3%. Against those: IFF Food Ingredients, 2025: sales $3.28 billion, adjusted operating EBITDA $423 million, 12.9%. McCormick, fiscal 2024, operating income excluding special charges: Consumer $740 million on $3,849 million, 19.2%; Flavor Solutions $330 million on $2,875 million, 11.5%. Sensient Flavors & Extracts, 2024: revenue $793.7 million, segment operating income $97.1 million, 12.2%.",
      amoretti: [
        ["Inferred", "Amoretti's margin is not public. Its mix of nut pastes, syrups, extracts and private label runs closer to the lower group than to Givaudan or Symrise's taste units, but that is a hypothesis to test, not a finding."],
        ["Illustrative", "Illustrative: a consultant would ask for gross margin by product line to see which parts of the catalog behave like branded flavor and which like commodity ingredients."],
      ],
      insider:
        "Equity analysts and corporate development teams build these comparison tables. They pull segment numbers from earnings releases, then adjust for the different definitions, such as adding depreciation back to operating income, so the margins line up. Inside a company, the CFO's team presents them to the board as a benchmark, and a strategy team asks why the gap exists: price, mix, scale or cost. In a private company the owner may only have a rough sense of competitors' margins from lenders, advisors and former employees, so a consultant who brings clean public benchmarks adds value.",
      fact: "In 2025 IFF's Taste segment earned a 19.3% adjusted operating EBITDA margin on $2.48 billion of sales, while its Food Ingredients segment earned 12.9% on $3.28 billion.",
      trap: "Ranking firms from a single year of segment margins with different measures. EBITDA, adjusted EBITDA and operating income are not the same number, and a single year can include price swings or one off items.",
      deeper:
        "The table groups into two bands. Around 19 to 22 percent EBITDA: Givaudan Taste & Wellbeing, Symrise TN&H, IFF Taste. Around 11 to 13 percent: IFF Food Ingredients, Sensient Flavors & Extracts and McCormick Flavor Solutions, measured on operating income, which is after depreciation. McCormick's Consumer segment, a brand business, lands near the top band. Those bands suggest that margin follows a few things: how custom the product is, how much is formula versus commodity inputs, who sets the price, and scale. For an Amoretti like company, the interesting question is which of its products behave like the top band, such as custom flavors specified into a customer's formula, and which behave like the lower band, such as private label nut paste or standard syrups where buyers can shop around.",
      jots: ["Taste units earn about 19 to 22 percent", "Commodity like units earn about 11 to 13", "EBITDA exceeds operating income", "Always cite year and measure"],
      terms: [
        ["Segment", "A reported part of a company's business, such as Taste or Consumer, with its own sales and profit."],
        ["Operating income", "Gross profit minus operating expenses, before interest and tax."],
        ["Adjusted EBITDA", "EBITDA with certain items, such as restructuring costs, removed by the company."],
      ],
      refs: ["f-giv-fy24", "f-sym-fy24", "f-iff-fy25", "f-mkc-fy24", "f-sxt-fy24"],
      check: {
        q: "McCormick's Flavor Solutions segment shows 11.5% and Givaudan Taste & Wellbeing shows 20.8%. What is the right reading?",
        choices: [
          "Givaudan is nine points more profitable on the same basis",
          "The measures differ (operating income versus EBITDA), so the gap overstates the difference, though a real gap likely remains",
          "McCormick's Flavor Solutions segment is loss making",
        ],
        answer: 1,
        why: "Operating income is after depreciation and EBITDA is before it, so a few points of the gap are definitional. Adjust before comparing.",
      },
      ask: [
        "Which public company segment is your closest benchmark, and on what measure and year?",
        "A strong answer names two or three peers, converts them to one measure and year, and explains the gap. A weak answer quotes a single industry margin.",
      ],
    },
    {
      id: "f-why-high",
      title: "Flavor houses earn high margins because the flavor is a small share of the customer's cost, the formula is theirs and being specified in turns price into a risk decision",
      concept: "Why margins are high",
      definition:
        "Three things hold up a flavor house's margin. First, cost share: in a finished food or drink, the flavor is often a small part of the cost, while changing it risks the taste of the whole product. A customer that buys for risk, not price, will pay a premium for reliability. Second, the formula: the recipe for a flavor is a trade secret that the maker owns, which stops rivals from copying it exactly and stops the customer from moving it elsewhere. Third, specification: once written into the customer's formula (Chapter E), the flavor is bought repeatedly, and each price review is bounded by what a switch would cost. Commodity like businesses lack one or more of these. A plain syrup or nut paste can be made by many plants to a common standard, and its largest cost is an agricultural input whose price anyone can see. The buyer can run a quote against five suppliers, and the maker's margin shrinks toward the cost of capital.",
      why: "These three features set whether a company earns the 20% of the taste units or the 12% of lower differentiation businesses. A client's strategy question is then clear: which products can move toward custom, specified in work, and which should be run for cost and volume.",
      example:
        "Illustrative. A bottler's drink costs $0.50 to make, and the flavor in it costs $0.01 of that, 2%. A rival offers the flavor 10% cheaper and saves the bottler $0.001 a drink. A failed reformulation could delay a launch or change the taste of a product that sells millions of units, so the bottler pays for certainty. Real peers show the pattern in the margins: IFF's Taste segment earned a 19.3% adjusted operating EBITDA margin in 2025 while its Food Ingredients segment earned 12.9%, and IFF said it was exiting low margin business in Food Ingredients during 2025. The numbers above are made up; the 2025 margins are from IFF's results.",
      amoretti: [
        ["Inferred", "Amoretti's specified in work (custom flavors and almond pastes in a bakery's recipe) may behave like the high margin pattern. Its standard syrups sold through distributors compete with many alternatives and may behave like the lower one."],
        ["Company says", "Amoretti says it makes its products in an SQF, Kosher certified, Non-GMO facility and offers custom formulations, features that support a protected, hard to copy offer."],
      ],
      insider:
        "A flavorist spends years learning the craft and holds formulas that are the firm's core asset. The formula vault, kept on locked systems with controlled access, is guarded as closely as cash. A product manager decides which flavors become standard catalog items (priced list, open to anyone) and which stay custom (priced per project). Legal teams protect formulas by trade secret, confidentiality agreements and limited disclosure, since patents would publish the recipe. A sales leader decides when to quote on price alone: the best sellers lead with service, speed of samples and consistency, and quote price after the customer is invested in the project.",
      trap: "Assuming high margins are permanent. Large customers push back at every renewal, private label and in house development erode the premium, and sugar, nut or vanilla price swings can compress a small maker's margin in months.",
      deeper:
        "Margins decay unless refreshed. A flavor that was custom five years ago can become a standard item as rivals reverse engineer it, and a customer that sees its flavor spend grow will ask for a second supplier. The defense is a pipeline of new, specified in work and a cost position that survives price pressure. The same logic explains why large houses buy small specialist firms: they pay for formulas, customer lists and the people who hold both. For a smaller maker, the question is whether it earns a premium on a few protected products while selling the rest at near cost. Ask for margin by product, by customer and by age of specification, which shows how fast the protection erodes.",
      jots: ["Small cost share, large risk", "Formula is a protected asset", "Spec-in bounds price reviews", "Commodity like products shop easily"],
      terms: [
        ["Trade secret", "A formula or process kept confidential, which is protected as long as it stays secret."],
        ["Reformulation", "Changing a product's recipe, often to replace an ingredient, which needs retasting and retesting."],
        ["Differentiation", "Features customers value that rivals cannot easily copy, which supports a higher price."],
      ],
      refs: ["f-iff-fy25", "f-am-pl"],
      check: {
        q: "Why would a bottler pay more for a flavor that is 2% of its drink's cost, when a rival is 10% cheaper?",
        choices: [
          "Because contracts make switching illegal",
          "Because the saving is tiny and a failed switch risks taste, launch dates and sales of the whole drink",
          "Because bottlers never compare prices",
        ],
        answer: 1,
        why: "A tiny cost share means a tiny saving. The risk sits on the whole product. Procurement still compares prices; it simply sees the switch as costing more than it saves.",
      },
      ask: [
        "Which products have a customer specified formula, and which are standard items any buyer can order?",
        "A strong answer gives revenue, gross margin and years since specification for each group. A weak answer calls everything custom.",
      ],
    },
    {
      id: "f-syrup-stack",
      title: "A syrup bottle's price is built line by line, from sugar and plastic to freight, a maker margin and a distributor markup",
      concept: "Cost stack",
      definition:
        "A cost stack lists every cost in one unit. For a 750 mL bottle of syrup the lines are: sugar, the biggest ingredient by weight; water; flavor; and a preservative if the recipe uses one; packaging, meaning the bottle, the cap or pump, the label and a share of the shipping case; direct labor on the filling line; plant overhead; and freight to the customer or distributor. Adding the lines gives cost per bottle. A maker then adds its gross margin to reach its selling price, often as a percentage of that price. A distributor adds its own markup on what it paid, and the cafe finally pays that result. Each step can be expressed as a dollar amount and a share of the final price. Cost stacks also show cost per serving: divide the bottle cost by the number of drinks it makes. Amoretti lists 94 servings for a 750 mL premium syrup, which turns a bottle price into a cost per drink.",
      why: "The stack shows where a dollar of cost lies and where a dollar of price goes. It shows the maker which cost lines to attack and which to pass on, and it shows why a cafe sees the flavor as a small piece of a drink's price. It is also the starting point for the commodity shock in Lesson F6.",
      example:
        "Illustrative, using Lab F's defaults (made up, not Amoretti data). Ingredients cost $1.17 (sugar $0.54, flavor $0.60, water and preservative $0.03), packaging $0.95, labor and overhead $0.85 and freight $0.40, for a total of $3.37. At a 40% gross margin the maker's price is $5.62, a $2.25 margin. A distributor adding 25% to what it pays charges the cafe $7.02, keeping $1.40. At 94 servings the cafe's syrup cost is about $0.07 a drink. For comparison, Amoretti's web shop listed a 750 mL premium syrup at $12.99 in 2026, a direct to consumer price that includes web shop costs and a retail margin.",
      amoretti: [
        ["Company says", "Amoretti lists a 750 mL premium syrup with 94 servings per bottle, and its Premium Mojito Mint listing says gluten free, GMO/GEO free and preservative free. A preservative line would then be zero for that product."],
        ["Illustrative", "Illustrative: all the cost lines above are made up for teaching; Amoretti's real costs, margins and distributor terms are not public."],
      ],
      insider:
        "The cost accountant maintains a standard cost for each product, often in a spreadsheet or ERP system (enterprise resource planning, the main business software), updated when prices change. The buyer provides current prices for sugar, bottles and caps; the plant manager provides line speeds and labor hours; the logistics lead provides freight per pallet. Sales uses the stack to decide a quote and a floor price below which an order loses money. A packaging engineer may save a few cents by changing a bottle or label, and at scale those cents matter more than a small flavor price change.",
      trap: "Treating the stack as fixed. Sugar and freight move, and labor and overhead per bottle fall when the plant is busier. A stack built once at last year's volume will mislead a quote this year.",
      deeper:
        "Two things to look for in any real stack. First, which lines vary with volume (ingredients, packaging, most freight) and which do not (overhead, some labor): that decides how fast margin moves when volume changes, the subject of Lesson F7. Second, which lines the maker controls: packaging design, line speed and freight mode are in its hands, while sugar and vanilla prices are not. The distributor's markup is also a lever: a distributor earning about 17 to 19 percent gross margin on sales (Chapter E) needs a markup of roughly 20 to 23 percent on its cost, so the 25% in Lab F is a round teaching figure and the cafe's price sits well above the maker's. A consultant should rebuild one top product's stack from invoices and check it against the standard cost in the system.",
      jots: ["Eleven lines build cost per bottle", "Margin is on maker price", "Distributor markup is on its cost", "Judge cost per serving"],
      terms: [
        ["Standard cost", "A planned cost per unit used for quoting and for tracking variances."],
        ["Markup", "A percentage added to cost to get a selling price; it differs from margin, which is a share of price."],
        ["Cost per serving", "Bottle price divided by the number of drinks or portions it makes."],
      ],
      refs: ["f-am-shop", "f-sysco", "f-usfoods"],
      check: {
        q: "A maker has cost $4 and a 40% gross margin. What is its selling price?",
        choices: [
          "$5.60, which is cost plus 40%",
          "$6.67, which is cost divided by 0.6",
          "$6.40, which is cost times 1.6",
        ],
        answer: 1,
        why: "A 40% gross margin means profit is 40% of the price, so cost is 60% of the price: $4 divided by 0.6 is $6.67. Adding 40% to cost gives a margin of only about 29%.",
      },
      ask: [
        "Can you show me the cost stack for your top three products, line by line, and when it was last updated?",
        "A strong answer shows dated cost lines from invoices and a gap analysis against the system. A weak answer gives a single margin number.",
      ],
    },
    {
      id: "f-working-capital",
      title: "Cash is tied up in inventory and receivables before a bottle earns anything, especially with imported raw materials and distributor terms",
      concept: "Working capital",
      definition:
        "Working capital is the money tied up in the day to day cycle of buying, making and selling. A flavor company buys raw materials, stores them, makes the product, ships it, and then waits for payment. Raw material inventory holds ingredients bought in advance, especially those with long lead times, such as vanilla from Madagascar or nuts bought at harvest. Work in process and finished goods inventory hold what has been made and not yet sold. Receivables are invoices sent but not yet paid: distributors pay on agreed terms, and large chains often pay later. Payables, the bills the company owes its own suppliers, offset part of that. The cash tied up equals inventory plus receivables minus payables. Each extra day of inventory or each slower customer payment needs financing, either from the owner's cash or a bank line. Growth makes it worse: a company that grows quickly needs more cash to buy ingredients before its extra sales are collected.",
      why: "A profitable company can run out of cash. If inventory and receivables grow faster than profit, a maker needs a credit line or must slow growth. Working capital is also why a commodity spike hurts twice: the ingredient costs more and the stock held on the shelf ties up more money.",
      example:
        "IFF's 2024 annual report shows the scale. At December 31, 2024, trade receivables were $1,624 million and inventories $2,133 million (down from $2,477 million a year earlier) against net sales of $11.48 billion, so inventory was about 19% of sales and receivables about 14%, roughly 52 days. Some balances were classed as held for sale, so the ratios are approximate. Cash flow from operations fell to $1.070 billion, 9.3% of sales, from $1.439 billion, 12.5%, in 2023, which IFF attributed mainly to a working capital increase in receivables and inventories. McCormick similarly said operating cash flow dropped from $1.2 billion to $922 million in fiscal 2024, with cash used for working capital among the reasons it gave, and that it builds inventory in the third quarter ahead of its holiday season.",
      amoretti: [
        ["Inferred", "Amoretti buys almonds, pistachios and vanilla, and sells through distributors, so it likely carries meaningful inventory and receivables. Actual days of inventory and days of sales outstanding are not public."],
        ["Illustrative", "Illustrative: suppose a $5 million a year syrup business has $3 million of cost of goods, 90 days of inventory and 45 days of receivables. Inventory ties up about $740,000 and receivables about $616,000, roughly $1.36 million before payables, a sum that grows each time sales grow."],
      ],
      insider:
        "The supply planner sets inventory targets and reorder points, trading off stockouts against cash. The procurement lead decides when to make large forward buys of crops like vanilla and nuts, usually with the owner or CFO. In finance, the credit and collections person phones customers about late payments and sets credit limits. The CFO tracks days of inventory, days of sales outstanding (DSO, the average days from invoice to payment) and days of payables in a weekly cash report. A bank asset based loan, where inventory and receivables secure the borrowing, is one way small makers finance this, and the lender checks those balances regularly.",
      trap: "Judging a customer or product only on gross margin. A low margin account that pays in 15 days and turns inventory fast can earn more on the cash it uses than a high margin account that pays in 90.",
      deeper:
        "Three cash levers matter. Inventory days: shorten them by tighter planning, fewer slow SKUs and shorter lead times, but never at the price of the stockouts that lose a specified in customer. Receivable days: terms are negotiated, so the sales team should know the cost of a longer term, which is the interest on the cash tied up, and can price it. Payable days: stretching suppliers helps cash but can harm relationships with growers and packaging vendors. Imported raw materials add a lead time of months plus currency risk. A consultant can estimate the cash tied up in each product from the cost stack, days of inventory and customer terms, and test whether growth is financed by profit or by the credit line.",
      jots: ["Working capital is stock plus receivables", "Growth needs cash before payment", "Imported inputs lengthen lead time", "Profit and cash can diverge"],
      terms: [
        ["Working capital", "Money tied up in inventory and receivables, less what the company owes suppliers."],
        ["DSO", "Days sales outstanding: the average number of days between invoice and payment."],
        ["Lead time", "The time from placing an order to receiving the goods."],
        ["Receivables", "Money customers owe for goods already delivered."],
      ],
      refs: ["f-iff-10k", "f-mkc-fy24", "f-mkc-10k"],
      check: {
        q: "A syrup maker grows sales 30% and stays profitable, yet needs a bigger credit line. Why?",
        choices: [
          "Profit is not cash, and higher sales need more stock and receivables before they are collected",
          "Banks always require a bigger line when sales rise",
          "Growth lowers gross margin automatically",
        ],
        answer: 0,
        why: "Inventory and receivables grow with sales. The cash comes in after the cost is paid, so growth consumes cash even when profitable.",
      },
      ask: [
        "What are your days of inventory, days of sales outstanding and days of payables by product line, and how have they moved with growth?",
        "A strong answer gives all three by product line over three years, and ties them to a credit line. A weak answer quotes only the bank balance.",
      ],
    },
    {
      id: "f-commodity",
      title: "Commodity prices move faster than contracts, and margin is lost in the gap between the cost and the price",
      concept: "Commodity risk",
      predict: {
        q: "The U.S. government runs a sugar program with price supports and import quotas. How do U.S. sugar prices usually compare with comparable world market prices?",
        choices: [
          "About the same, since sugar trades globally",
          "Usually well above world prices",
          "Usually below world prices, because of U.S. farm subsidies",
        ],
        answer: 1,
        why: "USDA's Economic Research Service says the program uses allotments, import quotas and high tariffs to restrict supply and support U.S. sugar prices, which are usually well above comparable world prices.",
      },
      definition:
        "Many of a flavor maker's inputs are agricultural commodities whose price is set by weather, harvests and policy: vanilla beans, almonds, pistachios, sugar, dairy and citrus. A price spike raises cost at once, because the maker must buy at the new price, but the selling price can rise only when the contract allows a change, which means a delay of weeks or months. The loss in between comes out of margin. Makers manage this in two ways. Hedging means locking a price early, for example buying ahead for future delivery, or using futures where a market exists. It trades price risk for the risk of locking in a price that later falls and for the cash it ties up. Pass through means writing price change rules into contracts, so a named raw material moving moves the price, usually with a lag. Neither is complete: some inputs, like vanilla, have no liquid futures market, and customers resist increases they do not see in an index.",
      why: "Commodity risk decides whether margin is stable or swings by ten points in a year. It also explains why contract terms matter: the same spike costs a maker with a good pass through clause far less than one with an annual price list.",
      example:
        "Vanilla. A 2022 academic study of vanilla prices puts it near $80 per kilogram in 2014. After Cyclone Enawo struck Madagascar in March 2017 (producers said it damaged about 30% of the crop, per Reuters), prices climbed: Time reported $515 per kilogram on June 1, 2018, and Bloomberg reported prices \"flirting with the $600 mark in 2018\" and about $420 per kilo in the fall of 2019. Sugar. USDA says U.S. sugar prices are \"usually well above comparable prices in the world market\", and for 2020 to 2024 the loan rate was 19.75 cents per pound for raw sugar and 25.38 for refined beet sugar. Nuts. USDA NASS reports California almond prices of $1.72 per pound in 2023, $2.34 in 2024 and $2.60 in 2025 (shelled), and pistachios of $1.87, $2.25 and $2.48.",
      amoretti: [
        ["Company says", "Amoretti's private label page lists almond paste and marzipan, nut flours, and vanilla and vanilla concentrates among its product lines."],
        ["Inferred", "Amoretti is exposed to almond, pistachio, sugar and vanilla prices at once. Its hedging and pass through terms are not public."],
        ["Illustrative", "Illustrative: Lab F's Commodity shock view uses made up vanilla numbers to show how margin falls and recovers."],
      ],
      insider:
        "The procurement or commodity buyer watches crop reports, tracks supplier quotes and decides when to buy forward. In a small company that person may also run purchasing for packaging. Finance models the exposure: how many dollars of annual cost sit in each commodity and what a 20% move does to gross profit. The sales leader owns the customer conversations about price increase letters. In a bad year all three meet weekly: buyer on cost, finance on margin, sales on what each customer will accept, and the owner decides whether to take the loss to protect a relationship or push the increase.",
      trap: "Believing hedging removes risk. A forward purchase fixes the cost but not the selling price of competitors: if prices fall later, you are stuck with higher cost than a rival that bought late. Hedging changes the risk, and costs cash.",
      deeper:
        "Quantify the lag. Illustrative case: cost rises 20% on a third of the cost base, price follows after six months: the margin falls for six months, then recovers in dollars but not in percent, since the same dollar profit sits on a higher price. McCormick describes the mechanism in its 10-K: strategic raw material purchases, purchases for future delivery and customer price adjustments, and says that \"there has been, and there could continue to be, a difference between the timing\" of price adjustments and cost inflation. Also watch demand: a high price can push customers to substitutes (synthetic vanillin for vanilla) that hurt volume after the price falls. A consultant should ask for cost, price and margin by month through the last spike, to see how fast the company recovers.",
      jots: ["Cost moves first, price follows", "Hedging swaps one risk for another", "Pass through clauses shorten the lag", "Percent margin never fully recovers"],
      terms: [
        ["Hedge", "Locking a future price by buying ahead or using futures, to reduce price risk."],
        ["Pass through", "A contract clause that moves the selling price when a named cost moves."],
        ["Futures", "Standard contracts to buy or sell a commodity at a set price on a future date."],
        ["Spot price", "The price for immediate delivery."],
      ],
      refs: ["f-pmc-vanilla", "f-reuters-enawo", "f-time-vanilla", "f-bloomberg-vanilla", "f-ers-sugar", "f-nass-nuts", "f-mkc-10k", "f-am-pl"],
      check: {
        q: "Vanilla cost jumps in January and the contract lets the maker reprice in July. What does the maker's margin do?",
        choices: [
          "Stays flat, since costs and prices always match",
          "Falls from January and recovers after repricing, with a permanent loss for the months in between",
          "Rises, because the maker holds stock at the old price",
        ],
        answer: 1,
        why: "New purchases cost more immediately and the price only moves later. Old stock can soften the first weeks, but the gap is a real loss that Lab F measures.",
      },
      ask: [
        "How did gross margin move month by month through the last vanilla or nut spike, and how many months until prices caught up?",
        "A strong answer shows monthly cost, price and margin with the date of each price letter. A weak answer says the increase was passed on.",
      ],
    },
    {
      id: "f-capacity-sku",
      title: "A full plant and a short product list earn the profit: fixed costs reward volume, and the long tail of SKUs quietly eats it",
      concept: "Operating leverage and SKUs",
      definition:
        "A plant has fixed costs, which stay the same whatever it makes (the building, equipment, quality team and much of the labor), and variable costs, which rise with every bottle (ingredients, packaging, freight). Capacity utilization is output divided by what the plant could make. Contribution margin per unit is price minus variable cost: the amount each extra unit adds toward fixed cost and then profit. Once fixed cost is covered, each additional unit contributes most of its margin to profit. That is operating leverage: a small change in volume produces a large change in profit. A SKU (stock keeping unit) is one product in one size, such as a 750 mL vanilla syrup. Each SKU adds forecasting, inventory, changeovers on the line, and customer service. Contribution margin per SKU shows which ones earn their keep. The long tail is the many SKUs that each sell little: they add complexity and tie up cash, and a few earn most of the profit.",
      why: "Utilization explains why a plant that is 70% full earns far less than one that is 90% full, and why price cutting to fill a plant can pay. SKU analysis tells a company where to prune, and where complexity costs more than it earns.",
      example:
        "Illustrative plant. Fixed costs are $2.4 million a year, capacity 1,000,000 bottles, price $5.62 and variable cost $2.60, so each bottle contributes $3.02. Break even is about 795,000 bottles, 79% utilization. At 90% the plant makes $318,000 of profit; at 100% it makes $620,000: 11% more volume, 95% more profit. Real peers prune the tail: IFF said in February 2026 that its Food Ingredients segment included \"the proactive exit of low margin business over the course of 2025\", and that segment earned a 12.9% adjusted operating EBITDA margin. Amoretti's own pages describe a catalog of over 2500 products (private label page) and over 3,500 (press page), a count that shows how broad a tail can be.",
      amoretti: [
        ["Company says", "Amoretti describes a brand new production plant with high speed filling lines that can handle small batches or large runs."],
        ["Company says", "Its private label page cites over 2500 products and its press page over 3,500, so a consultant should first ask how the company counts a product."],
        ["Illustrative", "Illustrative: say a catalog has 100 SKUs and ten earn 60% of contribution while 50 earn 5%. The slow 50 still need forecasts, batches, labels and shelf space, so dropping or repricing some can raise profit."],
      ],
      insider:
        "The plant manager and the planner live the trade off between utilization and complexity. Every changeover, switching the filling line from one flavor to another, means cleaning, setup and lost time, especially across allergens (Chapter D). Finance runs SKU profitability each quarter with contribution margin and inventory days. A product manager proposes a SKU rationalization list: items to drop, reprice or move to made to order. Sales resists, because each small SKU has a customer who asked for it. The compromise is often a minimum order quantity and a higher price for tail items.",
      trap: "Pricing each SKU on average cost. Overhead spread evenly makes low volume SKUs look fine and high volume ones look expensive. Judge SKUs on contribution margin plus the changeover and inventory cost they cause.",
      deeper:
        "Operating leverage cuts both ways. High fixed costs mean profit falls sharply when volume drops, so a company at 79% utilization is near break even and fragile to a lost customer. The long tail has a second cost: working capital, since slow SKUs hold inventory that can expire, and quality risk, since many small batches mean more changeovers and more chances of an allergen mistake. The right answer is rarely to cut all tail items. Some tail products anchor a specified in relationship, and some open a door to a larger one. A consultant should rank SKUs by contribution margin after changeover and inventory cost, flag the bottom quartile, and ask the sales owner of each what it protects.",
      jots: ["Fixed costs reward a full plant", "Small volume swings move profit more", "Rank SKUs by contribution margin", "Tail products carry hidden costs"],
      terms: [
        ["Capacity utilization", "Actual output as a share of the maximum a plant could produce."],
        ["Contribution margin", "Price minus variable cost per unit: what a unit adds toward fixed cost and profit."],
        ["Operating leverage", "The effect of fixed costs that makes profit move much more than volume."],
        ["SKU", "Stock keeping unit: one product in one size or pack."],
        ["Changeover", "Cleaning and resetting a line to switch from one product to another."],
      ],
      refs: ["f-iff-fy25", "f-am-pl", "f-am-press"],
      check: {
        q: "A plant runs at 90% and its fixed costs are high. Volume rises 11%. What does profit do?",
        choices: [
          "Rises about 11%, in line with volume",
          "Rises much more than 11%, since fixed costs do not rise",
          "Stays flat, since more volume needs more fixed cost",
        ],
        answer: 1,
        why: "Each extra unit adds its full contribution margin while fixed costs stay put, so profit moves more than volume. The same leverage works in reverse on a decline.",
      },
      ask: [
        "What is contribution margin by SKU after changeover and inventory cost, and what share of SKUs earn the top 80% of it?",
        "A strong answer ranks SKUs and names what each bottom quartile item protects. A weak answer reports average margin across the catalog.",
      ],
    },
  ],
  labs: [lab],
  sources: {
    "f-giv-fy24": [
      "Givaudan · 2024 full year results",
      "Group sales CHF 7,412M, gross profit CHF 3,271M, group EBITDA margin 23.8%; Taste & Wellbeing sales CHF 3,752M, EBITDA CHF 780M, margin 20.8%.",
      "https://www.givaudan.com/media/media-releases/2025/2024-full-year-results",
    ],
    "f-sym-fy24": [
      "Symrise · 2024 results press release",
      "Taste, Nutrition & Health sales EUR 3,091M, EBITDA EUR 686M, margin 22.2%.",
      "https://www.symrise.com/newsroom/article/symrise-achieves-significant-sales-growth-in-2024-with-a-strong-increase-in-profitability",
    ],
    "f-iff-fy25": [
      "IFF · Fourth quarter and full year 2025 results (Form 8-K exhibit 99.1, February 11, 2026)",
      "Taste sales $2.48B, adjusted operating EBITDA $478M, 19.3%; Food Ingredients sales $3.28B, $423M, 12.9%, and exit of low margin business.",
      "https://www.sec.gov/Archives/edgar/data/51253/000005125326000003/q42025991pressreleaseofiff.htm",
    ],
    "f-iff-fy24": [
      "IFF · Fourth quarter and full year 2024 results (Form 8-K exhibit 99.1, February 18, 2025)",
      "2024 net sales $11.48B and adjusted operating EBITDA $2.21B, margin 19.2%.",
      "https://www.sec.gov/Archives/edgar/data/51253/000005125325000007/q42024991pressreleaseofiff.htm",
    ],
    "f-iff-10k": [
      "IFF · Form 10-K, year ended December 31, 2024",
      "Gross profit $4.124B (35.9% of sales), R&D $671M (5.8%), S&A $1,995M, trade receivables, inventories and operating cash flow.",
      "https://www.sec.gov/Archives/edgar/data/51253/000005125325000013/iff-20241231.htm",
    ],
    "f-mkc-fy24": [
      "McCormick · Form 10-K, fiscal year ended November 30, 2024",
      "Gross margin 38.5%, operating margin 15.8%, segment operating income and sales, operating cash flow $922M versus $1.2B with inventory a significant use of cash, third quarter inventory build.",
      "https://www.sec.gov/Archives/edgar/data/63754/000006375425000005/mkc-20241130.htm",
    ],
    "f-mkc-10k": [
      "McCormick · Form 10-K, fiscal year ended November 30, 2025",
      "How McCormick manages raw material volatility and the timing gap between price adjustments and cost inflation.",
      "https://www.sec.gov/Archives/edgar/data/63754/000006375426000037/mkc-20251130.htm",
    ],
    "f-sxt-fy24": [
      "Sensient · Results for the quarter and year ended December 31, 2024 (Form 8-K exhibit 99.1)",
      "Flavors & Extracts Group 2024 revenue $793.7M and segment operating income $97.1M.",
      "https://www.sec.gov/Archives/edgar/data/310142/000114036125004499/ef20043496_ex99-1.htm",
    ],
    "f-sysco": [
      "Sysco · Fourth quarter and fiscal 2024 results, July 30, 2024",
      "Sales $78.8 billion and gross profit $14.6 billion, about an 18.5% gross margin; used for distributor markup context.",
      "https://investors.sysco.com/annual-reports-and-sec-filings/news-releases/2024/07-30-2024-130425605",
    ],
    "f-usfoods": [
      "US Foods · Fourth quarter and fiscal 2024 earnings release (Form 8-K exhibit 99.1, February 13, 2025)",
      "Net sales $37.9 billion and gross profit $6.5 billion, about a 17% gross margin; used for distributor markup context.",
      "https://www.sec.gov/Archives/edgar/data/1665918/000166591825000015/usfd12282024ex991.htm",
    ],
    "f-pmc-vanilla": [
      "Khan et al. · Are there bubbles in the vanilla price? (Agricultural and Food Economics, 2022)",
      "Academic study of vanilla price bubbles; cites about $80 per kg in 2014 and discusses Cyclone Enawo.",
      "https://pmc.ncbi.nlm.nih.gov/articles/PMC8977122",
    ],
    "f-reuters-enawo": [
      "Reuters · Madagascar vanilla producers say cyclone damaged 30 pct of crop (March 2017)",
      "Producers' estimate of crop damage from Cyclone Enawo. Read through a search summary because the page blocks automated access.",
      "https://www.reuters.com/article/us-madagascar-cyclone/madagascar-vanilla-producers-say-cyclone-damaged-30-percent-of-crop-idUSKBN16L26X",
    ],
    "f-time-vanilla": [
      "Time · The Bittersweet Cost of Madagascar's Vanilla Boom (2018)",
      "Vanilla at $515 per kilogram on June 1, 2018, against silver at $527. Read through a search summary because the page blocks automated access.",
      "https://time.com/5308143/vanilla-price-climate-change-madagascar",
    ],
    "f-bloomberg-vanilla": [
      "Bloomberg · The Volatile Economics of Natural Vanilla in Madagascar (2019)",
      "Prices flirting with $600 in 2018 and about $420 per kilo in fall 2019. Read through a search summary because the page blocks automated access.",
      "https://www.bloomberg.com/features/2019-economics-of-vanilla-markets-madagascar",
    ],
    "f-ers-sugar": [
      "USDA ERS · Sugar and Sweeteners: Policy",
      "U.S. sugar program uses allotments, import quotas and tariffs; U.S. prices usually well above world prices; loan rates for FY2020 to 2024.",
      "https://ers.usda.gov/topics/crops/sugar-and-sweeteners/policy",
    ],
    "f-nass-nuts": [
      "USDA NASS · Noncitrus Fruits and Nuts, 2025 Summary (May 2026)",
      "California almond (shelled) and pistachio prices per pound for 2023, 2024 and 2025.",
      "https://esmis.nal.usda.gov/sites/default/release-files/795891/ncit0526.pdf",
    ],
    "f-am-shop": [
      "Amoretti · Web shop",
      "750 mL Premium syrup listed at $12.99 with 94 servings per bottle, as observed in 2026; prices change.",
      "https://amoretti.shop",
    ],
    "f-am-pl": [
      "Amoretti · Co-packing and private label services",
      "SQF, Kosher, Non-GMO facility, custom formulations, new plant with high speed filling lines, catalog of over 2500 products, product lines including vanilla and nut pastes.",
      "https://amoretti.com/pages/amoretti-food-beverage-co-packing-private-label-services",
    ],
    "f-am-press": [
      "Amoretti · News and press",
      "Company description of over 3,500 products.",
      "https://amoretti.com/blogs/beverages/news-and-press",
    ],
  },
};
