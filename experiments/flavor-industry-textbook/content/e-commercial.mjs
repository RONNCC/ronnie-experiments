import lab from "../labs/e-commercial.mjs";

export default {
  id: "E",
  slug: "commercial",
  title: "Flavor is sold by sample, written into a specification, and kept for years",
  topic: "Selling flavor",
  intro:
    "Chapters A to D showed what a flavor is and how a plant makes it. This chapter shows how it gets bought. Flavor is rarely picked from a shelf: a customer sends a brief, the supplier sends samples, and the winner is written into the customer's formula. That loop explains why revenue arrives months after the work, why customers rarely switch, why a few big accounts carry so much risk, and why distributors and brokers sit between a small maker and its buyers. It comes before the money chapter because every margin in Chapter F is set by the selling mechanics here.",
  lessons: [
    {
      id: "e-segments",
      title: "Four kinds of customers buy flavor, and each one buys a different thing",
      concept: "Customer segments",
      definition:
        "Flavor companies sort customers by what they buy and how they buy it. Industrial manufacturers make packaged food and drink at scale: bakeries, dairies, beverage brands, ice cream makers. They buy custom flavors by the drum or kilogram against a written specification, and most have purchasing and quality teams of their own. Foodservice customers serve meals and drinks to the public: chains with a central culinary team, and independent coffee shops, bakeries and restaurants that buy a few cases at a time, usually through a distributor. Retail customers are grocery and mass merchants that stock bottles and tubs for home cooks, carrying either the maker's brand or a private label store brand. Direct to consumer sales (D2C) run through the company's own website or Amazon, where one buyer orders one bottle. The same syrup can be sold in all four, yet the pack size, price, paperwork and speed of decision change completely. Industrial buyers pay for consistency to a specification. Cafe owners pay for convenience and a name they trust. Home cooks pay for a label that explains what the product is for.",
      why: "The segment decides margin, selling cost and risk. A flavor sold by the drum to one manufacturer needs few orders but a long qualification. The same flavor in a 750 mL bottle needs thousands of small orders, packaging that sells itself on a shelf, and often a distributor in between. Splitting revenue by segment is the first cut a consultant makes.",
      example:
        "McCormick reports the split publicly. Its Consumer segment sells branded spices, seasonings and sauces to shoppers; its Flavor Solutions segment sells flavors and seasonings to food manufacturers and restaurants. In fiscal 2025 Consumer was about 58% of net sales and 67% of operating income. In fiscal 2024 (year ended November 30, 2024), excluding special charges, Consumer earned $740 million of operating income on $3,849 million of sales, about 19.2%, and Flavor Solutions earned $330 million on $2,875 million, about 11.5%. The 10-K states that Consumer has the higher overall profit margin: a brand sets its own price, while a supplier to a giant manufacturer negotiates it.",
      amoretti: [
        ["Company says", "Amoretti says its range of over 3,500 products serves Michelin-starred chefs, artisanal bakeries, breweries and consumers worldwide."],
        ["Company says", "Its private label page invites grocers, retailers, brands and creators, and its web shop sells single bottles direct to consumers (a 750 mL premium syrup is listed with 94 servings per bottle)."],
        ["Inferred", "Revenue by segment is not public. A consultant would ask for it first, because the four segments have different margins and different growth."],
      ],
      insider:
        "Inside a flavor company the segment is usually the first split on the org chart. The industrial team has technical sales people who sit with a customer's product developers. The foodservice team has culinary specialists and a distributor manager. The e-commerce person lives in a storefront dashboard and watches reviews and ad cost. Each team has its own price list and its own customer service queue, and customer service staff learn quickly which accounts phone every day and which only reorder twice a year. The CRM (the customer database) tags every account with a segment, so finance can later report gross margin by segment, if the tags are clean.",
      trap: "Treating customers as one list. A 12 case order from a cafe and a 4,000 pound order from a manufacturer are different businesses with different margins, lead times and risks. A blended average hides which one is paying the bills.",
      deeper:
        "Segments also differ in who owns the price. An industrial buyer compares your quote with a competitor's and a target set by its own finance team. A cafe owner compares you with whatever the distributor stocks. A home cook compares you with the shelf next to you, so packaging, reviews and a recipe on the label do the selling. The same product can therefore carry three different price points without a conflict, as long as pack sizes differ and the cheaper channel cannot undercut the dearer one. Channel conflict, where your own website undercuts your distributor, is the standard problem to look for. A consultant should ask which segment grows fastest, which earns the most gross profit per order, and which depends on the fewest accounts.",
      jots: ["Four segments, four buying habits", "Industrial buys specs, cafes buy convenience", "A brand sets its own price", "Split revenue before judging margin"],
      terms: [
        ["CPG", "Consumer packaged goods: branded products sold in packages through stores, such as soda, snacks and ice cream."],
        ["Foodservice", "Businesses that prepare food away from home, such as restaurants, coffee shops, caterers and cafeterias."],
        ["Private label", "A product made for a retailer or brand and sold under that customer's name, not the maker's."],
        ["D2C", "Direct to consumer: the maker sells to the final buyer through its own website or a marketplace such as Amazon."],
      ],
      refs: ["e-mkc-10k", "e-mkc-fy24", "e-am-press", "e-am-pl", "e-am-shop"],
      check: {
        q: "The same syrup earns different margins in different segments. Which explanation is correct?",
        choices: [
          "The recipe is changed for each segment, so the ingredient cost differs",
          "Pack size, who sets the price, and the cost of selling differ by segment",
          "Only industrial customers pay full price for the flavor itself",
        ],
        answer: 1,
        why: "The formula can be identical. What changes is the pack, the buyer's bargaining power and how much it costs to win and serve each order. That is why McCormick's branded Consumer segment earns a higher margin than Flavor Solutions.",
      },
      ask: [
        "Can you give me last year's revenue and gross margin split across industrial, foodservice, retail and online?",
        "A strong answer names the four lines with revenue and gross margin for each, and admits where tags are missing. A weak answer gives one blended margin, which usually means nobody has looked at the split.",
      ],
    },
    {
      id: "e-brief-loop",
      title: "A flavor sale is a loop from brief to sample to specification, and samples are the marketing budget",
      concept: "Brief to spec loop",
      definition:
        "Custom flavor is sold through a loop. First a brief arrives: the customer's written request, stating the product (say a vanilla cold brew), the target taste, the format (liquid, powder, emulsion), a price ceiling, label claims such as natural or organic, expected volume and a launch date. A technical salesperson and a flavorist or applications scientist reply with candidate flavors. Samples are made in the lab and shipped. The customer runs a bench test, tasting each sample inside its own product base, because sugar level, acidity and heat change how a flavor behaves. Winners may go to a consumer test, where shoppers rate them. The customer then writes the chosen flavor into its formula, which is called being specified in, runs a trial batch, and places the first order. A failure at any step sends the loop back for new samples. Because every flavor is custom, the sample is the main sales material, and trade shows are where many briefs start.",
      why: "The loop means cost comes first and revenue later. Lab time, ingredients and shipping are spent on every brief, and only a share are won. Sales leaders therefore watch briefs received, sample to win rate and months from brief to first order, the three numbers that drive Lab E.",
      example:
        "Illustrative. A regional coffee chain wants a seasonal brown butter pecan syrup. Week 1: the brief arrives with a price ceiling and a launch date eight weeks away. Week 2: the supplier ships three candidate bottles. Week 4: the chain's culinary team tastes them hot, iced and blended and drops one. Week 6: a pilot runs in ten stores with the remaining two. Week 8: the chain picks one and writes its product code into the recipe card. The supplier spent a few hundred dollars of samples and some lab hours; the chain now orders it every season. These timings are made up to show the order of steps, not how fast any real chain moves.",
      amoretti: [
        ["Company says", "Amoretti offers custom formulations and a catalog it describes as over 2500 products on its private label page and over 3,500 on its press page."],
        ["Company says", "Its private label page invites buyers to contact the team directly, which is the entry point to a brief."],
        ["Inferred", "How many briefs Amoretti receives, how many samples it ships and its win rate are not public. They are the first numbers to request."],
      ],
      insider:
        "A technical salesperson owns the brief. Mornings go to emails and calls with product developers; the sample request goes to the lab through a ticket that states the base, the target and the deadline. The flavorist or applications scientist makes two to five candidates, and customer service ships them with a note on suggested use level, the dose of flavor per hundred units of product. When the customer reports back, the salesperson records the result in the CRM: won, lost, or revise. At trade shows the same person stands in a booth handing out samples, and the leads from the show become next quarter's briefs. A sample room that cannot ship quickly loses briefs to a competitor that can.",
      fact: "IBIE, the baking industry's trade show, is held in Las Vegas once every three years. The 2025 edition drew 1,005 exhibitors and attendees from 96 countries.",
      trap: "Counting every sample as marketing waste, or every trade show as a branding cost. The sample is the product demo, and the booth is where briefs are collected. The mistake is not tracking which samples and which shows ended in a won brief.",
      deeper:
        "The loop has three bottlenecks. Lab capacity: if flavorists are fully booked, briefs queue and the customer's launch date slips to a competitor. Customer testing time: the customer controls the pace, and a delayed trial can add months. Specification: the win is not the sample but the line in the formula, so a supplier that celebrates a good tasting and never asks for the written spec has won nothing. Trade shows feed the top of the loop, but they differ by audience. IFT FIRST draws food scientists and developers, IBIE bakers, the NRA Show restaurant operators, Coffee Fest coffee shop owners and roasters, and World of Coffee the specialty coffee trade. A consultant should ask where each won brief first came from, since that tells you which shows and referrals actually pay.",
      jots: ["Brief, sample, test, spec, order", "Samples are the real sales material", "Lab time is spent before revenue", "Track briefs, win rate, lag"],
      terms: [
        ["Brief", "A customer's written request for a flavor, with target taste, format, price, claims and timeline."],
        ["Bench test", "A customer's tasting of samples inside its own product, done in its lab or kitchen."],
        ["Use level", "How much flavor is added to a product, often stated as grams or percent per batch."],
        ["Spec-in", "The point where a customer writes your flavor into its formula and approved supplier list."],
      ],
      refs: ["e-am-pl", "e-am-press", "e-ibie", "e-ibie25", "e-ift", "e-nra", "e-coffeefest", "e-woc"],
      check: {
        q: "A flavor house's sample tasted great at a customer's bench test. What has the supplier won?",
        choices: [
          "The sale, since the customer has chosen the taste",
          "Only a step: the win is the written specification and a first order",
          "Nothing, since samples are free and never decide the sale",
        ],
        answer: 1,
        why: "Customers often like several samples. Revenue starts only when one flavor is written into the formula, tested at plant scale and ordered.",
      },
      ask: [
        "How many briefs came in last year, how many reached specification, and how long from brief to first order?",
        "A strong answer gives all three numbers by segment, plus the share of briefs that came from each trade show or referral. A weak answer says the pipeline is strong, without counting.",
      ],
    },
    {
      id: "e-spec-in",
      title: "Being specified in turns one sale into a multiyear lock, because switching costs the customer more than the flavor",
      concept: "Spec-in stickiness",
      predict: {
        q: "Illustrative: a flavor is 2% of a manufacturer's cost of making a product. A rival offers the same flavor 10% cheaper. What usually happens?",
        choices: [
          "The manufacturer switches within a quarter, because price decides",
          "The manufacturer usually stays: the saving is 0.2% of product cost, small against reformulation, retesting and relabel risk",
          "The manufacturer is forced to switch by its supplier contract",
        ],
        answer: 1,
        why: "Ten percent off 2% of cost saves 0.2% of the product's cost. A failed switch can cost a launch, a recall or a lost customer, so most manufacturers stay unless service fails or the price gap is large.",
      },
      definition:
        "A specification, or spec, is the customer's document naming every ingredient in a product by approved supplier and code. When your flavor's code is in that document, you are specified in. From then on, a competitor must replace you, and replacing a flavor is expensive for the customer. The new flavor never tastes identical, so the product must be rematched by tasters. Consumer or sensory tests may need repeating. Shelf life and stability must be retested, which can take months, because a flavor can fade or change in storage. Plant trials take line time, and a failed trial wastes ingredients and labor. Labels may need review, since the ingredient statement and claims such as natural flavor depend on what the new flavor contains. The new supplier must also pass the customer's approval audit. Meanwhile the incumbent supplier carries obligations: identical batches, backup capacity, formula confidentiality and advance notice of any change.",
      why: "Stickiness is why flavor companies can earn higher margins than commodity ingredient suppliers, and why revenue, once won, lasts. It also explains why winning new specs is expensive: you are asking the customer to take on its own switching cost, so the new flavor must be clearly better, cheaper in total, or solve a problem.",
      example:
        "IFF, one of the largest flavor companies, says in its 2024 annual report (Form 10-K): \"A key factor for commercial success is our inclusion on strategic customers' core supplier lists, which provides opportunities to expand and win new business. We are on the core supplier lists of a large majority of our global and strategic customers.\" McCormick says of its Flavor Solutions business that \"many of these customer relationships have been active for decades.\" Neither company gives a retention rate, so the exact stickiness is not public, but both name the relationship itself as the asset.",
      amoretti: [
        ["Company says", "Amoretti's private label terms set a minimum of 2000 units per flavor per pack size, and 2000 to 4000 lbs for a custom item, so a customer who specifies an Amoretti flavor commits to real scale."],
        ["Inferred", "Amoretti's nut pastes and syrups sit in recipes at bakeries and coffee shops, where changing a paste changes texture and taste. That is likely stickiness, but retention is not public."],
      ],
      insider:
        "Two people guard a specification. On the customer side, the quality or product development manager signs off any ingredient change and keeps the approved supplier list. On the supplier side, the key account manager watches for risk: a competitor's sample request, a customer reorganization, or a price complaint. When the customer's purchasing team pushes for a lower price, the key account manager brings the cost of switching into the room without saying it as a threat, and the sales leader decides how much price to give. The supplier's plant planner keeps safety stock of the specified flavor, because a stockout is the one event that makes a customer start qualifying a second source.",
      fact: "IFF's 2024 Form 10-K says it is on the core supplier lists of a large majority of its global and strategic customers, and that no customer accounted for 10% or more of 2024 sales.",
      trap: "Believing a specification is permanent. It protects against a rival that is only cheaper. It does not protect against a missed delivery, a quality failure or a customer that decides to dual source, which means qualifying a second supplier on purpose.",
      deeper:
        "Stickiness has a limit and a price. Big customers know the limit, so many run a second supplier for the same flavor or ask for the formula under escrow, which weakens the lock. They may also run a periodic price review, because they know you are unlikely to leave. The result is a repeating pattern: the incumbent holds the spec but gives back price at each review, and the customer keeps a credible alternative on file. A supplier's real protection is a mix of service, consistency and being the one who solves the next launch. A consultant should test stickiness with data: how many specifications from five years ago are still active, how many lost a second source, and how long between the last price cut and the next.",
      jots: ["Spec-in means named in the formula", "Switching costs more than saving", "Service failure breaks the lock", "Ask how old active specs are"],
      terms: [
        ["Specification", "The customer's document listing each ingredient by approved supplier and product code."],
        ["Core supplier list", "A customer's short list of preferred suppliers that get first call on new work."],
        ["Dual sourcing", "Qualifying a second supplier for the same ingredient to reduce risk and gain price leverage."],
        ["Switching cost", "The time, testing and risk a customer takes on by changing supplier."],
      ],
      refs: ["e-iff-10k", "e-mkc-10k", "e-am-pl"],
      check: {
        q: "What most often breaks a specified in relationship?",
        choices: [
          "A rival with a slightly lower price per kilogram",
          "Supply or quality failures, or a customer decision to add a second supplier",
          "Customers rotating suppliers every year as a rule",
        ],
        answer: 1,
        why: "Small price gaps rarely beat switching costs. Missed deliveries, batch variation and the customer's own risk policy are what open the door.",
      },
      ask: [
        "Of the specifications won five years ago, what share are still active, and how many now have a second source?",
        "A strong answer gives a count and names the reason for each loss: price, service, formula change or customer exit. A weak answer says relationships are strong.",
      ],
    },
    {
      id: "e-sales-roles",
      title: "Different people sell, specify and ship: key account, technical sales, brokers and distributors each own one step",
      concept: "Sales roles",
      definition:
        "A key account manager owns the relationship with a large customer: the price agreement, forecasts, complaints and the annual review. A technical or culinary salesperson owns the brief: a food scientist or trained chef who walks into the customer's kitchen or lab, understands the product and returns with samples. A broker, also called a manufacturers' representative, is an independent firm that sells for several manufacturers to distributors, chains or retailers and earns a commission on sales, without owning the stock. A distributor buys the product, stores it, and resells and delivers it to customers such as restaurants and cafes; it earns the difference between its buying and selling price. Small makers combine these roles in a few people, while large flavor houses split them into regional teams with their own targets. Incentives usually differ too: brokers earn a commission, while employees typically earn salary plus a bonus tied to their targets.",
      why: "Who sells a product decides who owns the customer. A broker's commission is a cost of sales that comes straight out of margin, while a distributor sets the price a cafe sees. A company that sells through intermediaries has less of a direct view of what its end customers want and how they see the brand.",
      example:
        "An Oregon State University Extension guide on using food brokers (EM 8922, December 2006) reports that broker commissions are a percentage of the wholesale price: up to 15% at the high end, around 5% to 7% on average, about 5% for a branded product and closer to 3% for private label. Brokers sometimes charge start up fees of $500 to $2,000 a month for around six months. It also notes that small niche manufacturers make up only about 5% of most brokers' revenue, so a small maker competes for attention with much larger clients. The figures are from 2006, so use them as an order of magnitude, not a quote.",
      amoretti: [
        ["Inferred", "Amoretti sells through its own web shop, to commercial buyers, and in categories (such as coffee shop syrups) where foodservice distributors are common. Which broker or distributor relationships it uses is not public."],
        ["Company says", "Its private label page lists a phone number and a contact form for direct sales conversations."],
      ],
      insider:
        "A key account manager's week alternates between internal and external work. Internally: forecast reviews with planning, a call with finance about a late invoice, a push on the lab to speed a sample. Externally: a monthly call with the customer's buyer, a visit to a plant, a quarterly business review with slides on service level and price. Technical salespeople spend more time on site. Brokers run on relationships and carry a call plan covering a territory of distributors and chains. Distributor sales reps in turn visit cafes and bakeries each week and carry order books on a tablet; when your product is not on their list, they cannot sell it. Each handoff, brief to sample to order to invoice, needs a name against it.",
      trap: "Assuming a broker is a distributor. A broker never buys or stores your goods and takes a commission. A distributor buys at its price and resells, so it takes margin and credit risk, and your customer relationship passes to it.",
      deeper:
        "The structure creates three tensions. Control: brokers and distributors may carry your competitors too, so their loyalty depends on commission and on how easy you are to sell. Information: when a distributor owns the customer, the maker sees sales out of the warehouse, not what each cafe bought, so demand signals arrive late and in aggregate. Cost: each layer takes a share, so a maker's net price after broker, rebate and freight is far below the invoice. The best producers build a few direct relationships with the largest accounts, use brokers to open new territories, and manage distributors with joint plans. A consultant should ask for a map of sales by route to market, with the cost of each route, and who the customer thinks it buys from.",
      jots: ["Broker sells; distributor buys and ships", "Key account holds the relationship", "Technical sellers own the brief", "Each layer takes a margin slice"],
      terms: [
        ["Key account manager", "The person who owns the relationship, pricing and renewals for one large customer."],
        ["Broker", "An independent sales agent paid a commission on sales, who never owns the product."],
        ["Manufacturers' rep", "A sales firm that represents several makers in a territory for commission."],
        ["Distributor", "A company that buys, stores and delivers goods to many customers and earns the price difference."],
      ],
      refs: ["e-osu", "e-am-pl", "e-mkc-10k"],
      check: {
        q: "A food broker takes a 5% commission on a sale to a distributor. What does the broker own?",
        choices: [
          "The inventory, since it handles the sale",
          "Nothing in the product: it earns a commission and the maker invoices the customer",
          "The customer relationship, for life",
        ],
        answer: 1,
        why: "A broker is paid for access and selling effort. Title, stock and invoice stay with the maker or pass to the distributor, depending on the deal.",
      },
      ask: [
        "What share of revenue goes through each route to market, and what does each route cost as a percent of sales?",
        "A strong answer lists direct, broker, distributor and online with revenue and total cost of each (commission, rebate, freight). A weak answer knows only the invoice price.",
      ],
    },
    {
      id: "e-distributors",
      title: "Distributors work on thin gross margins and huge volume, so they stock what customers ask for and bill makers for special prices",
      concept: "Distributors",
      predict: {
        q: "A distributor sells a syrup to a restaurant group at a contract price below the distributor's normal selling price. Who normally covers the difference?",
        choices: [
          "The distributor, as a cost of keeping the account",
          "The manufacturer, usually through a bill back or chargeback claim",
          "The restaurant group, which pays the gap later",
        ],
        answer: 1,
        why: "In foodservice, a maker authorizes a lower price for a named customer or buying group, and the distributor claims the gap back from the maker. It is routine, not an error.",
      },
      definition:
        "Foodservice distributors are the warehouses and trucks that supply restaurants, cafes and institutions. Broadline distributors such as Sysco, US Foods and Performance Food Group carry a wide range of products and deliver to customers on a fixed route schedule. Specialty distributors focus on one area, such as coffee and tea suppliers that serve cafes. Redistributors such as Dot Foods buy full truckloads from manufacturers, store them, and resell smaller mixed loads to other distributors, so a small maker can reach many regions through one shipment. A distributor earns gross profit on the spread between buying and selling price, often a cost plus markup, and it makes money only on volume. To win a particular customer, a maker may authorize a deviated price, a lower price for a named operator or buying group. The distributor then submits a bill back, also called a chargeback, to recover the difference. Makers also pay rebates and promotions, and receive payment on distributor terms.",
      why: "The distributor decides what a cafe can easily order and at what price, and the maker's net price is the invoice minus rebates, bill backs and freight. A maker that tracks only gross sales will overstate its real price and miss how much margin leaks through programs.",
      example:
        "Scale and margin are public for the big names. In fiscal 2024 (year ended June 29, 2024), Sysco reported sales of $78.8 billion and gross profit of $14.6 billion, a gross margin of about 18.5%. US Foods reported net sales of $37.9 billion and gross profit of $6.5 billion for fiscal 2024, about 17%, and said independent restaurant case volume rose 4.4%. Dot Foods describes itself as a redistributor that buys from manufacturers, stores products in distribution centers and delivers to distributors, which sell to retailers and foodservice businesses. These numbers show the model: a spread under 20 percent of sales on a vast flow.",
      amoretti: [
        ["Inferred", "Amoretti's products serve coffee shops and bakeries, which commonly buy through distributors. Which distributors carry Amoretti, and on what terms, is not public."],
        ["Illustrative", "Illustrative: if Amoretti sold a bottle to a distributor at a $5.62 maker price (a $3.37 cost and a 40% gross margin) and the distributor marked it up 25%, the cafe would pay about $7.02. Lab F builds this waterfall from its own defaults."],
      ],
      insider:
        "A distributor's category manager decides what gets listed, and a supplier's distributor manager spends time getting items listed and keeping them there. Their toolkit is a price file, a rebate schedule and a pile of claims. The accounts receivable team reconciles bill backs: each month the distributor sends a file of sales at deviated prices, and the maker's finance team checks it against authorized contracts, pays the valid claims and disputes the rest. In the field, the distributor's sales representative visits cafes each week and quotes the price on its own list. A supplier's marketing budget often goes to sales contests and listing fees that persuade that representative to suggest your product first.",
      fact: "Dot Foods is North America's largest food redistributor: it buys full truckloads from manufacturers, stores them, and sells mixed smaller loads to distributors so small makers can ship once and reach many regions.",
      trap: "Reading distributor sales as customer demand. A distributor may stock ahead of a promotion, or hold inventory against a price increase, so a spike in orders can reverse the next month without any change in what cafes drink.",
      deeper:
        "Three consequences follow. First, price integrity: if the same bottle is sold at different net prices through different programs, the maker needs a rule for who gets which price, or the lowest net price becomes everyone's expectation. Second, cash: distributors pay on terms, so every dollar sold to them sits in receivables until paid, and large chains with long terms can strain a small maker's cash (see Chapter F). Third, power: the largest broadliners are enormous (Sysco reported $78.8 billion of sales in fiscal 2024), so a delisting by one can cost a small maker a whole region. A consultant should ask for a bridge from list price to net price (rebates, bill backs, freight, promotions), by distributor, and for the accounts receivable days for each of them.",
      jots: ["Distributors earn spread on volume", "Bill backs fund special prices", "Redistributors let small makers ship once", "Net price sits below invoice"],
      terms: [
        ["Broadline distributor", "A distributor that supplies a wide range of food and supplies to restaurants and institutions."],
        ["Redistributor", "A company that buys from manufacturers in truckloads and resells smaller mixed loads to other distributors."],
        ["Deviated price", "A manufacturer authorized price below the distributor's normal price for a specific customer or buying group."],
        ["Bill back", "A claim from a distributor to a manufacturer to recover the difference on deviated priced sales; also called a chargeback."],
      ],
      refs: ["e-sysco", "e-usfoods", "e-dot", "e-deviated"],
      check: {
        q: "What is the best measure of the price a maker really earns from a distributor?",
        choices: [
          "The invoice price on the distributor's purchase order",
          "The invoice price minus rebates, bill backs, promotions and freight",
          "The price the cafe pays the distributor",
        ],
        answer: 1,
        why: "Invoice price ignores the programs that flow back to the distributor. Net price after those is what funds the maker's cost and profit.",
      },
      ask: [
        "Can you show the price bridge from list price to net price for your top three distributors?",
        "A strong answer shows rebates, bill backs and freight as percent of list for each distributor and names which are contract driven. A weak answer quotes list price only.",
      ],
    },
    {
      id: "e-pricing",
      title: "Price follows what the customer saves or earns, is quoted per pound, and is judged per serving",
      concept: "Pricing",
      definition:
        "There are two ways to set a price. Cost plus adds a margin to your cost: simple, fair looking, and blind to what the customer gets. Value pricing starts from what the product is worth to the customer, such as a flavor that makes a new drink launch on time, and what the next best choice costs. Most flavor sales sit between the two. Prices are usually quoted per pound, kilogram or gallon, because that is how a plant buys and ships. Customers judge cost per serving, which is the price divided by the number of drinks or portions made. A syrup that costs more per bottle can cost less per drink if it is stronger. Contracts often hold the price for a period, then allow price increases by notice letter, or link price to an index through a pass through clause that moves the price when a named raw material moves. Minimum order quantities (MOQ) protect the maker from tiny, unprofitable batches, and private label orders carry larger minimums because each is a custom run.",
      why: "Pricing is where cost, risk and value meet. A maker that prices by cost only gives away margin on products customers value highly, and one without pass through clauses carries all the commodity risk. Minimums and pack sizes decide whether a small order is worth the plant time.",
      example:
        "Amoretti's web shop lists a Premium syrup, 750 mL, at $12.99 with 94 servings per bottle, as observed in 2026. That is about $0.14 a serving at the consumer price. Its private label page states a minimum of 2000 units per flavor per pack size and 2000 to 4000 lbs for a custom item. McCormick's 10-K adds the timing problem: it responds to cost volatility through purchases for future delivery and \"customer price adjustments\", and notes that there \"has been, and there could continue to be, a difference between the timing\" of those adjustments and the cost increase hitting its results.",
      amoretti: [
        ["Company says", "Listed price for a 750 mL premium syrup: $12.99, with 94 servings per bottle, which works out to about $0.14 a serving. Prices on the shop change with promotions."],
        ["Company says", "Private label minimums: 2000 units per flavor per pack size; custom items 2000 to 4000 lbs depending on product mix."],
        ["Inferred", "Amoretti's contract price terms, increase notices and any pass through clauses are not public."],
      ],
      insider:
        "Pricing sits between sales, finance and the commodity buyer. The finance analyst builds a standard cost for each product, updated monthly. The commodity buyer warns when a raw material price moves. The sales leader then decides whether to send a price increase letter, which is a formal notice to customers that prices rise on a date, usually with a reason such as cost increases. A key account manager often calls the customer first, because the letter is easier to accept after a conversation. Pricing desks keep a rate card for small accounts and negotiate each large one. The hard conversation is a customer who asks for a price cut to match a competitor's quote: the answer depends on cost to serve, volume and how sticky the spec is.",
      trap: "Quoting and comparing prices only per pound or per bottle. A more concentrated syrup or paste can look expensive on a per bottle basis and cheap per drink. Compare cost in use, not cost on the invoice.",
      deeper:
        "Three pricing mistakes recur. One is flat discounts: giving every customer a volume tier without asking if the tier covers the cost of the order. The second is delayed increases: when the commodity moves in March and the contract allows a price change in July, margin is lost between, which Chapter F models. The third is false precision: a cost plus price built on last year's yield and overhead drifts away from the true cost. Better practice is a short list of price lists by segment, a documented rule for exceptions, and a pass through clause on the two or three raw materials that move most. A consultant should ask for price changes by customer for the last three years, and how much of each cost increase was recovered, how fast.",
      jots: ["Cost plus ignores customer value", "Quote per pound, judge per serving", "Increase letters lag the cost", "Minimums protect plant time"],
      terms: [
        ["Cost plus pricing", "Setting price as cost plus a target margin."],
        ["Value pricing", "Setting price from what the product is worth to the customer and the alternatives."],
        ["Pass through clause", "A contract term that moves price when a named cost or index moves."],
        ["MOQ", "Minimum order quantity: the smallest order a supplier will accept for a product or pack."],
      ],
      refs: ["e-am-shop", "e-am-pl", "e-mkc-10k"],
      check: {
        q: "A maker's flavor cost rose in March. The contract allows price changes each July. What is the likely result?",
        choices: [
          "No effect, because price increases always precede cost",
          "Margin falls between March and July, until the price catches up",
          "Customers share the cost increase equally, automatically",
        ],
        answer: 1,
        why: "Cost hits immediately; price changes only when the contract allows. The gap is a real loss, and Lab F lets you size it.",
      },
      ask: [
        "For each price increase in the last three years, how much of the cost increase did you recover, and how many months later?",
        "A strong answer gives recovery percent and lag per increase and names the customers that refused. A weak answer says increases were accepted.",
      ],
    },
    {
      id: "e-concentration",
      title: "A few big customers can carry most of the sales, and the stickiness that protects revenue also concentrates it",
      concept: "Customer concentration",
      definition:
        "Customer concentration is the share of sales that comes from the largest customers. It matters because the loss of one account, a price cut it forces, or a decision to dual source hits the whole company. Public companies such as McCormick and IFF state in their annual reports whether any customer passes 10% of sales, so the disclosure, or its absence, is a signal. Concentration is the other face of spec-in stickiness: a few big manufacturers and chains buy at enough scale to justify a technical team and a specified-in flavor, but they also hold the bargaining power, and each can ask for price concessions at renewal. Small makers often have a worse form of the problem, with one customer making up a quarter or more of revenue and no spare capacity or other buyers to replace it. The measure is simple: the top one, top three and top ten customers as a share of sales, and how that share has changed.",
      why: "Concentration determines how safe the revenue in Chapter F really is. A company with 20% margin and one customer at 30% of sales can lose its profit on one decision. Diversified sales across segments and regions lower that risk but often mean smaller average orders and higher selling cost.",
      example:
        "McCormick's 10-K for fiscal 2025 reports that Walmart, a Consumer customer, accounted for about 12% of consolidated sales, and PepsiCo, a Flavor Solutions customer, for about 12% (13% in both 2024 and 2023). The top three Flavor Solutions customers represented 49% of Flavor Solutions sales in 2025, 2024 and 2023. IFF's FY2024 10-K says no customer accounted for 10% or more of net sales and that its 25 largest customers, a majority of them multinational consumer products companies, together made up approximately 33% of sales in 2024. Both are very large, diversified companies. They still describe a few giants as a core risk.",
      amoretti: [
        ["Inferred", "Amoretti's customer concentration is not public. A family owned maker with distributors, web sales and private label could have a very different top ten share than a global flavor house, and that is a first question."],
        ["Illustrative", "Illustrative: if a $20 million company had one private label customer at 30% of sales and that customer left, the company would need to replace $6 million of revenue and still carry the plant cost that served it."],
      ],
      insider:
        "Finance builds a customer ranking each quarter: top ten by revenue and by gross profit. The lists often differ, because a large account at a low price can be less valuable than a mid sized account at full price. The key account manager of a top customer is usually one of the highest paid sales people and reports to a senior leader, since the relationship is a board level risk. Sales leaders set a diversification target, such as no account above a stated share, and the planning team checks that capacity can serve the biggest customer without starving the rest. Credit control watches large receivables, because a top customer's late payment can strain cash.",
      trap: "Treating loyalty and concentration as separate good news. A customer that is loyal because it is locked in also has the power to demand price at each renewal, and a long relationship with one buyer hides the risk until the buyer changes.",
      deeper:
        "The best test is by gross profit, not revenue, and by relationship age. Ask: what share of gross profit comes from the top three accounts, and for how long has each been a customer? A top customer that has been specified in for ten years across many products is safer than a new one with a single product. Another test is switching risk on the customer's side: does the customer have a second supplier already qualified? Contracts matter too: a three year agreement with volume commitments is worth more than a purchase order relationship. Finally, mitigation costs money. A maker that builds capacity for a top customer needs minimum volume commitments or a take or pay clause, which means the customer pays for unused capacity, or the investment is on the maker alone.",
      jots: ["Top one, three, ten share of sales", "Loyal customers hold bargaining power", "Measure by gross profit, not revenue", "Contracts beat purchase orders"],
      terms: [
        ["Customer concentration", "The share of sales that comes from the largest customers."],
        ["Top 10 share", "The percent of total sales made to the ten largest customers."],
        ["Take or pay", "A contract term where the customer pays for a minimum volume whether or not it takes it."],
      ],
      refs: ["e-mkc-10k", "e-iff-10k"],
      check: {
        q: "A flavor supplier says its largest customers are very loyal, so concentration is not a risk. What is the best response?",
        choices: [
          "Agree: loyalty removes the risk of losing the account",
          "Check gross profit share, contract terms and whether the customer has a second supplier qualified",
          "Ignore concentration and look only at average margin",
        ],
        answer: 1,
        why: "Loyalty built on switching cost also gives the customer bargaining power. The risk shows up in price at renewal, in contract terms and in the customer's backup supplier.",
      },
      ask: [
        "What share of revenue and of gross profit come from your top one, top three and top ten customers, and how long has each been a customer?",
        "A strong answer gives both shares for three years, with contract end dates. A weak answer gives only a revenue top ten.",
      ],
    },
  ],
  labs: [lab],
  sources: {
    "e-mkc-10k": [
      "McCormick · Form 10-K, fiscal year ended November 30, 2025",
      "Segment mix (Consumer 58% of sales, 67% of operating income), Walmart about 12% and PepsiCo about 12% (13% in 2024 and 2023), top three Flavor Solutions customers 49% of segment sales, relationships active for decades, sales via brokers and distributors, price adjustment timing.",
      "https://www.sec.gov/Archives/edgar/data/63754/000006375426000037/mkc-20251130.htm",
    ],
    "e-mkc-fy24": [
      "McCormick · Form 10-K, fiscal year ended November 30, 2024",
      "Consumer sales $3,849M, operating income $740M; Flavor Solutions sales $2,875M, operating income $330M, excluding special charges.",
      "https://www.sec.gov/Archives/edgar/data/63754/000006375425000005/mkc-20241130.htm",
    ],
    "e-iff-10k": [
      "IFF · Form 10-K, year ended December 31, 2024",
      "Core supplier list statement, no customer at 10% or more of 2024 sales, 25 largest customers about 33% of sales.",
      "https://www.sec.gov/Archives/edgar/data/51253/000005125325000013/iff-20241231.htm",
    ],
    "e-am-pl": [
      "Amoretti · Co-packing and private label services",
      "Private label and custom batch minimums, custom formulations, catalog size on that page, contact route for buyers.",
      "https://amoretti.com/pages/amoretti-food-beverage-co-packing-private-label-services",
    ],
    "e-am-press": [
      "Amoretti · News and press",
      "Company description: over 3,500 products, customers from Michelin-starred chefs to bakeries, breweries and consumers.",
      "https://amoretti.com/blogs/beverages/news-and-press",
    ],
    "e-am-shop": [
      "Amoretti · Web shop",
      "Listing for a 750 mL Premium syrup at $12.99 with 94 servings per bottle, as observed in 2026; prices change.",
      "https://amoretti.shop",
    ],
    "e-sysco": [
      "Sysco · Fourth quarter and fiscal 2024 results, July 30, 2024",
      "Sales $78.8 billion and gross profit $14.6 billion for fiscal 2024.",
      "https://investors.sysco.com/annual-reports-and-sec-filings/news-releases/2024/07-30-2024-130425605",
    ],
    "e-usfoods": [
      "US Foods · Fourth quarter and fiscal 2024 earnings release (Form 8-K exhibit 99.1, February 13, 2025)",
      "Net sales $37.9 billion, gross profit $6.5 billion, independent restaurant case volume up 4.4%.",
      "https://www.sec.gov/Archives/edgar/data/1665918/000166591825000015/usfd12282024ex991.htm",
    ],
    "e-dot": [
      "Dot Foods · What does Dot Foods do",
      "Company description of redistribution: buys from suppliers, stores, delivers to distributors.",
      "https://careers.dotfoods.com/discover-dot-blog/dot-foods-redistribution",
    ],
    "e-deviated": [
      "Pantry · What is deviated pricing",
      "Plain explanation of deviated prices and bill backs in foodservice; used for mechanism only, no figures.",
      "https://pantry.ai/resources/deviated-pricing-bill-backs",
    ],
    "e-osu": [
      "Oregon State University Extension · Using Food Brokers in the Northwest (EM 8922, 2006)",
      "Broker commission ranges, start up fees, and how small makers rank in a broker's revenue. Dated; use as an order of magnitude.",
      "https://ir.library.oregonstate.edu/xmlui/bitstream/handle/1957/20488/em8922.pdf",
    ],
    "e-ift": [
      "IFT · IFT FIRST annual event and expo",
      "Organizer and Chicago location of the food science trade show.",
      "https://www.ift.org/events/ift-first",
    ],
    "e-ibie": [
      "American Bakers Association · IBIE",
      "Triennial baking industry expo held in Las Vegas.",
      "https://www.americanbakers.org/events/ibie",
    ],
    "e-ibie25": [
      "IBIE · IBIE wins fastest growing non-annual show award",
      "IBIE 2025 drew 1,005 exhibitors and over 19,000 attendees from 96 countries.",
      "https://www.bakingexpo.com/press-releases/ibie-wins-grand-award-for-fastest-growing-non-annual-show-by-blended-growth",
    ],
    "e-nra": [
      "National Restaurant Association · NRA Show",
      "Restaurant and foodservice trade show at McCormick Place, Chicago.",
      "https://www.nationalrestaurantshow.com/",
    ],
    "e-coffeefest": [
      "Coffee Fest · Home",
      "Trade show series for coffee shop owners, roasters and baristas.",
      "https://www.coffeefest.com",
    ],
    "e-woc": [
      "Specialty Coffee Association · World of Coffee San Diego news",
      "World of Coffee is the SCA's trade show series; from 2026 its North American show, formerly Specialty Coffee Expo, runs as World of Coffee San Diego.",
      "https://sca.coffee/sca-news/tag/World+of+Coffee+San+Diego",
    ],
  },
};
