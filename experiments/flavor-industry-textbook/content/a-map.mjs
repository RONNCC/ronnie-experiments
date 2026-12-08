import lab1 from "../labs/a-map.mjs";

export default {
  id: "A",
  slug: "map",
  title: "The map: from farm to latte, every layer buys from one and sells to the next",
  topic: "Value chain",
  intro:
    "Before flavor chemistry, plants or selling, you need the map. This chapter follows one food dollar and one vanilla latte from the farm to the cup and names every layer between: growers, commodity processors, flavor houses, specialty ingredient brands, food makers and co-packers, distributors, cafés and shops, and consumers. It comes first in the bottom up order because every later chapter, how flavor is built, how a plant runs, how it is sold and how the money works, happens at one specific place on this map. A consultant who cannot say where a company sits cannot say who its customers, suppliers and rivals are. Amoretti is placed on the map as we go.",
  lessons: [
    {
      id: "a-food-dollar",
      title: "Most of a food dollar is earned after the farm gate",
      concept: "Food dollar",
      predict: {
        q: "In 2025, of each dollar Americans spent on food away from home (restaurants, cafés, bars), about how much went back to farms for the crops and livestock?",
        choices: ["About 7.5 cents", "About 25 cents", "About 50 cents"],
        answer: 0,
        why: "USDA ERS puts the farm share of a food away from home dollar at 7.5 cents in 2025. The other 92.5 cents pays for processing, transport, wholesale and, above all, the cooking, service, rent and labor inside the restaurant.",
      },
      definition:
        "The **food dollar** is a way of splitting one dollar of consumer food spending into who earned it. The U.S. Department of Agriculture's Economic Research Service (ERS) builds it from national input and output tables. The simplest cut is the **marketing bill**: the **farm share** is what farms received for the commodities in the food, and the **marketing share** is everything after the farm, meaning processing, packaging, transport, wholesale, retail and the restaurant itself. In 2025 the farm share of all domestically produced food was 12.6 cents and the marketing share was 87.4 cents. The split changes sharply with where the food is bought. For food at home, such as groceries, the farm share was 18.9 cents. For food away from home, such as restaurants and cafés, it was 7.5 cents, because a restaurant adds cooking, service, rent and labor. The farm share is gross: it is sales before the farm pays for seed, fuel and labor, so it is not farm profit. ERS also warns that its figures are national averages across all markets, so they will not describe any one product exactly.",
      why:
        "For a flavor or ingredient company, this is the first reality check on where value sits. Very little of the food system is farm commodity; most of the dollar pays for people, trucks, buildings and brands. An ingredient maker is paid out of the marketing share, so it competes with every other cost its customer carries. It grows when it helps customers earn more of that 87 cents: a drink that sells at a higher price, a product that lasts longer on the shelf, a bakery that makes more per tray.",
      example:
        "In 2025 U.S. consumers spent $2.51 trillion on food. Of the domestically produced part, food away from home was $1.16 trillion and food at home was $922 billion. Farms received $261.5 billion for commodities sold into the food system. The food services industry group alone added 35.5 cents of every food dollar, more than any other group, and workers across the system received 51.9 cents in salary and benefits. Inside a food away from home dollar, foodservices added 63.3 cents, and 40.3 cents of that was labor. Put plainly, the dollar that buys a latte mostly pays the person who made it and the room they made it in.",
      amoretti: [
        ["Company says", "Amoretti says it serves bakeries, ice creameries, chocolatiers, craft beverage makers, restaurants, hotels and bars, and also sells directly to consumers worldwide."],
        ["Inferred", "Amoretti is paid out of the marketing share. Its buyers are cafés, bakeries and food makers, not farms, and ERS does not show flavor as its own line: it sits inside food processing and the purchased inputs of foodservice."],
      ],
      insider:
        "Strategy and finance teams at large food companies, and market analysts at ingredient suppliers, typically pull the ERS Food Dollar tables (downloadable spreadsheets, updated each year) to size markets and to explain pricing. A key account manager uses a simpler version: before a pricing call, estimate what share of the customer's menu or shelf price the ingredient represents, because that number decides how hard the customer pushes back. The estimate then goes to finance, which turns it into a price floor and a walk away point.",
      fact: "In 2025 farms received 12.6 cents of each food dollar but kept only 6.8 cents as value added, because they spent 5.8 cents buying inputs from agribusiness, transportation, energy and other industries.",
      trap:
        "Reading farm share as farm profit, or marketing share as retailer profit. Both are shares of revenue, not income. The 87.4 cents pays wages, rent, trucks, packaging, taxes and interest as well as profit, and ERS says the shares do not match the profitability of the industries inside them.",
      deeper:
        "The Food Dollar has three bills that cut the same dollar differently. The marketing bill splits farm from everything else. The industry group bill shows value added by 13 groups, from crops to food retail to advertising. The primary factor bill shows who gets paid: salary and benefits (51.9 cents in 2025), property income (34.5), output taxes (7.3) and imported inputs. Use the bill that matches the question. How exposed is a client to commodity prices? Use the marketing bill. Where is labor inflation hurting? Use the primary factor bill. Two cautions. ERS rebuilt the model in March 2026, so numbers before and after are not directly comparable: the older series put the 2023 farm share at 15.9 cents. And every detailed account is an average. The thing to ask a client is which accounts their customers sit in, because a bakery product, a canned good and a café drink have very different farm shares.",
      jots: ["Farm share is gross, not profit", "Restaurants add the most after farm", "Flavor hides inside processing", "Match the bill to the question"],
      terms: [
        ["Food dollar", "One dollar of food spending, split by who earned each cent."],
        ["Farm share", "Cents of each food dollar that farms receive for commodities, before their own costs."],
        ["Marketing share", "Cents of each food dollar earned after the farm: processing, transport, wholesale, retail and restaurants."],
        ["Value added", "A business's sales minus what it pays other businesses for inputs; roughly what it contributes."],
        ["Food away from home", "Spending at restaurants, cafés and other places that serve prepared food."],
      ],
      refs: ["a-ers-summary", "a-ers-chart", "a-ers-doc", "a-ers-2023"],
      check: {
        q: "ERS reports a 2025 farm share of 12.6 cents per food dollar. What does that figure mean?",
        choices: [
          "Farms earned 12.6 cents of profit on each food dollar.",
          "Farms received 12.6 cents in sales for commodities, before paying for their own seed, fuel and labor.",
          "The other 87.4 cents is retailer and restaurant profit.",
        ],
        answer: 1,
        why: "The farm share is gross returns to farms for commodities linked to food. It says nothing about farm profit, and the marketing share pays wages, rent, transport and taxes, not only profit.",
      },
      ask: [
        "Which part of the food dollar do your customers sit in, and what share of their selling price is your ingredient?",
        "A strong answer names the channel first (grocery shelf, restaurant, bakery, beverage maker), then gives a share with a basis, for example the ingredient cost from a real recipe divided by the selling price. If the client cannot give one, that is the first analysis to build. Anchor it: in food away from home, 92.5 cents of each dollar is marketing share, so the ingredient is a small line inside a labor heavy price.",
      ],
    },
    {
      id: "a-chain-layers",
      title: "Every layer buys from the one below it and sells to the one above",
      concept: "Value chain",
      definition:
        "A **value chain** is the ordered list of businesses that each add something to a product on its way to a customer. For flavor, read it from the bottom. Growers raise the crop: almonds, vanilla orchids, citrus, sugar cane, coffee. **Commodity processors** turn the crop into something storable and tradable: cured vanilla beans, refined sugar, shelled nuts, roasted coffee. Ingredient makers, including the big flavor and fragrance houses, combine and concentrate raw materials into flavors for food makers. Specialty ingredient brands sell flavors in smaller lots with more service. Food and beverage makers, often called **CPG** (consumer packaged goods) companies, put ingredients into branded products, sometimes using **co-packers**, factories that make products for other brands. Distributors collect many makers' goods and deliver them to cafés, bakeries and restaurants. Stores and foodservice operators sell to consumers, who can also buy straight from a maker online, which is called **D2C**, direct to consumer. Each layer buys from the layer below and sells to the layer above, and any layer can skip another when it is worth it.",
      why:
        "The chain tells you who a company's customers, suppliers and rivals are. Two firms that look alike, a syrup brand and a flavor house, sit at different layers, buy different things and make money in different ways. Most strategy moves in this industry are a move up or down the chain: a maker that sells direct to consumers is skipping a distributor, and a house that buys a curing business is reaching toward growers.",
      example:
        "Take California almonds. The Almond Board of California says the state grows about 80% of the world's almonds, on more than 7,600 family run farms, most under 100 acres. Hullers and shellers process the nuts, and a paste maker grinds them with sugar. A press profile reports that Amoretti sources locally as much as it can, with California almonds and pistachios a staple, and that almond paste goes into croissants, cakes and filled Danishes. Now take vanilla. Madagascar grew about 42% of world supply in 2018 to 2023, and a pod has no aroma until it is cured, which Britannica says can take four to five months. One crop grown in a few places becomes one chain that fans out into thousands of products.",
      amoretti: [
        ["Reported", "Amoretti sits in the specialty ingredient brand layer: a press profile says it sources California almonds and pistachios as a staple and selects fruit and other components from around the world, then sells nut pastes, extracts, purees and syrups down the chain."],
        ["Company says", "It sells to bakeries, ice creameries, chocolatiers, craft beverage makers, restaurants, hotels and bars, and directly to consumers worldwide."],
        ["Inferred", "Because it sells on its own web store and Amazon, Amoretti skips the distributor layer for part of its volume. How much is not public."],
      ],
      insider:
        "Inside an ingredient company the chain shows up as the org chart. Procurement or commodity buyers face growers and processors, often through brokers, and watch crop reports and prices daily. R&D and applications teams face the customer's product developers. Sales faces the customer's buyers and distributor reps. Supply chain planners sit between them and turn sales forecasts into purchase orders upstream. Handoffs fail where the layers meet, for example when procurement buys the wrong grade because nobody told it that a customer changed a specification.",
      fact: "A vanilla pod has no aroma until it is cured, and the cured pod holds only around 2% vanillin. Curing and drying take four to five months.",
      trap:
        "Drawing the chain as a single straight line. Real chains branch and skip. A maker can buy from a processor directly or through a house, and a syrup brand can sell through a distributor, a web store and Amazon at the same time. Layers are also not always separate companies: one firm can sit in several of them.",
      deeper:
        "For each layer, ask three things: what is the unit of sale (kilogram, case, drum, bottle), what sets the price (a commodity index, a contract, a list price, a formula), and who holds the inventory. In commodity layers the price follows the market and the buyer's skill is timing. In flavor houses the price follows the project and the customer's cost of switching, because a flavor is built into a recipe. In distribution the price follows the cost to serve. A second order effect: when a layer consolidates, the layers on both sides lose bargaining power. A few large broadline distributors carry most foodservice volume, so a midsize brand that depends on them has little leverage, and upstream the same holds for makers that depend on one curing region or one crop.",
      jots: ["Each layer buys below, sells above", "Chains branch and skip layers", "Crops cluster in a few places", "Ask unit, price basis, inventory"],
      terms: [
        ["Value chain", "The ordered businesses that each add something before a product reaches a customer."],
        ["Commodity processor", "A business that turns a raw crop into a storable, tradable ingredient such as sugar or cured vanilla."],
        ["CPG", "Consumer packaged goods: branded food, drink and household products sold in packages."],
        ["Co-packer", "A factory that makes and packs products on contract for other companies' brands."],
        ["D2C", "Direct to consumer: a maker sells to the end user with no store in between."],
      ],
      refs: ["a-almond", "a-choices-vanilla", "a-britannica-vanilla", "a-vcr", "a-am-about"],
      check: {
        q: "A syrup brand sells through a distributor, its own web store and Amazon at once. What does that show?",
        choices: [
          "It is breaking the chain, because a product should travel one route only.",
          "Real chains branch: one product can reach customers by several routes.",
          "It means the brand is really a distributor.",
        ],
        answer: 1,
        why: "Chains are networks. A brand can use a distributor for reach into kitchens, a web store for small buyers and a marketplace for consumers, and each route has different margin and service needs.",
      },
      ask: [
        "Which layers does your company buy from and sell to, and which layer could skip you?",
        "A strong answer names two suppliers and two customer types by layer, then says what would let a customer go around the company: a big customer could buy flavor straight from a house, a small one could buy from a marketplace. It then asks what the company offers that a skipped layer cannot, such as speed, small lots or custom work.",
      ],
    },
    {
      id: "a-flavor-houses",
      title: "A few flavor houses sit between raw materials and almost every brand",
      concept: "Flavor houses",
      definition:
        "A **flavor house** makes flavors, and usually fragrances, and sells them to other businesses. It is not a brand a shopper knows. A **flavorist**, a trained blender, builds a flavor from many ingredients, natural extracts and synthesized molecules, to match a customer's brief, for example a strawberry that survives heating in a yogurt. The house sells the finished flavor, called a **compound**, by the kilogram, and the customer's plant adds a few grams per kilogram of product. The largest houses are Givaudan (Switzerland), IFF (United States), dsm-firmenich (Switzerland and the Netherlands) and Symrise (Germany). Others include Kerry (Ireland), Sensient (United States), Takasago (Japan) and Mane (France), and McCormick runs a Flavor Solutions segment beside its Consumer segment. Several sell fragrance as well, because the raw materials and chemistry overlap. Flavors are usually custom made and sold under confidentiality, so a food label shows only \"natural flavor\" or \"artificial flavor\", never whose.",
      why:
        "Houses set the technical standard for the industry: they own the chemistry, the sensory panels, the regulatory files and the relationships with the largest food and beverage makers. Everyone smaller sells either to those same customers in different formats, or to the customers that large houses do not serve well. Knowing the scale of houses tells you what a midsize player is up against and where it can still win.",
      example:
        "In 2025 Givaudan reported group sales of CHF 7,472 million: CHF 3,642 million in Taste & Wellbeing and CHF 3,830 million in Fragrance & Beauty. IFF's Taste segment sold $2,481 million. dsm-firmenich's Taste, Texture & Health sold €3,146 million. Symrise's Taste, Nutrition & Health segment sold €3,028 million. McCormick's Flavor Solutions segment sold $2,890 million. These are different currencies and different definitions, since some segments include texture, nutrition or pet food, so they show scale, not a league table. What they share is a customer base of food and beverage makers who buy a few grams of flavor per kilogram of product.",
      amoretti: [
        ["Inferred", "Amoretti is not a flavor house in the Givaudan sense. It sells in bottles, tubs and drums from 2 ounces to 3,300 pounds with no minimum order and publishes use levels, where houses typically sell custom compounds to large accounts under confidentiality."],
        ["Company says", "It makes extracts, compounds, artisan natural flavors and swirls, and says it is the secret ingredient in recipes of Fortune 500 sized companies. No such customer is named."],
      ],
      insider:
        "A flavorist's day is bench work: blending small trial quantities, tasting against a reference, adjusting, then tasting again after the sample is heated or stored. An application scientist makes the same flavor work in the customer's product, such as a beverage, a baked good or a yogurt. Sales owns the customer relationship and the brief, regulatory owns the paperwork that lets the flavor be used, and procurement buys the raw materials. The handoff that matters most is the brief: a vague brief becomes weeks of wasted samples.",
      fact: "Givaudan's 2025 Taste & Wellbeing sales fell 2.9% in Swiss francs but rose 2.4% like for like: the gap is currency, acquisitions and disposals, which is why industry reports quote both numbers.",
      trap:
        "Treating the big houses as the whole industry. The midsize and family firms that sell to bakeries, cafés and craft brewers are a different business with different customers, pack sizes and margins. They are covered in Chapter G.",
      deeper:
        "Segment figures hide the real question: what share of a house's sales is custom work for a few very large customers, and what share is its own catalog sold to many? Houses report in different currencies and group different businesses, so compare growth rates on a like for like basis and compare margins only after checking definitions. Houses also sit at both ends of the chain: they buy vanilla, citrus oils and botanicals from growers and processors, and they sell to the biggest brands. That gives them leverage in both directions, which is why consolidation among houses (Chapter G) is so closely watched. A consultant should ask any smaller player which houses it buys raw materials from and which it competes with at the customer, because they are often the same ones.",
      jots: ["Houses sell compounds by the kilogram", "Customers add grams per kilogram", "Labels hide whose flavor it is", "Segment numbers are not comparable"],
      terms: [
        ["Flavor house", "A business to business company that creates and sells flavors, often with fragrances."],
        ["Flavorist", "A trained specialist who builds flavors by blending many ingredients to a brief."],
        ["Compound", "A finished flavor blended from many ingredients, sold to a food maker."],
        ["Brief", "The customer's description of the flavor, the product it goes in, the processing and the target cost."],
        ["Like for like", "Growth with currency effects, acquisitions and disposals removed."],
      ],
      refs: ["a-givaudan-2025", "a-iff-2025", "a-dsmf-2025", "a-symrise-2025", "a-mccormick-2025", "a-wiki-givaudan", "a-wiki-sensient", "a-wiki-kerry", "a-takasago", "a-mane", "a-am-about", "a-vcr", "a-am-faqs"],
      check: {
        q: "Givaudan's Taste & Wellbeing sales fell 2.9% in Swiss francs in 2025 but grew 2.4% like for like. Which reading is right?",
        choices: [
          "The business shrank, and the like for like number is a spin.",
          "Underlying volume and price grew, and currency, acquisitions and disposals explain the gap.",
          "The two numbers measure different products.",
        ],
        answer: 1,
        why: "Like for like strips out currency, acquisitions and disposals. Both figures are true: one is what the franc reports, the other is the underlying trend.",
      },
      ask: [
        "Which flavor houses do you buy from, and which do you compete with at the same customer?",
        "A strong answer lists the houses by name and role: supplier of raw materials or base flavors, rival on a shared account, or both. It then explains what a customer gets from the smaller player that the house does not offer, such as speed on a custom request, small order sizes or direct access to a decision maker.",
      ],
    },
    {
      id: "a-specialty-brands",
      title: "Specialty ingredient brands turn a flavor into something a barista can pour",
      concept: "Specialty brands",
      definition:
        "Specialty ingredient brands buy or make flavor and sell it in forms a non specialist can use: a pump bottle of syrup, a tub of almond paste, a drum of fruit purée. They are the middle of the market, smaller than the global houses and larger than a roaster who bottles its own syrup. Examples include Torani (San Francisco, founded 1925), Monin (Bourges, France, 1912), 1883 Maison Routin (Chambéry, France, founded 1883, whose brand name is the founding year), DaVinci Gourmet (Seattle, bought by Kerry in 2003) and Amoretti (1989). They differ from houses in what they sell, which is a finished, labeled, ready to use product rather than a custom compound; in who buys, namely cafés, bakeries, bars and sometimes individuals; and in what the buyer pays for: consistency, short lead times, low minimums and a catalog to order from. A pump of syrup in a cup is the unit of sale the customer sees, not a kilogram of compound.",
      why:
        "This is the layer the case study lives in, and its economics are different from a house's. It carries a catalog of hundreds or thousands of products, serves many small accounts and often runs its own plant. Growth comes from adding customers and products, and the P&L is shaped by packaging, freight and service as much as by flavor. Seeing the layer clearly stops you from borrowing a flavor house's numbers for a company that is a brand and a bottler.",
      example:
        "DaVinci Gourmet rode the gourmet coffee wave in Seattle into what the Seattle Post-Intelligencer called a $25 million a year maker of flavoring syrups. It served specialty coffee chains, specialty food and grocery stores and foodservice outlets in more than 40 countries. In October 2003 Kerry, the Irish ingredients group, bought it together with Crystals International, a Florida maker of natural fruit and vegetable flavors, for US$62 million for the two companies. A syrup brand's value in that deal was its place on café counters and its distribution, not a secret chemistry. That reading is ours, but the deal price and customer list are on the record.",
      amoretti: [
        ["Company says", "Amoretti lists premium flavoring syrups, gourmet syrups and beverage infusions among its lines, sold to restaurants, hotels and bars and directly to consumers."],
        ["Reported", "A press profile gives Amoretti's own recipe: two pumps of beverage infusion (0.541 fluid ounces) in 12 ounces of soda water."],
        ["Inferred", "That is under 5% of the drink by volume, roughly 300 times the dose of the extract in Lesson 6. A syrup is a formulated product, so the comparison shows format differences, not a pricing gap."],
      ],
      insider:
        "A product manager at a specialty brand owns the catalog: which flavors to launch, which to cut, which pack sizes to offer. An account manager visits roasters, bakeries and breweries with samples and recipe ideas. The test kitchen or applications team writes recipes, because a customer that can make a drink the same way every time buys again. Operations decides what the plant can fill this week. The handoffs are about SKUs: every new flavor in every pack size is a code that planning, quality, packaging and sales all have to manage.",
      fact: "1883 Maison Routin's brand name is its founding year. Philibert Routin created a Chambéry vermouth in 1883, the firm stayed artisanal until 1976, and won a Carrefour private label tender for syrups that year.",
      trap:
        "Calling any syrup maker a flavor company with a flavor house's economics. A syrup is a formulated product in a package, and much of what a customer pays for is the sugar, bottle, pump, freight and service, not only the flavor. Compare it with houses on service model, not on flavor chemistry alone.",
      deeper:
        "Specialty brands live on three things: catalog breadth, speed to a custom request, and low minimums. Each costs money. Breadth multiplies SKUs, each with its own label, shelf life and safety documents. Speed requires pilot batches and an applications team. Low minimums mean more changeovers and small production runs. The questions to ask are SKU velocity (what share of SKUs produce 80% of revenue), the margin by pack size (a 2 ounce bottle versus a 3,300 pound tote), and what happens to the tail. A second pressure is the large house moving down: IFF's Tastepoint line, for instance, was launched to serve middle tier customers. The defensible position is the one a house cannot copy cheaply: close to the customer's kitchen, willing to run small batches and turn a custom request quickly.",
      jots: ["Brand plus bottler, not just flavor", "Catalog breadth costs SKUs", "Low minimums mean changeovers", "Houses are moving down market"],
      terms: [
        ["Specialty ingredient brand", "A mid sized maker that sells ready to use flavors, syrups and pastes under its own name."],
        ["SKU", "Stock keeping unit: one product in one pack size, with its own code."],
        ["Use level", "How much flavor is used, as a share of the finished product's weight or volume."],
        ["Private label", "A product made by one company and sold under another company's brand."],
      ],
      refs: ["a-torani", "a-monin", "a-routin", "a-davinci-fn", "a-davinci-pi", "a-davinci-jf", "a-am-about", "a-vcr", "a-wiki-iff"],
      check: {
        q: "Why is it risky to analyze a syrup brand using a flavor house's economics?",
        choices: [
          "Because syrup brands sell no flavor at all.",
          "Because a syrup brand sells a packaged, ready to use product, so packaging, freight, service and brand carry much of the price.",
          "Because houses are always more profitable than brands.",
        ],
        answer: 1,
        why: "A house sells a compound by the kilogram. A syrup brand sells bottles, pumps and service. Their cost structures and customers differ, so ratios do not transfer.",
      },
      ask: [
        "How many products do you sell, and how many of them produce most of the revenue?",
        "A strong answer gives a real count and a concentration figure, for example the top 200 SKUs produce 80% of revenue. It then names what the tail costs in inventory, changeovers and label changes, and whether the long tail serves a purpose such as winning accounts that also buy the top items.",
      ],
    },
    {
      id: "a-distribution",
      title: "Distributors earn pennies per dollar by putting everything on one truck",
      concept: "Distribution",
      definition:
        "Makers and operators rarely buy from each other directly. A **distributor** buys cases and pallets from thousands of makers, stores them and delivers mixed orders to restaurants, cafés, hospitals and schools. A **broadline** distributor carries the full range, from produce and proteins to paper and cleaning supplies, on one truck. A **specialty distributor** focuses on one category, such as seafood, bakery or beverages, and often knows it better. Retail works the same way under other names: grocery chains run their own warehouses. Upstream are CPG companies, which sell branded packaged goods, and co-packers, which make products on contract for other brands. For an ingredient company, a distributor is a route to thousands of small kitchens it cannot visit one at a time, and a gatekeeper that decides which items are stocked, listed in the catalog and put on a truck.",
      why:
        "Distribution decides whether a product reaches an independent restaurant at all. It also sets the price ladder: the maker's price, the distributor's margin and the operator's markup are stacked on each other, so a few cents of ingredient cost become dollars at the menu. A brand that depends on distributors lives under their terms, listing fees and rebates, and has to create demand on the kitchen side so the distributor wants to stock it.",
      example:
        "Sysco's fiscal year ended June 27, 2026: sales of $84.6 billion, gross profit of $15.6 billion (18.5%), operating income of $3.1 billion (3.7%), 333 distribution centers and about 670,000 customer locations. US Foods reported fiscal 2025 sales of $39.4 billion, a 17.4% gross margin and a 1.7% net margin, with more than 70 broadline locations. Performance Food Group reported $67.8 billion in fiscal 2026 and lists \"we operate in a low margin industry\" among its risks. Sysco's operating expenses were $12.5 billion, about 80% of its gross profit: most of the gross margin pays for trucks, drivers, warehouses and sales staff.",
      amoretti: [
        ["Company says", "Amoretti runs an authorized distributor sign up page that offers wholesale pricing and dedicated support."],
        ["Reported", "WebstaurantStore, an online restaurant supplier, lists Amoretti as a vendor and marks its Amoretti products as kosher."],
        ["Company says", "Private label and co-packing: the minimum is 2,000 units per flavor per pack size, and Amoretti does not fill hot or into glass."],
        ["Inferred", "The web store with no minimum serves small accounts directly. The distributor route is how it would reach kitchens that never visit a website. Which broadline distributors carry it is not public."],
      ],
      insider:
        "A foodservice sales rep at an ingredient company calls on chefs and owners to create demand, then hands the order to a distributor's sales rep, who sells and delivers it. Some makers use brokers, independent sales agents paid by commission, to cover territories. A distributor category manager decides whether a new item gets a code and shelf space, and asks what the maker will do to move it: samples, promotions, training. The handoff that fails is between the kitchen's yes and the distributor's code: an item chefs love can sit unlisted for months.",
      fact: "Sysco's fiscal 2026 operating expenses were $12.5 billion against $15.6 billion of gross profit: about 80% of every gross margin dollar went to trucks, warehouses and people.",
      trap:
        "Treating the distributor as the customer. The operator decides what to use and the distributor decides whether it is stocked. Selling only to distributors, with no pull from the kitchen, gets a product listed and then ignored. Selling only to kitchens leaves customers with no easy way to reorder.",
      deeper:
        "Sysco's and US Foods' gross margins of roughly 17 to 19 cents are averages over a mix. PFG says growth in independent restaurants \"generates higher gross profit due to additional services provided\", so distributors prize items that pull independents. Another force is private brands: Sysco Brand was 35.4% of U.S. broadline cases in fiscal 2026, so a midsize national brand can find itself replaced by the distributor's own label. For a consultant the key diagnostic is the margin waterfall: maker price, distributor fee, operator markup, and where the ingredient brand has pricing power. Ask whether the brand is a nice to have for the distributor or a reason chefs switch distributors.",
      jots: ["Broadline gross margin: 17 to 19 cents", "Operating margin is a few cents", "Pull from kitchens gets you stocked", "Private brands are the quiet rival"],
      terms: [
        ["Distributor", "A business that buys from many makers and delivers mixed orders to many customers."],
        ["Broadline", "A distributor that carries the full range of foodservice products on one truck."],
        ["Specialty distributor", "A distributor focused on one category, such as seafood or bakery."],
        ["Gross margin", "Sales minus the cost of goods sold, as a share of sales, before operating costs."],
        ["Broker", "An agent paid by commission to sell a maker's products to distributors and operators."],
      ],
      refs: ["a-sysco-2026", "a-usfoods-2025", "a-pfg-2026", "a-am-distributor", "a-am-webstaurant", "a-am-privatelabel"],
      check: {
        q: "A foodservice distributor reports an 18.5% gross margin. What does that mean?",
        choices: [
          "It keeps 18.5 cents of each sales dollar as profit.",
          "It keeps 18.5 cents of each sales dollar before paying for trucks, warehouses, people and other costs.",
          "It marks up every product by 18.5%.",
        ],
        answer: 1,
        why: "Gross margin is before operating costs. Sysco's operating margin was 3.7% and a markup of 18.5% on cost would be a different, smaller margin on sales.",
      },
      ask: [
        "Who sells your product to the end customer, and what does that party earn?",
        "A strong answer maps the route in dollars: maker price, distributor margin, operator markup. It also says what the company does to pull demand through, for example samples, recipes and training, and how dependent revenue is on any one distributor or marketplace.",
      ],
    },
    {
      id: "a-grams-tons",
      title: "Flavor is a few grams in a product, and it decides whether it sells",
      concept: "Use level",
      predict: {
        q: "A brewer adds Amoretti's marshmallow extract to a beer. About what share of the beer's weight is the extract, according to Amoretti's recommended drink use level?",
        choices: ["About 5%", "About 0.5%", "About 0.01 to 0.02%"],
        answer: 2,
        why: "Amoretti lists a drink use level of 0.01 to 0.02 percent for this extract, which it translates as about 1.5 to 3 ounces by weight for 111 gallons.",
      },
      definition:
        "Flavor is the smallest line in the recipe and often the first reason a shopper buys. A **use level** is the dose: the share of the finished product's weight that the flavor makes up. Amoretti's marshmallow extract lists a food use level of 1 percent and a drink use level of 0.01 to 0.02 percent, which Amoretti translates as about 1.5 to 3 ounces by weight for 111 gallons. Different forms dose differently. In Amoretti's own ladder, an extract is the most concentrated, a compound is a little less and contains real fruit, an artisan flavor is less concentrated again, and a swirl is the weakest and used freely. A syrup is dosed by volume instead: Amoretti's seltzer recipe is two pumps, 0.541 fluid ounces, in 12 ounces of soda water. The amounts are small, but the customer cannot swap the flavor casually, because it is the taste, and the taste is what the buyer comes back for. In short: grams that decide tons.",
      why:
        "This is the economic heart of the industry. A flavor supplier is paid per kilogram of compound, but its value to the customer is measured in whole batches of finished product: a bad flavor can sink a launch of thousands of tonnes, and a good one can carry a brand. That gap explains why customers pay for service, consistency and samples, why switching suppliers is slow and risky, and why price comparisons per kilogram can mislead.",
      example:
        "Amoretti's marshmallow extract, item 1010, lists a drink use level of 0.01 to 0.02 percent. For one 12 fluid ounce drink, about 355 grams of liquid, that is roughly 0.04 to 0.07 grams of extract, tens of milligrams (our arithmetic). Yet VinePair's 2022 report on craft brewing quotes a brewer saying new releases with Amoretti in them draw \"lines out the door\", and another calling an Amoretti flavor \"the heart and soul of our beer\". Illustrative: if the flavor cost a brewer 2 cents a can and the can sold for 3 dollars, flavor would be well under 1 percent of the price and close to 100 percent of the reason the can sells.",
      amoretti: [
        ["Company says", "Amoretti lists use levels for extracts (for example 0.01 to 0.02 percent in drinks) and says its products are \"many times more concentrated than similar products.\""],
        ["Company says", "Its FAQ strongly recommends a digital gram scale, since eyeballing concentrated flavors is hard to repeat."],
        ["Reported", "Maral Barsoumian describes Cappuccino Tiramisu Compound #311: a customer making tiramisu cakes for an airline sent a two ounce sample when an imported coffee paste was stuck in customs. The team reverse engineered it overnight, shipped at 5 a.m., and it became the top selling flavor."],
      ],
      insider:
        "An applications scientist or R&D technician works at a bench with a gram scale: dosing the flavor into the customer's base, tasting it after heat, freezing or storage, and adjusting by tenths of a percent. A QA analyst checks that each lot matches the reference. A customer service rep logs sample requests, and a salesperson learns the customer's target cost per serving so the dose fits it. The handoff is the tasting panel: a flavor that wins on the bench can still lose in the customer's plant if the process changes how it behaves.",
      fact: "Amoretti's FAQ tells even home cooks to buy a digital gram scale: its extracts, compounds and colors are concentrated enough that a recipe can taste great once and be impossible to repeat.",
      trap:
        "Concluding that flavor is a cheap commodity because the dose is tiny. A small dose does not mean a small bill: price per kilogram can be high and large buyers negotiate it hard. Share of cost varies by product and must be measured in the recipe, not assumed.",
      deeper:
        "The gap between dose and decision creates three consultant level questions. First, what is the flavor's share of the customer's cost of goods and of its price? That sets the price a customer will tolerate before it reformulates. Second, what does switching cost the customer? New flavor means new sensory testing, shelf life studies and label review, so incumbents are sticky. Third, what does the supplier do when a customer's brief is incomplete, as in the airline tiramisu rescue? Speed and tasting skill are the product. Watch also for the opposite misreading: a company that sells to bakeries at 1 percent food use levels has a different cost to serve than one selling to brewers at 0.01 percent, because drums last differently and reorder rhythms differ.",
      jots: ["Dose is tiny, impact is huge", "Concentration ladder: extract to swirl", "Switching flavors triggers retesting", "Speed on custom briefs wins accounts"],
      terms: [
        ["Use level", "The dose of flavor as a share of the finished product's weight."],
        ["Extract", "A highly concentrated flavor, usually without fruit pieces."],
        ["Compound", "A concentrated flavor paste that can contain real fruit or other solids."],
        ["Reformulation", "Changing a product's recipe, which usually triggers new testing and label review."],
      ],
      refs: ["a-am-marshmallow", "a-am-faqs", "a-vinepair", "a-vcr"],
      check: {
        q: "A flavor is 0.02 percent of a drink by weight. What is the best conclusion for a supplier's pricing power?",
        choices: [
          "None, because something that small is a commodity.",
          "It can be substantial, because the flavor is a small share of cost but a large share of why the product sells.",
          "It is determined only by price per kilogram.",
        ],
        answer: 1,
        why: "Share of weight and share of purchase decision are different things. Pricing power depends on how much the customer's sales depend on the taste, and on what it costs to switch.",
      },
      ask: [
        "What is your ingredient's share of the customer's cost of goods, and what would it cost them to switch?",
        "A strong answer gives the share from an actual recipe and a switching cost made of concrete items: retesting, shelf life studies, label changes, risk to a launch. It then ties price decisions to those, rather than to what a competitor charges per kilogram.",
      ],
    },
    {
      id: "a-four-worlds",
      title: "Four customer worlds buy the same flavor in four different ways",
      concept: "Customer worlds",
      definition:
        "**B2B** (business to business) means a company sells to other companies. **B2C** (business to consumer) means it sells to individuals. Flavor is mostly B2B, but not every buyer acts alike. Four customer worlds matter. In the first, industrial food and beverage manufacturers buy flavor by the drum or tote to a written specification, on contracts that often run a year or more, and the buyers are procurement and R&D teams. In the second, foodservice operators, meaning cafés, bakeries, restaurants, hotels and bars, buy through distributors or directly, in bottles, tubs and pails, and care about consistency and speed. The buyer is a chef, owner or manager. In the third, retail sells flavor through a grocery or online store, where a category manager decides what is stocked and the shopper decides what sells. In the fourth, the home cook buys a bottle, often online. The same flavor can be sold into all four, but price, pack size, service and sales motion differ.",
      why:
        "Each world has its own order size, margin, payment terms, lead time and risk. Big industrial accounts are few and concentrated, so losing one hurts. Small and home buyers are many and need handling per order. The mix of worlds in a company's sales largely decides its profit and what it must be good at. A consultant who asks for revenue and margin by world, rather than for a company total, learns far more.",
      example:
        "Amoretti shows the range in one catalog. A press profile reports pack sizes from 2 ounce bottles to 3,300 pound totes with no minimum purchase. Its private label service needs at least 2,000 units per flavor per pack size. It sells retail and wholesale packs on its own site, and has sold on Amazon since 2011. During COVID, co-owner Maral Barsoumian told Terra Firma that people stuck at home used its products to recreate restaurant items, and that the company grew during the pandemic. At the national level, ERS shows how big the two main worlds are: food away from home was $1.16 trillion in 2025 and food at home $922 billion.",
      amoretti: [
        ["Company says", "Amoretti's FAQ says it has never had a minimum order and that drums and totes are ordered by phone; its distributor page invites authorized distributors."],
        ["Reported", "Terra Firma (2021) quotes Maral Barsoumian saying the product variety and the versatility of the business model let the company survive and grow during COVID, with home users trying things they had had in restaurants."],
        ["Inferred", "Amoretti touches all four worlds: industrial through private label, foodservice through distributors and direct accounts, retail through marketplaces, and home through its web store and Amazon. Revenue by world is not public."],
      ],
      insider:
        "Different people own each world. A key account manager looks after a few industrial customers, often with a technical colleague, and lives in contracts, specifications and annual price talks. A foodservice rep or broker covers chefs and distributors. An e-commerce manager runs the web store and marketplace listings: titles, photos, reviews, price. Customer service handles every small order, and its call volume is a measure of how much of the business is small buyers. The handoff problem is price: the same item in four places with different prices sets up channel conflict.",
      fact: "Amoretti says it has never required a minimum order: the same company that sells a 2 ounce bottle to a home baker sells drums and totes to manufacturers by phone.",
      trap:
        "Treating demand as one market. An event such as COVID can hit one world, restaurants, while helping another, home cooking. A company that reports only its total sales will not see the shift, and its plants and inventory may be set up for the wrong mix.",
      deeper:
        "The four worlds create channel conflict. If a home buyer sees a bottle on Amazon at a price below what a distributor charges a café, the distributor notices. Pack architecture matters too: the same flavor needs different packs, labels and paperwork for foodservice and retail, and each pack is another SKU. Payment terms differ: industrial and distributor customers pay on terms, consumers pay at checkout, so mix changes working capital. The right analysis for Chapter E and F is revenue, gross margin and cost to serve by world, then a view on which worlds to grow. For a family firm, the unspoken question is which world the founders understand best.",
      jots: ["Four worlds, four sales motions", "Mix decides margin and risk", "Shocks hit worlds differently", "Same item, four prices, conflict"],
      terms: [
        ["B2B", "Business to business: one company sells to other companies."],
        ["B2C", "Business to consumer: a company sells to individual people."],
        ["Channel conflict", "A clash that occurs when one product is sold by several routes at different prices."],
        ["Pack architecture", "The set of pack sizes and formats a product is sold in."],
      ],
      refs: ["a-am-faqs", "a-vcr", "a-terra", "a-am-privatelabel", "a-am-distributor", "a-ers-summary"],
      check: {
        q: "When restaurants close and people cook at home, what happens to a flavor maker that sells into all four customer worlds?",
        choices: [
          "All four worlds fall together.",
          "Demand shifts between worlds, so the mix matters as much as the total.",
          "Only industrial manufacturers are affected.",
        ],
        answer: 1,
        why: "Foodservice demand can fall while home use rises. A company's total can hide a large shift, so revenue by customer world is the first thing to ask for.",
      },
      ask: [
        "What are your revenue and gross margin in each customer world?",
        "A strong answer gives all four, or says plainly which are not tracked. It notes the share of revenue in the largest world and the top few accounts, and says how the mix changed in the last three years. If the company cannot split revenue this way, building that view is week one of the engagement.",
      ],
    },
  ],
  labs: [lab1],
  sources: {
    "a-ers-summary": ["USDA ERS · Food Dollar, summary findings (updated Nov 2026)", "2025 farm share 12.6 cents, food at home 18.9, away from home 7.5; spending totals; industry group and primary factor bills; new model since March 2026.", "https://www.ers.usda.gov/data-products/food-dollar/summary-findings"],
    "a-ers-chart": ["USDA ERS · Farms receive greater share of spending on food at home than away from home", "Chart of Note, Dec 2026: 2025 farm and marketing shares for food at home and food away from home.", "https://www.ers.usda.gov/data-products/charts-of-note/115687"],
    "a-ers-doc": ["USDA ERS · Food Dollar, documentation", "Definitions of farm share, marketing share, value added and the 13 industry groups; figures are national averages and do not measure profitability.", "https://www.ers.usda.gov/data-products/food-dollar/documentation"],
    "a-ers-2023": ["USDA ERS · Farm share of U.S. food dollar decreased one-tenth of a cent in 2023 (Chart of Note, Nov 2024)", "Previous model: 2023 farm share 15.9 cents.", "https://www.ers.usda.gov/data-products/charts-of-note/110378"],
    "a-almond": ["Almond Board of California · Why California almonds lead the world", "California produces 80% of the world's almond supply; more than 7,600 family run farms.", "https://www.almonds.org/why-almonds/ca-advantage"],
    "a-choices-vanilla": ["Choices (AAEA) · Sourcing vanilla closer to home", "Madagascar about 42% of world vanilla production, 2018 to 2023, citing FAO.", "https://www.choicesmagazine.org/choices-magazine/submitted-articles/sourcing-vanilla-closer-to-home-market-potential-for-us-production"],
    "a-britannica-vanilla": ["Britannica · Vanilla", "Origin of vanilla, curing, four to five months of drying, about 2% vanillin in cured pods.", "https://www.britannica.com/plant/vanilla"],
    "a-givaudan-2025": ["Givaudan · 2025 full year results", "Group sales CHF 7,472 million; Taste & Wellbeing CHF 3,642 million; like for like versus Swiss franc growth.", "https://www.givaudan.com/media/media-releases/2026/2025-full-year-results"],
    "a-iff-2025": ["IFF · Fourth quarter and full year 2025 results", "Taste segment net sales $2,481 million for 2025.", "https://ir.iff.com/news-releases/news-release-details/iff-reports-fourth-quarter-and-full-year-2025-results"],
    "a-dsmf-2025": ["dsm-firmenich · Full year 2025 results", "Taste, Texture & Health net sales €3,146 million for 2025.", "https://www.dsm-firmenich.com/en/our-company/news/press-releases/2026/dsm-firmenich-reports-full-year-2025-results.html"],
    "a-symrise-2025": ["Symrise · Corporate report 2025, group management report", "Taste, Nutrition & Health segment sales EUR 3,028 million in 2025.", "https://symrise.com/corporatereport/2025/home/Symrise_GB25_Lagebericht_EN_geschuetzt.pdf"],
    "a-mccormick-2025": ["McCormick · 2025 financial results", "Flavor Solutions segment net sales $2,890 million; Consumer segment $3,950 million.", "https://ir.mccormick.com/news-releases/news-release-details/mccormick-reports-strong-2025-financial-results-and-provides"],
    "a-wiki-givaudan": ["Wikipedia · Givaudan", "Custom made flavors sold under confidentiality; company history.", "https://en.wikipedia.org/wiki/Givaudan"],
    "a-wiki-sensient": ["Wikipedia · Sensient Technologies", "Global maker of colors, flavors and fragrances based in Milwaukee.", "https://en.wikipedia.org/wiki/Sensient_Technologies"],
    "a-wiki-kerry": ["Wikipedia · Kerry Group", "Irish taste and nutrition ingredient company.", "https://en.wikipedia.org/wiki/Kerry_Group"],
    "a-wiki-iff": ["Wikipedia · International Flavors & Fragrances", "Tastepoint by IFF launched to serve middle tier customers.", "https://en.wikipedia.org/wiki/International_Flavors_%26_Fragrances"],
    "a-takasago": ["Takasago International · Corporate site", "Japanese flavor, fragrance and fine chemicals company.", "https://www.takasago.com/en/"],
    "a-mane": ["Mane · Corporate site", "French family owned flavor and fragrance company.", "https://www.mane.com/"],
    "a-torani": ["Torani · Cheers to 100 years", "Founded 1925 in San Francisco's North Beach; vanilla syrup and the first flavored latte in the 1980s.", "https://www.torani.com/blog/cheers-to-100-years-introducing-toranis-flavor-of-the-century"],
    "a-monin": ["Difford's Guide · Monin history", "Founded in 1912 by Georges Monin in Bourges, France.", "https://www.diffordsguide.com/producer/1159/monin/history"],
    "a-routin": ["Wikipédia · Routin", "Founded 1883 in Chambéry; Carrefour private label syrup tender in 1976.", "https://fr.wikipedia.org/wiki/Routin"],
    "a-davinci-fn": ["FoodNavigator-USA · Kerry consolidates US flavours position (2003)", "Kerry buys Da Vinci Gourmet and Crystals International for US$62 million.", "https://www.foodnavigator-usa.com/Article/2003/10/14/Kerry-consolidates-US-flavours-position"],
    "a-davinci-pi": ["Seattle Post-Intelligencer · Irish company buys Seattle syrup firm (2003)", "Da Vinci Gourmet described as a $25 million a year syrup maker.", "https://www.seattlepi.com/business/article/Irish-company-buys-Seattle-syrup-firm-1135323.php"],
    "a-davinci-jf": ["Just Food · Kerry acquires Da Vinci Gourmet and Crystals International (2003)", "Da Vinci served specialty coffee chains, specialty food and grocery stores and foodservice outlets in more than forty countries; US$62m for both.", "https://www.just-food.com/news/ireland-usa-kerry-acquires-da-vinci-gourmet-and-crystals-international"],
    "a-sysco-2026": ["Sysco · Fiscal fourth quarter and full year 2026 results", "Sales $84.6 billion, gross margin 18.5%, operating margin 3.7%, 333 distribution centers.", "https://www.globenewswire.com/fr/news-release/2026/08/04/3338268/2867/en/sysco-reports-fiscal-fourth-quarter-and-full-year-2026-results-issues-fy27-guidance-of-9-11-adjusted-eps-growth.html"],
    "a-usfoods-2025": ["US Foods · Fourth quarter and fiscal year 2025 earnings", "Net sales $39.4 billion, gross margin 17.4%, net income margin 1.7%.", "https://ir.usfoods.com/newsroom/news/news-details/2026/US-Foods-Reports-Fourth-Quarter-and-Fiscal-Year-2025-Earnings/default.aspx"],
    "a-pfg-2026": ["Performance Food Group · Fiscal 2026 results", "Net sales $67.8 billion; independent channel earns higher gross profit; low margin industry risk.", "https://investors.pfgc.com/press-releases/press-release-details/2026/Performance-Food-Group-Company-Reports-Fourth-Quarter-and-Full-Year-Fiscal-2026-Results/default.aspx"],
    "a-am-about": ["Amoretti · About Us", "Oxnard, family owned, 3,500+ products, buyer list.", "https://amoretti.com/pages/about-us"],
    "a-am-faqs": ["Amoretti · FAQs", "No minimum orders, concentration ladder, gram scale advice, Amazon presence.", "https://amoretti.com/pages/faqs"],
    "a-am-marshmallow": ["Amoretti · Marshmallow Extract Water Soluble", "Food use level 1%, drink use level 0.01 to 0.02%.", "https://amoretti.com/products/marshmallow-extract-ws"],
    "a-am-privatelabel": ["Amoretti · Co-packing and private label", "Minimum 2,000 units per flavor per pack size; no hot fill or glass.", "https://amoretti.com/pages/amoretti-food-beverage-co-packing-private-label-services"],
    "a-am-distributor": ["Amoretti · Distributor sign up", "Authorized distributor program.", "https://amoretti.com/pages/distributor-sign-up"],
    "a-am-webstaurant": ["WebstaurantStore · Amoretti vendor page", "Online restaurant supplier listing Amoretti products, marked kosher.", "https://www.webstaurantstore.com/vendor/amoretti.html"],
    "a-vcr": ["Ventura County Reporter · More than a little love (2024)", "Sourcing, pack sizes 2 ounce to 3,300 pound, infusion recipe, Compound #311 story.", "https://www.vcreporter.com/dining/more-than-a-little-love-family-biz-amoretti-is-committed-to-big-flavor-and-the/article_add14186-657b-11ef-83c3-4b080b1addf5.html"],
    "a-terra": ["Terra Firma · Maral Barsoumian, Amoretti (2021)", "Growth during COVID; home users recreating restaurant items; on Amazon since 2011.", "https://www.terrafirmamagazine.com/case-studies/maral-barsoumian-amoretti"],
    "a-vinepair": ["VinePair · The Most Important Company in Craft Beer Makes Marshmallow Extract (2022)", "Brewer quotes on Amoretti flavors.", "https://vinepair.com/articles/craft-beer-makes-marshmallow-extract/"],
  },
};
