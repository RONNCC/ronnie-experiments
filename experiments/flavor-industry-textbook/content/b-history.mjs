import lab1 from "../labs/b-history.mjs";

export default {
  id: "B",
  slug: "history",
  title: "How we got here: from the spice trade to flavor houses to café syrups",
  topic: "History",
  intro:
    "Every layer on the Chapter A map has a date when it appeared. This chapter walks them in order: the spice trade that made a few grams of flavor worth a sea voyage, vanilla and the chemistry that copied it, the houses that grew out of the laboratory, the 1958 rules that made flavor a regulated product, the café syrups that created the specialty layer Amoretti sits in, and the consolidation and clean label pressure of the last two decades. Each step explains a feature of the industry today: why supply is concentrated, why natural is a legal word, why houses buy each other. It comes second because the chapters on science and strategy assume this history.",
  lessons: [
    {
      id: "b-spice-trade",
      title: "The first flavor business was moving small, valuable cargo from where it grew to where it sold",
      concept: "Spice trade",
      predict: {
        q: "In the 17th century the Dutch East India Company controlled the supply of nutmeg, mace and cloves. About how much more did it sell them for in Europe than it paid in Indonesia?",
        choices: ["About 1.5 times", "About 14 to 17 times", "About 100 times"],
        answer: 1,
        why: "Historians summarized on Wikipedia put the markup at 14 to 17 times the Indonesian price, for a time. A monopoly on a scarce origin lets a trader keep most of the gap between what a farmer is paid and what a buyer will pay.",
      },
      definition:
        "A **spice** is a dried plant part, such as a bark, seed, bud or root, used in small amounts to flavor food. The spice trade is the oldest flavor business. Growers in tropical places such as India and the islands of Indonesia sold spice to traders, who moved it in small, durable, high value loads across seas and deserts to buyers in Europe and beyond. The profit came less from growing than from controlling the route and the origin. In 1498 Vasco da Gama reached Calicut, India, by sailing around Africa, a route meant to outflank the Muslim merchants who had held the trade. In 1602 the Dutch state chartered the Dutch East India Company (the VOC), one of the first joint stock companies, with a 21 year monopoly on Asian trade. For a time it monopolised nutmeg, mace and cloves. Three business ideas run from there to today: high value per kilogram, supply concentrated in a few places, and profit for whoever sits between origin and buyer.",
      why:
        "Every modern ingredient company still earns money in the gap between origin and customer, still faces supply concentrated in a few places, and still competes on route, relationships and reliability. Seeing the pattern in the spice trade makes it easier to see in a vanilla contract or an almond paste price list. It also shows what the margin depends on: control of something scarce.",
      example:
        "The VOC was established on 20 March 1602 and was granted a 21 year monopoly on Asian trade. For a time it monopolised nutmeg, mace and cloves and sold them across Europe and in the Mughal Empire at 14 to 17 times the price it paid in Indonesia. It paid annual dividends that averaged about 18% of its capital for almost 200 years before going bankrupt and being dissolved in 1799. Its profits did not come from growing spice. They came from owning the ships, forts and contracts that stood between an island farmer and a European kitchen. Da Gama's first voyage shows the cost of that position: of his original crew of 170, only 55 men survived.",
      amoretti: [
        ["Reported", "Amoretti's recipes and catalog include a Pumpkin Spice Syrup and a Madagascar Bourbon Vanilla Bean Syrup, so spice and vanilla supply chains are inputs to its products."],
        ["Inferred", "Which origins, brokers and curing partners Amoretti buys from is not public, and it is one of the first sourcing questions a consultant would ask."],
      ],
      insider:
        "Today's spice trader is the procurement or commodities buyer. Their day: reading crop reports and price indices, calling brokers and growers, approving samples from a new origin, and deciding how much to buy now at a known price against waiting for the next harvest. They hand a purchase order to supply chain and a specification to quality, and they tell R&D when a grade is short. Their hardest calls are about timing and about trust in a supplier thousands of miles away.",
      fact: "Of Vasco da Gama's original crew of 170 on his first voyage to India and back in 1497 to 1499, only 55 men survived.",
      trap:
        "Assuming the profit was in the crop. In the spice trade, as in flavor today, the margin sat in the position between origin and buyer: the route, the contracts and the right to sell. A company with no control of anything scarce earns a trader's thin margin, not a monopolist's.",
      deeper:
        "For any ingredient business, ask who controls the route. It may be a broker with exclusive grower relationships, a curing partner in a single region, one port, or a long term contract with a farmers' cooperative. Concentration cuts both ways. Concentrated origins, such as Madagascar for vanilla or California for almonds, give buyers a small number of places to visit and a small number of weather events to fear. They also give those origins pricing power in a bad crop year. A consultant should ask for supplier concentration by input and for the contract terms behind each input, then ask what happens to cost, and to the customer's product, if the largest source fails for one season.",
      jots: ["Margin sits between origin and buyer", "Scarce origin gives pricing power", "High value per kilogram moves far", "Ask who controls the route"],
      terms: [
        ["Spice", "A dried plant part used in small amounts to flavor food."],
        ["Monopoly", "Control of supply by one seller, which lets it set price."],
        ["Joint stock company", "A business owned through shares that many investors can buy and sell."],
      ],
      refs: ["b-britannica-gama", "b-wiki-voc", "b-choices-vanilla", "b-almond", "b-am-vcr"],
      check: {
        q: "What did Vasco da Gama's 1498 voyage change for the spice trade?",
        choices: [
          "It let European buyers trade at the source by sea, going around the merchants who had controlled the older route.",
          "It started spice farming in Europe.",
          "It gave Portugal a legal monopoly on every flavor.",
        ],
        answer: 0,
        why: "Britannica says the aim was to open a sea route to Asia and to outflank the Muslims who had enjoyed a monopoly of trade with India and other eastern states.",
      },
      ask: [
        "Who controls your route to the raw material, and what happens to your cost and your customers if they stop?",
        "A strong answer names the supplier, broker or origin for each major input, says whether there is a contract and an alternate source, and gives a number for how many weeks of inventory covers a gap. It also says which customers could not be served if the main source failed.",
      ],
    },
    {
      id: "b-vanilla",
      title: "Vanilla showed that a flavor can be farmed, copied and made in a factory",
      concept: "Natural versus made",
      definition:
        "Vanilla comes from the cured pods of climbing orchids native to Mexico, Central America and northern South America. The Aztecs flavored a chocolate drink with it before the Spanish arrived. It is now grown in Madagascar, Mexico, French Polynesia, Réunion, Indonesia and elsewhere, but a green pod has no aroma. It gets it only after curing: a cycle of nightly sweating and daily sun for about 10 days, then four to five months of drying. The cured pod holds around 2% vanillin. Outside its native range the flowers must be pollinated by hand, which is one reason natural vanilla is among the most expensive spices. In 1841 Edmond Albius, a 12 year old enslaved boy on Réunion, devised the hand pollination method that made vanilla farmable outside Mexico. In 1874 Ferdinand Tiemann and Wilhelm Haarmann made vanillin from coniferin, a compound in pine bark, and began industrial production in Holzminden, Germany. Vanilla holds the whole industry in one story: a farm crop, a colonial supply chain, a chemical copy and a natural versus artificial divide.",
      why:
        "Vanillin shows the pattern behind most flavors: nature supplies a signature molecule in small amounts, chemistry makes the same molecule cheaply, and a price gap opens between the farmed version and the made version. Which one a company sells shapes its cost, its label claims, its supply risk and its brand story. The same choice appears for almonds, citrus, mint and cinnamon.",
      example:
        "Madagascar grew about 42% of world vanilla in 2018 to 2023 and Indonesia about 24%, and the top five producers made more than 85% of the world's supply, according to Choices magazine citing FAO. Production swings: it grew from 8.79 million pounds in 2000 to a peak of 20.56 million pounds in 2007, then fell to 16.38 million pounds in 2023, a drop of 20.3% from the peak. After Madagascar's output fell in 2000, prices rose and other countries planted vanilla; the extra supply then pushed prices down, discouraging some growers. A new vanilla plantation takes three to four years to start yielding, so supply responds to price slowly and overshoots.",
      amoretti: [
        ["Company says", "Amoretti's private label page lists Vanilla and Vanilla Concentrates among its featured product lines."],
        ["Reported", "A 2024 press profile's pumpkin spice latte recipe uses Amoretti's Madagascar Bourbon Vanilla Bean Syrup."],
        ["Inferred", "How much of Amoretti's vanilla comes from beans versus vanillin, and from which origins, is not public. It would show in its sourcing records and its label claims."],
      ],
      insider:
        "A vanilla buyer at an ingredient company watches Madagascar's weather and prices, and buys from exporters or curers months before the crop is cured. A flavorist or applications scientist chooses whether a product needs the several hundred compounds of a real extract or the single molecule of vanillin, and tastes both in the customer's base. Regulatory staff check what the label may say. Finance models the swing, because a price spike changes the margin on every product that carries the flavor.",
      fact: "Albius was 12 when he found the hand pollination method in 1841, and his technique is still used on nearly all vanilla grown today.",
      trap:
        "Believing vanillin and natural vanilla are the same thing because the label says vanilla. Natural vanilla extract is a mixture of several hundred compounds in addition to vanillin, which is why a bean extract and a vanillin solution taste different even though vanillin is a major flavor compound of the bean.",
      deeper:
        "The vanilla cycle is a template for any crop based flavor. Concentrated origin, a multiyear lag between price and new supply, and weather shocks, such as cyclones that frequently hit Madagascar, create booms and busts. Customers respond by reformulating toward vanillin or blends when natural prices spike, and returning to beans when prices fall or when shoppers pay for natural. A supplier that sits between crop and customer carries that risk unless it can pass it on. The questions to ask are the share of volume contracted at fixed prices, how quickly price changes pass to customers, and what portion of products could shift between natural and made versions without losing the customer.",
      jots: ["Curing makes the aroma, not the pod", "Hand labor sets natural vanilla's cost", "Vanillin copied one molecule, not all", "Supply overshoots after price spikes"],
      terms: [
        ["Vanillin", "The main flavor compound of vanilla, which can be extracted from beans or made by chemical synthesis."],
        ["Curing", "Sweating and drying harvested pods over weeks and months to develop their aroma."],
        ["Hand pollination", "Moving pollen between parts of a flower by hand, used on nearly all vanilla."],
        ["Bourbon vanilla", "A common trade name for Vanilla planifolia, the main vanilla species."],
      ],
      refs: ["b-britannica-vanilla", "b-wiki-albius", "b-wiki-vanillin", "b-choices-vanilla", "b-am-privatelabel", "b-am-vcr"],
      check: {
        q: "Why does natural vanilla extract taste different from a plain vanillin solution?",
        choices: [
          "Vanillin is a different molecule from the one in the bean.",
          "The extract contains several hundred other compounds in addition to vanillin.",
          "Vanillin has no flavor of its own.",
        ],
        answer: 1,
        why: "Vanillin is a major flavor compound of vanilla, but the extract carries several hundred others, and they shape its taste.",
      },
      ask: [
        "What share of your vanilla volume is bean based and what share is vanillin, and could customers tell the difference?",
        "A strong answer gives the split by product, explains the label claim each uses, and notes where substitution is possible without losing the customer. It also names the price at which the client would switch, and whether supply contracts allow it.",
      ],
    },
    {
      id: "b-houses",
      title: "Chemistry turned flavor from a farm trade into a laboratory business, and a few houses grew from it",
      concept: "House lineages",
      definition:
        "The oldest roots of the modern houses are a few European firms founded between 1874 and 1895. **Haarmann & Reimer** began with vanillin in 1874 in Holzminden, Germany, was a Bayer subsidiary from 1953, and merged with Dragoco (founded 1919) on 23 May 2003 to form **Symrise**. **Polak & Schwarz**, founded in Zutphen, the Netherlands, in 1889, merged with van Ameringen-Haebler in 1958 to form **IFF**. Chemist Philippe Chuit and businessman Martin Naef founded Chuit & Naef in Geneva in 1895; it became Firmenich and merged with DSM in 2023. **Givaudan** was founded as a perfumery in 1895, entered flavors in 1948 by buying Ersolko, and grew by acquisitions such as Tastemaker in 1997 and Quest in 2007. Patterns that repeat: a technical founder paired with a seller, a start in perfume or chemicals before flavor, and growth by buying competitors.",
      why:
        "Lineage explains where each house is strong and why they look like they do. It also explains why the industry is small at the top: each house is the result of decades of mergers, and each acquisition took a competitor off the board. For a smaller player, the history shows what a house wants to buy and what it leaves alone.",
      example:
        "Symrise's story in dates: vanillin synthesized in 1874, Haarmann & Reimer acquired by Bayer in 1953, Dragoco founded in 1919, the two merged in 2003, and Symrise bought the Diana Group in 2014 in a deal valued at around €1.3 billion including debt. Givaudan's story: founded 1895, moved to Geneva in 1898, entered flavors in 1948, bought Tastemaker in Cincinnati in 1997 (which made it the largest flavor company in the world, per Wikipedia), listed on the Swiss exchange in 2000 after Roche spun it off, and bought Quest International in 2007. These houses are all old companies assembled from many parts.",
      amoretti: [
        ["Company says", "Amoretti's founding team has the same pairing as the early houses: Jack Barsoumian with a background in cell molecular biology, brother Ara a chemical engineer, and Maral Barsoumian a marketing lead, per its older About page."],
        ["Inferred", "Founded in 1989, Amoretti started a century after the first houses. Its niche is the small lots and fast custom work that large houses do not prioritize. That is our reading, not a company statement."],
      ],
      insider:
        "People inside a house talk about heritage in practical terms. A Swiss house with fragrance roots will have a perfumery school culture and strong creative teams; a house with a spice and flavor heritage may be more tied to savory and ingredient trading. Integration after a merger fills a year of calendars: which plants to keep, which systems to merge, which customers to protect from sales force confusion. Sales teams often have to explain to a customer why its contact changed twice in three years.",
      fact: "Givaudan began in 1895 as a perfumery and entered flavors only in 1948, when it bought Ersolko SA.",
      trap:
        "Assuming the big houses are old, unchanged firms. Most are products of repeated mergers, so an old name often hides a recent combination: Symrise dates from 2003 and dsm-firmenich from 2023, even though their roots run back to 1874 and 1895.",
      deeper:
        "A house's origin predicts its strengths, with some caution. A house that began in perfume has creative and consumer product depth, and a house that grew from flavor and spice trading has strength with food manufacturers. After decades of acquisitions the differences blur, but they show in culture, in which businesses get investment, and in which customers feel looked after. When a client says it competes with a house, ask which business inside that house, because a house is several businesses under one name. Also ask which acquisitions the house has made in the client's niche, because a house that has bought one syrup brand may buy another.",
      jots: ["Founders paired chemists with sellers", "Several started in perfume, not food", "Growth came from buying rivals", "Old names hide recent mergers"],
      terms: [
        ["Haarmann & Reimer", "The German vanillin company founded in 1874, now part of Symrise."],
        ["Polak & Schwarz", "A Dutch spice and flavor firm founded in 1889 that merged with van Ameringen-Haebler to form IFF."],
        ["Lineage", "The chain of mergers and renamings that links a company to its founders."],
      ],
      refs: ["b-wiki-symrise", "b-wiki-iff", "b-wiki-firmenich", "b-wiki-givaudan", "b-dsmf-ar", "b-am-about-original"],
      check: {
        q: "Which statement about Symrise is correct?",
        choices: [
          "Symrise was founded in 1874 as a single company.",
          "Symrise was formed in 2003 by merging Haarmann & Reimer, whose roots go back to 1874, and Dragoco.",
          "Symrise began as a fragrance house in Geneva.",
        ],
        answer: 1,
        why: "The two companies, both based in Holzminden, merged on 23 May 2003. Haarmann & Reimer's roots in vanillin go back to 1874.",
      },
      ask: [
        "Which house businesses compete with you, and what has each bought in your niche?",
        "A strong answer names a business unit, not just a company, and lists recent acquisitions near the client's market. It then explains why a house would buy or ignore a niche player, for example because the niche is too small, too service heavy or too hard to integrate.",
      ],
    },
    {
      id: "b-regulation",
      title: "The 1958 law turned 'is this safe?' into a legal test, and the industry wrote its own answer",
      concept: "GRAS and FEMA",
      predict: {
        q: "In the United States, who decides whether a flavor ingredient counts as generally recognized as safe (GRAS)?",
        choices: [
          "Only the FDA, which approves each ingredient before it is sold.",
          "Qualified experts, which can include an independent panel set up by the flavor trade association. The FDA is given the information but does not formally approve the decision.",
          "Each company decides alone and tells nobody.",
        ],
        answer: 1,
        why: "GRAS requires general recognition of safety by qualified experts, which means others must be able to review the basis. FEMA's expert panel provides its decisions and evidence to the FDA, and FEMA states that the FDA's receipt of the information is not approval.",
      },
      definition:
        "The 1958 **Food Additives Amendments** to the U.S. Federal Food, Drug, and Cosmetic Act defined a **food additive** as a substance that is not generally recognized, among qualified experts, as safe for its intended use. Substances in use in food before 1 January 1958 could be shown safe through common use. A substance that is **generally recognized as safe (GRAS)** is exempt from the additive approval process. A company has two routes: apply to the FDA for additive status, or show GRAS status, either through the FDA's voluntary notification program or through a properly conducted determination by a private party. The flavor trade body FEMA (the Flavor and Extract Manufacturers Association of the United States) took action in 1959 with a survey of flavor ingredients in use and set up its first Expert Panel in 1960. The panel usually has six to eight scientists and evaluates flavor ingredients for use in human food.",
      why:
        "Regulation is a cost, a barrier and a credential at once. A flavor ingredient must have a legal route before it goes into a product. That favors firms with regulatory teams and safety data, which is part of why houses are large. It also gives customers comfort: a flavor made only from ingredients on the FEMA GRAS lists has a well known path in the United States.",
      example:
        "By 1979 FEMA had published GRAS lists up to number 12. FDA acknowledged the lists in Federal Register notices between 1976 and 1979, accounting for FEMA GRAS lists 3 through 12, and then stopped because of a change in agency priorities. International scientific committees also use the work: the Joint FAO/WHO Expert Committee on Food Additives has published group summaries on approximately 2,200 FEMA GRAS flavoring substances. The FEMA panel's standard is the same one the FDA requires, a \"reasonable certainty of no harm\", and the panel does not evaluate flavorings for tobacco products or e-cigarettes.",
      amoretti: [
        ["Company says", "Amoretti says many of its products are TTB approved for use in alcoholic drinks, some are Non-GMO Project Verified, and its facility is SQF and Kosher certified. FDA GRAS is one layer of a larger compliance map."],
        ["Company says", "Its FAQ states its products are for food, beverages and non tobacco products only and may not be used in any inhalable product, including e-cigarettes. Amoretti's warranties do not apply to such use."],
      ],
      insider:
        "A regulatory affairs specialist checks each ingredient in each formula against FEMA GRAS lists, U.S. rules in the Code of Federal Regulations, and the rules of each country where a customer will sell. They answer customer questionnaires about allergens, origins and certifications, and they write the statements that go on specification sheets. They sit between R&D, which wants to use a new ingredient, and sales, which has promised a customer a date. A new ingredient with no clear path costs months.",
      fact: "FEMA says members of its Expert Panel have never been employees of FEMA member companies, do not know which company applied for a review, and usually meet in person three times a year.",
      trap:
        "Believing GRAS means FDA approved. FEMA states that the FDA's receipt of information on its GRAS determinations does not constitute FDA approval. GRAS is a status reached by expert consensus, with the FDA able to challenge it.",
      deeper:
        "The structure matters to a consultant because it moves responsibility to the company. A firm that relies on FEMA GRAS listings relies on a program open to FEMA members through an application process. A firm that uses a self determined GRAS opinion carries the documentation burden itself. FDA also runs a voluntary GRAS notification program, which FEMA cites as FDA 1997 (62 Federal Register 18938). Ask any client which of its ingredients are on FEMA lists, which depend on private determinations, who holds the files, and what happens when a customer, a regulator or a retailer questions one. Also ask about each export market, because rules abroad differ.",
      jots: ["GRAS is expert consensus, not approval", "Industry panel reviews flavor ingredients", "Regulatory skill is a competitive asset", "Compliance is a larger map than GRAS"],
      terms: [
        ["Food additive", "A substance added to food that is not generally recognized as safe, which needs FDA approval."],
        ["GRAS", "Generally recognized as safe: a status reached by qualified experts, exempt from additive approval."],
        ["FEMA", "The Flavor and Extract Manufacturers Association of the United States, the flavor trade association."],
        ["Expert Panel", "The independent scientists FEMA convenes to assess flavor ingredients."],
      ],
      refs: ["b-fema-gras", "b-sciencedirect-gras", "b-am-privatelabel", "b-am-faqs"],
      check: {
        q: "A flavor ingredient is on the FEMA GRAS list. What does that tell you?",
        choices: [
          "The FDA formally approved it before sale.",
          "A panel of independent experts has judged it generally recognized as safe for its intended use, and the information was given to the FDA.",
          "It is legal in every country.",
        ],
        answer: 1,
        why: "FEMA GRAS status is a trade association panel's expert determination for use in the United States. The FDA receives the information but does not approve it, and other countries have their own rules.",
      },
      ask: [
        "Which of your ingredients rely on FEMA GRAS listings, and which rely on your own determinations?",
        "A strong answer gives a count by category, says where the files are kept and who owns them, and describes how a new ingredient gets reviewed before it is sold. It also lists the markets outside the United States where the same formulas are sold and who checks them.",
      ],
    },
    {
      id: "b-coffeehouse",
      title: "Cafés made flavor a bottled product, and Amoretti's pivot shows why selling the component beats selling the dish",
      concept: "Sell the component",
      definition:
        "Specialty ingredient brands grew when cafés, bakeries and bars wanted flavor without a flavor lab. Torani started in 1925 in San Francisco's North Beach with syrups for Italian soda, and its own blog says its vanilla syrup played a key role in creating the first flavored latte in the 1980s. Starbucks opened in 1971 as a coffee bean seller and went public in June 1992. By 2003 DaVinci Gourmet was a $25 million a year Seattle syrup maker that Kerry bought. In France, 1883 Maison Routin, until then an artisanal vermouth maker, won a Carrefour private label tender for syrups in 1976. Amoretti took a different path. It began in 1989 with one seasonal confection sold through department stores, found it sold mostly at Christmas, and broke it into almond paste and pistachio paste for bakeries, restaurants and chocolatiers. Customers then often said, in co-owner Maral Barsoumian's telling, \"We can't use this, but could you make this instead?\" Amoretti did. The principle is to sell the component that many customers use in many dishes, not the one dish.",
      why:
        "A component business turns a seasonal, single product risk into year round demand from many buyers. It also changes the work: instead of marketing one product, the company builds a catalog, a plant that can make many things in small lots, and a sales process that says yes to custom requests. Most specialty ingredient companies have a version of this story, and it explains both their strength, breadth and speed, and their weakness, complexity.",
      example:
        "Amoretti's first product, a pistachio marzipan center covered in almond marzipan, was sold through Nordstrom and Neiman Marcus but only really at Christmas. With three pallets of ingredients, one each of sugar, almonds and pistachios, and a few coins, the founders made almond and pistachio paste and drove up and down California selling it. A big break came from San Francisco chocolatier Joseph Schmidt Confections, which asked for a special nut butter as a filling and placed an order for 20,000 pounds. Maral Barsoumian says the company then grew by word of mouth, with no advertising. Later the catalog grew from a handful of items to thousands, as customers asked for products Amoretti did not yet make.",
      amoretti: [
        ["Company says", "Amoretti's older About page says that with only an almond and pistachio truffle to sell it found a large audience for the truffle's deconstructed ingredients, and that it slowly added items as accounts asked for them, from a handful to the thousands it makes now."],
        ["Reported", "The pistachio marzipan center, the Nordstrom and Neiman Marcus sales, the three pallets and the Joseph Schmidt order of 20,000 pounds come from Terra Firma and the Ventura County Reporter, in interviews with the founders. No years are given for the pivot or the order."],
        ["Inferred", "The sequence in the sources suggests the pivot came within a few years of 1989. This is our placement; treat it as approximate."],
      ],
      insider:
        "At the start, selling was the founders' job: Jack and Maral Barsoumian loaded the car with samples and visited bakeries, chocolatiers and ice cream makers from the San Fernando Valley to San Francisco, using the yellow pages as their list. Today the same work is split: account managers call on customers with samples, a test kitchen writes recipes and videos, a customer service team handles small orders, and an operations team decides what the plant makes. The handoff that matters is from a customer's request to a pilot batch, and how fast it happens.",
      fact: "When money ran short, Amoretti's founders had three pallets, one each of sugar, almonds and pistachios, and a few coins. They made almond and pistachio paste and sold it up and down California, per Terra Firma.",
      trap:
        "Treating the pivot as a grand strategy. It was survival, forced by a seasonal product and little cash. The strategy came afterward: saying yes to customer requests and building the catalog from them. The risk is that a catalog built on yes grows without a rule for saying no.",
      deeper:
        "Selling the component has consequences a consultant should test. Demand is spread across many customers, so no single product failure sinks the firm. But a catalog led by customer requests grows in complexity: Terra Firma reported over 2,500 products in 2021, VinePair over 5,000 in 2022, the Ventura County Reporter more than 3,500 in 2024, and Amoretti's current About page says over 3,500, so even the count is unclear. Each added product needs raw materials, labels, shelf life data and safety documents. Ask which requests became large products, which never sold, who decides what to add, and what the plant does with a 500 unit order that interrupts a 50,000 unit run. The best specialty companies have a filter for custom work. Ask for it.",
      jots: ["Components spread demand across customers", "Seasonal products carry cash risk", "Customer requests built the catalog", "Ask what rule says no"],
      terms: [
        ["Component", "An ingredient or intermediate that many customers use in many finished products."],
        ["Private label tender", "A retailer's call for suppliers to make products under the retailer's own brand."],
        ["Custom request", "A customer's order for a flavor or product not already in the catalog."],
      ],
      refs: ["b-torani", "b-wiki-torani", "b-wiki-starbucks", "b-davinci-fn", "b-davinci-pi", "b-routin", "b-am-about-original", "b-am-about", "b-am-terra", "b-am-vcr", "b-am-vinepair"],
      check: {
        q: "What does selling the component, not the dish, mean for Amoretti's economics?",
        choices: [
          "Selling the finished product at the highest possible price.",
          "Selling an ingredient that many customers use in many products, so demand is spread and recurring instead of tied to one seasonal item.",
          "Selling only raw nuts.",
        ],
        answer: 1,
        why: "The confection depended on one product and one season. Pastes and, later, flavors serve bakeries, chocolatiers, ice cream makers and others all year, which spreads the risk.",
      },
      ask: [
        "Which products came from a customer request, and what rule decides whether a request becomes a product?",
        "A strong answer gives examples of requests that became large products and requests that did not, names who decides, and gives a threshold, for example minimum annual volume or a committed customer. If there is no rule, the catalog is a cost center nobody manages, and a first task is to count products, sales and margin per product.",
      ],
    },
    {
      id: "b-consolidation",
      title: "Since 2003 the top of the industry has merged into a few houses, and customers pushed recipes toward clean label",
      concept: "Consolidation and clean label",
      definition:
        "The top of the industry has consolidated in a series of large deals. Symrise formed on 23 May 2003 from Haarmann & Reimer and Dragoco. Givaudan's purchase of Quest International closed on 2 March 2007 after U.S. and EU approval. In 2019 IFF announced a merger with DuPont's Nutrition & Biosciences business, valuing that business at $26.2 billion. The merger of DSM and Firmenich, announced in May 2022, became effective on 8 May 2023. Smaller deals fill in: Kerry bought the syrup maker Da Vinci Gourmet in 2003. At the same time customers, the big brand owners, pushed recipes toward **clean label**, an informal term for products whose ingredient lists shoppers find short and familiar. On 17 February 2015 Nestlé USA said it would remove artificial flavors and FDA certified colors from all its chocolate candy by the end of that year. Both trends move into Chapter G, where strategy and structure are examined.",
      why:
        "Consolidation changes bargaining power. Fewer houses mean fewer choices for a food maker, and larger houses can serve global accounts but pay less attention to small ones, which is the opening for specialty firms. Clean label changes what customers ask for: natural sources, shorter ingredient lists and the removal of certain additives. That pushes research budgets and raw material choices, and sometimes raises cost.",
      example:
        "Nestlé USA's 2015 announcement said that by the end of 2015 more than 250 products across 10 brands, including Butterfinger, Crunch and Baby Ruth, would be free of artificial flavors and FDA certified colors. In Crunch, it planned to replace artificial vanillin with natural vanilla flavor. In Butterfinger it planned to replace Red 40 and Yellow 5 with annatto. In June 2026 Nestlé USA reported that it had completed its goal of removing FD&C artificial colors across its U.S. food and beverage portfolio. The vanillin that Tiemann and Haarmann first made in 1874 was now, 141 years later, a label problem for a candy bar.",
      amoretti: [
        ["Reported", "VinePair quotes Amoretti account manager Dylan Guerineau saying that when Amoretti began selling to breweries around 2015 to 2016, \"Natural flavors were scary back then\"; the same article says Amoretti states its fruit products are made from natural fruits with no artificial flavoring or preservatives."],
        ["Reported", "The Ventura County Reporter lists claims that Amoretti's products contain no additives, high fructose corn syrup, stabilizers, preservatives or artificial ingredients. We have not tested those claims."],
        ["Inferred", "Clean label demand favors a company already selling natural pastes, purees and extracts, but it also raises the cost of proof: every claim needs supplier and lot documents."],
      ],
      insider:
        "A product developer at a food maker is told by marketing to remove an ingredient and must still hit the same taste, shelf life and cost. That request lands on a flavor supplier's application scientist as a brief: replace this component, keep this profile. Regulatory checks whether the replacement can be labeled the way marketing wants. Procurement tests whether enough of the natural source exists. Sales has to decide whether the project is worth running at a price the customer will pay.",
      fact: "Nestlé USA's 2015 pledge swapped artificial vanillin for natural vanilla flavor in Crunch, 141 years after Tiemann and Haarmann first synthesized vanillin in 1874.",
      trap:
        "Assuming consolidation means few competitors for everyone. The top consolidated, but Torani is still majority family owned, Monin is described as family owned, and Amoretti is family owned, so independent specialty brands remain a real alternative for customers.",
      deeper:
        "Both trends feed a consultant's central question for the final chapters: where can a midsize firm hold a position? Consolidation creates openings in service and speed, and clean label creates demand for documented natural ingredients, but each carries cost. Ask about customer exposure to any single house or brand owner, how many projects in the pipeline are clean label reformulations, and what share of margin they carry compared with legacy products. Also ask what a larger company would pay for. A buyer pays for customers, products, capacity and talent, and a family firm should know which of them it has.",
      jots: ["Top houses merged through 2023", "Brand owners drive clean label", "Natural claims need documents", "Mid size firms fill service gaps"],
      terms: [
        ["Consolidation", "A trend in which firms merge or buy each other until few large ones remain."],
        ["Clean label", "An informal term for products with short, familiar ingredient lists and fewer artificial additives."],
        ["Reverse Morris Trust", "A deal structure in which a business is spun off and merged with another company tax efficiently."],
        ["Reformulation", "Changing a product's recipe to meet a new goal, which needs new testing and label review."],
      ],
      refs: ["b-wiki-symrise", "b-wiki-givaudan", "b-wiki-iff", "b-dsmf-ar", "b-fn-dsmf", "b-davinci-fn", "b-nestle-2015", "b-fn-nestle-2026", "b-wiki-torani", "b-inc-torani", "b-difford-monin", "b-am-vinepair", "b-am-vcr"],
      check: {
        q: "What does Nestlé USA's 2015 announcement show about how clean label affects the flavor business?",
        choices: [
          "It changed packaging but not recipes.",
          "A brand owner's decision created a request down the chain: suppliers had to offer natural replacements that fit the taste and cost.",
          "It ended the use of vanillin in food.",
        ],
        answer: 1,
        why: "The pledge changed ingredient lists, so flavor and color suppliers had to supply alternatives, such as natural vanilla flavor for artificial vanillin and annatto for Red 40 and Yellow 5.",
      },
      ask: [
        "How exposed are you to one house or one brand owner, and how much of your pipeline is clean label reformulation?",
        "A strong answer gives customer concentration in revenue terms, names the largest houses as both suppliers and rivals, and gives the share of new projects driven by natural or clean label requests, with margin compared to legacy work. It also names what a buyer would value in the company.",
      ],
    },
  ],
  labs: [lab1],
  sources: {
    "b-britannica-gama": ["Britannica · Vasco da Gama", "Reached Calicut on 20 May 1498 by sailing around Africa; aim to outflank Muslim merchants; 55 of 170 crew survived.", "https://www.britannica.com/biography/Vasco-da-Gama"],
    "b-wiki-voc": ["Wikipedia · Dutch East India Company", "Established 20 March 1602; 21 year monopoly; 14 to 17 times price; dividends averaging about 18% for almost 200 years.", "https://en.wikipedia.org/wiki/Dutch_East_India_Company"],
    "b-britannica-vanilla": ["Britannica · Vanilla", "Native to Mexico and Central America; Aztec use; curing; 2% vanillin; hand pollination outside native range.", "https://www.britannica.com/plant/vanilla"],
    "b-wiki-albius": ["Wikipedia · Edmond Albius", "Invented the hand pollination technique in 1841 at age 12; Madagascar the chief producer.", "https://en.wikipedia.org/wiki/Edmond_Albius"],
    "b-wiki-vanillin": ["Wikipedia · Vanillin", "Tiemann and Haarmann synthesized vanillin from coniferin in 1874; natural extract has several hundred compounds.", "https://en.wikipedia.org/wiki/Vanillin"],
    "b-choices-vanilla": ["Choices (AAEA) · Sourcing vanilla closer to home", "Madagascar 42% and Indonesia 24% of world production 2018 to 2023; 2000, 2007 and 2023 volumes; three to four year planting lag.", "https://www.choicesmagazine.org/choices-magazine/submitted-articles/sourcing-vanilla-closer-to-home-market-potential-for-us-production"],
    "b-almond": ["Almond Board of California · Why California almonds lead the world", "California produces 80% of the world's almond supply.", "https://www.almonds.org/why-almonds/ca-advantage"],
    "b-wiki-symrise": ["Wikipedia · Symrise", "Haarmann & Reimer 1874, Bayer 1953, Dragoco 1919, merger completed 23 May 2003, Diana 2014.", "https://en.wikipedia.org/wiki/Symrise"],
    "b-wiki-iff": ["Wikipedia · International Flavors & Fragrances", "Polak & Schwarz 1889; IFF formed 1958; NYSE 1964; DuPont N&B merger announced 2019.", "https://en.wikipedia.org/wiki/International_Flavors_%26_Fragrances"],
    "b-wiki-firmenich": ["Wikipedia · Firmenich", "Founded as Chuit & Naef in Geneva in 1895; Fred Firmenich joined 1900.", "https://en.wikipedia.org/wiki/Firmenich"],
    "b-wiki-givaudan": ["Wikipedia · Givaudan", "Founded 1895; Geneva 1898; flavors 1948; Tastemaker 1997; Quest 2007.", "https://en.wikipedia.org/wiki/Givaudan"],
    "b-dsmf-ar": ["dsm-firmenich · Integrated annual report 2023, consolidated financial statements", "Merger effective on 8 May 2023.", "https://annualreport.dsm-firmenich.com/2023/financial-statements/consolidated-financial-statements.html"],
    "b-fema-gras": ["FEMA · About the FEMA GRAS program", "1959 survey, 1960 Expert Panel, GRAS concept, FDA notices 1976 to 1979, panel independence.", "https://www.femaflavor.org/gras"],
    "b-sciencedirect-gras": ["Food and Chemical Toxicology · The GRAS provision, the FEMA GRAS program and the regulation of flavors in the United States", "In 1960, shortly after the Food Additives Amendment, FEMA established its GRAS assessment program.", "https://www.sciencedirect.com/science/article/pii/S0278691520301241"],
    "b-torani": ["Torani · Cheers to 100 years", "Founded 1925 in North Beach, San Francisco; vanilla syrup and the first flavored latte in the 1980s.", "https://www.torani.com/blog/cheers-to-100-years-introducing-toranis-flavor-of-the-century"],
    "b-wiki-starbucks": ["Wikipedia · Starbucks", "Opened 30 March 1971 at Pike Place Market; Schultz CEO 1986 to 2000; IPO June 1992.", "https://en.wikipedia.org/wiki/Starbucks"],
    "b-davinci-fn": ["FoodNavigator-USA · Kerry consolidates US flavours position (2003)", "Kerry buys Da Vinci Gourmet and Crystals International for US$62 million.", "https://www.foodnavigator-usa.com/Article/2003/10/14/Kerry-consolidates-US-flavours-position"],
    "b-davinci-pi": ["Seattle Post-Intelligencer · Irish company buys Seattle syrup firm (2003)", "Da Vinci Gourmet described as a $25 million a year syrup maker.", "https://www.seattlepi.com/business/article/Irish-company-buys-Seattle-syrup-firm-1135323.php"],
    "b-routin": ["Wikipédia · Routin", "Founded 1883 in Chambéry; won Carrefour private label syrup tender in 1976.", "https://fr.wikipedia.org/wiki/Routin"],
    "b-nestle-2015": ["Nestlé USA via 3BL Media · Commits to removing artificial flavors and FDA certified colors (17 Feb 2015)", "250 products, 10 brands; natural vanilla flavor in Crunch; annatto in Butterfinger.", "https://www.3blmedia.com/news/nestle-usa-commits-removing-artificial-flavors-and-fda-certified-colors-all-nestle-chocolate"],
    "b-fn-nestle-2026": ["FoodNavigator-USA · Nestlé USA eliminates artificial colors (June 2026)", "Nestlé USA reports completing its goal of removing FD&C artificial colors.", "https://www.foodnavigator-usa.com/Article/2026/06/15/nestle-usa-eliminates-artificial-colors-as-part-of-broader-reformulation-overhaul"],
    "b-fn-dsmf": ["FoodNavigator · DSM and Firmenich complete dsm-firmenich merger (May 2023)", "Merger of equals announced in May 2022, completed May 2023.", "https://www.foodnavigator.com/Article/2023/05/09/dsm-and-firmenich-complete-dsm-firmenich-merger"],
    "b-wiki-torani": ["Wikipedia · R. Torre & Company (Torani)", "Founded 1925 by Rinaldo and Ezilda Torre; Italian soda for local cafés; owned by the founders' granddaughter and partly by employees through an ESOP.", "https://en.wikipedia.org/wiki/R._Torre_%26_Company,_Inc."],
    "b-difford-monin": ["Difford's Guide · Monin history", "Family owned company founded in Bourges, France, in 1912.", "https://www.diffordsguide.com/producer/1159/monin/history"],
    "b-inc-torani": ["Inc. · Torani's growth strategy (March 2026)", "The founders' family still holds a majority stake; Satori Capital took a minority stake and 10% of equity went into an ESOP in 2022.", "https://www.inc.com/jennifer-conrad/toranis-growth-strategy-no-layoffs-local-jobs-shared-ownership/91284581"],
    "b-am-about-original": ["Amoretti · About Amoretti (original page)", "Founding team roles, truffle, deconstruction into pastes, catalog growth.", "https://amoretti.com/pages/about-us-original"],
    "b-am-about": ["Amoretti · About Us", "Over 3,500 products; customer list.", "https://amoretti.com/pages/about-us"],
    "b-am-terra": ["Terra Firma · Maral Barsoumian, Amoretti (2021)", "Confection, department store sales, three pallets, pivot to pastes, 2,500 products.", "https://www.terrafirmamagazine.com/case-studies/maral-barsoumian-amoretti"],
    "b-am-vcr": ["Ventura County Reporter · More than a little love (2024)", "Pivot, yellow pages sales trip, Joseph Schmidt 20,000 pound order, 3,500 products.", "https://www.vcreporter.com/dining/more-than-a-little-love-family-biz-amoretti-is-committed-to-big-flavor-and-the/article_add14186-657b-11ef-83c3-4b080b1addf5.html"],
    "b-am-vinepair": ["VinePair · The Most Important Company in Craft Beer Makes Marshmallow Extract (2022)", "Brewery push from 2015, natural flavors were scary, over 5,000 products.", "https://vinepair.com/articles/craft-beer-makes-marshmallow-extract/"],
    "b-am-faqs": ["Amoretti · FAQs", "Use restriction: food, beverages and non tobacco products only.", "https://amoretti.com/pages/faqs"],
    "b-am-privatelabel": ["Amoretti · Co-packing and private label", "SQF, Kosher, Non-GMO claims; TTB approved products; Vanilla and Vanilla Concentrates collection.", "https://amoretti.com/pages/amoretti-food-beverage-co-packing-private-label-services"],
  },
};
