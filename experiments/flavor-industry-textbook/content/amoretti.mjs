// Amoretti case file. Evidence labels: Company says (Amoretti's own pages), Public record,
// Reported (third party press or directories), Inferred (our reasoning), Illustrative (made up for teaching).
// Amoretti is private: revenue, margins, headcount and customer lists are not public.
export default {
  name: "Amoretti",
  summary:
    "Amoretti is a family owned flavor and ingredient manufacturer headquartered in Oxnard, California. It says it was founded in 1989 by brothers Jack and Ara Barsoumian and their wives Maral and Hasmig, and that it now sells more than 3,500 products: nut pastes and marzipan, extracts, compounds and natural artisan flavors, fruit purees, syrups, beverage infusions, mixes, spreads and more. It names bakeries, ice cream makers, chocolatiers, craft beverage makers, restaurants, hotels, bars and, directly, consumers as buyers. Press accounts say the first product was a seasonal almond and pistachio marzipan confection sold through department stores; when sales stalled, the founders sold its two components as pastes to bakeries, then kept making whatever those customers asked for. That is the whole business model in one story: sell the component, not the dish. Amoretti is private. Its revenue, margins and customer list are not public. One third party directory estimates 10 to 50 million dollars of revenue and 51 to 200 employees, which is a range to test, not a fact. Product counts in Amoretti's own materials run from 2,500 to 3,500 depending on the page and year, so any count needs a definition (SKUs, flavors or formulas) before a consultant uses it.",
  facts: [
    {
      label: "Company says",
      text: "Family owned, based in Oxnard, California. It describes itself as a supplier of nut pastes, marzipan and almond paste, natural fruit artisan pastes and compounds, extracts and concentrates, Craft Purée, beverage infusions and premium flavoring syrups, serving more than 3,500 products to bakeries, ice creameries, chocolatiers, craft beverage makers, restaurants, hotels, bars and directly to consumers worldwide.",
      refs: ["am-about"],
    },
    {
      label: "Company says",
      text: "Founded in 1989. Amoretti's homepage credits Jack and Ara Barsoumian, \"two visionary Armenian brothers,\" and their wives Maral and Hasmig. Its newer About page names Jack, Ara and Maral. Both agree on 1989 and on a family founding team, so the brief's founder list is confirmed.",
      refs: ["am-home", "am-about", "am-about-original"],
    },
    {
      label: "Company says",
      text: "The company began in an industrial part of Chatsworth, California, with a single product: an old European style almond and pistachio truffle. Chatsworth is confirmed as the start. It is not the current address: Amoretti's Oxnard location is where it operates now.",
      refs: ["am-about-original"],
    },
    {
      label: "Reported",
      text: "The first product is described three ways: a European style almond and pistachio truffle (Amoretti's older About page), an almond and pistachio marzipan confection (Terra Firma, 2021), and a pistachio marzipan center covered in almond marzipan (Ventura County Reporter, 2024). The brief's word \"truffle\" is the company's own, but it was a marzipan style confection.",
      refs: ["am-about-original", "am-terra", "am-vcr"],
    },
    {
      label: "Reported",
      text: "The confection reached stores such as Nordstrom and Neiman Marcus but sold mainly at Christmas. Money ran short, so the founders broke it into almond paste and pistachio paste and drove up and down California selling to restaurants, bakeries and chocolatiers. Customers then asked for other hard to find ingredients, and the catalog grew from that. The pivot to pastes is confirmed by Amoretti's own About page and two press accounts.",
      refs: ["am-terra", "am-vcr", "am-about-original"],
    },
    {
      label: "Reported",
      text: "A San Francisco chocolatier, Joseph Schmidt Confections, asked for a special nut butter as a filling and placed an order for 20,000 pounds. The Ventura County Reporter calls this one of Amoretti's big breaks, and Maral Barsoumian says that after it \"people just started flooding in\" by word of mouth. No year is given.",
      refs: ["am-vcr"],
    },
    {
      label: "Reported",
      text: "Founders Jack and Maral Barsoumian and Jack's older brother Ara were first generation immigrants who moved to the United States in 1973. Ara's sons Levon and Paul now help run manufacturing and customer service. The same article reports that Ara died in February 2024. Sources differ on Ara's training: chemical engineer (Amoretti's older page, VinePair) or chemist and geologist (Ventura County Reporter). The difference does not change the business story.",
      refs: ["am-vcr", "am-about-original", "am-vinepair"],
    },
    {
      label: "Company says",
      text: "Manufacturing space is 120,000 square feet, in an SQF certified facility that Amoretti says it rebuilt to raise production capacity \"50+ fold.\" In 2021 the same founder told Terra Firma the rebuild would raise capacity twenty fold, so the multiple is a marketing figure, not an audited one.",
      refs: ["am-about", "am-terra"],
    },
    {
      label: "Reported",
      text: "The Oxnard campus is two buildings and 135,000 square feet with more than 100 employees, housing manufacturing, fulfillment, R&D, customer service, marketing and IT under one roof. Amoretti moved to Oxnard in 2005. The company began in 1,200 square feet. A third party co-packer directory lists 451 Lombard Street, Oxnard.",
      refs: ["am-vcr", "am-terra", "am-comfg"],
    },
    {
      label: "Company says",
      text: "Certifications and registrations Amoretti claims: SQF certified facility, Kosher (product pages show Kosher Pareve), Non-GMO Project Verified on some products, and TTB registered products for use in alcohol production. A kosher certificate published on WebstaurantStore lists the seller as Noushig, Inc. (Amoretti), with Pareve or Dairy status by item.",
      refs: ["am-privatelabel", "am-product-marshmallow", "am-collections", "am-kosher"],
    },
    {
      label: "Company says",
      text: "Pack sizes and ordering: the website sells small retail and large wholesale packs; drums and totes are ordered by phone; there is no minimum order. Press coverage puts sizes from 2 ounce bottles to 3,300 pound totes. Most items ship within 7 business days of an order, and shelf life is mostly 8 to 12 months, up to 2 to 3 years for some items.",
      refs: ["am-faqs", "am-vcr"],
    },
    {
      label: "Company says",
      text: "Private label and co-packing: the minimum is 2,000 units per flavor per pack size, custom items start at 2,000 to 4,000 pounds per batch, and Amoretti does not offer hot fill, glass bottles or jars, or meat products. This is a hard operating boundary: it tells a consultant which customers Amoretti cannot serve today.",
      refs: ["am-privatelabel"],
    },
    {
      label: "Reported",
      text: "Product count is inconsistent across Amoretti's own pages and press: over 2,500 (Terra Firma, 2021; private label page), over 3,500 (About page; Ventura County Reporter, 2024), and over 5,000 (VinePair, 2022). The brief's 3,500+ matches Amoretti's current About page. Sources say \"products\" almost everywhere, but the Ventura County Reporter also says \"over 3,500 flavors,\" so treat any flavor count as a loose press phrase, not an audited number.",
      refs: ["am-terra", "am-privatelabel", "am-about", "am-vcr", "am-vinepair"],
    },
    {
      label: "Reported",
      text: "A third party co-packer directory estimates revenue at 10 to 50 million dollars and 51 to 200 employees, and notes no FDA food recalls found in openFDA as of 25 July 2026. Treat the revenue range as an unaudited estimate, and absence from a recall database as one weak signal, not a clean bill of health.",
      refs: ["am-comfg"],
    },
    {
      label: "Inferred",
      text: "The kosher certificate and the directory suggest a legal entity named Noushig, Inc. trades as Amoretti. That is an inference from one document, not a filing. A consultant would confirm the legal structure, ownership split and any related party entities in week one.",
      refs: ["am-kosher"],
    },
  ],
  timeline: [
    {
      year: "1973",
      event: "Jack and Maral Barsoumian and Ara Barsoumian move to the United States (Jack and Ara raised in Alexandria, Egypt; Maral from Beirut, Lebanon).",
      label: "Reported",
      refs: ["am-vcr"],
    },
    {
      year: "1989",
      event: "Amoretti is founded with one product, an almond and pistachio marzipan style confection, in a 1,200 square foot space in an industrial part of Chatsworth, California.",
      label: "Company says",
      refs: ["am-about-original", "am-home", "am-terra"],
    },
    {
      year: "Early 1990s (undated)",
      event: "Confection sells mostly at Christmas through department stores; founders pivot to selling almond paste and pistachio paste to bakeries, restaurants and chocolatiers, then take custom requests. The sources give no year, so the placement is our reading of the order of events.",
      label: "Inferred",
      refs: ["am-terra", "am-vcr"],
    },
    {
      year: "2002",
      event: "Amoretti says the U.S. team won the World Pastry Championships for the first time in 2002 using only Amoretti products. Pastry Team USA's own history dates the U.S. gold at the Coupe du Monde de la Pâtisserie to 2001, so the year or the event named does not match, and the claim is unconfirmed.",
      label: "Company says",
      refs: ["am-about-original", "am-pastryteam"],
    },
    {
      year: "2005",
      event: "Company moves to Oxnard, California.",
      label: "Reported",
      refs: ["am-vcr"],
    },
    {
      year: "2011",
      event: "Amoretti lists a large range on Amazon in the fall, later adding Amazon Canada and Amazon UK.",
      label: "Company says",
      refs: ["am-about-original", "am-terra"],
    },
    {
      year: "2015",
      event: "Company decides to pursue craft brewers in earnest, sending sample boxes to breweries in the Brewers Association database (nearly 5,000 at the time, per an account manager).",
      label: "Reported",
      refs: ["am-vinepair"],
    },
    {
      year: "2017",
      event: "Craft Purée line introduced for brewers in 55 pound drums.",
      label: "Reported",
      refs: ["am-vinepair"],
    },
    {
      year: "2020",
      event: "Plans to rebuild a facility are drawn and permitted, then paused by COVID 19. Amoretti makes and donates hand sanitizer to first responders during the shortage.",
      label: "Reported",
      refs: ["am-terra", "am-vcr"],
    },
    {
      year: "2021",
      event: "Terra Firma reports over 2,500 products and a reconstructed facility almost ready as of October.",
      label: "Reported",
      refs: ["am-terra"],
    },
    {
      year: "2024",
      event: "Ventura County Reporter describes a 135,000 square foot campus, more than 100 employees and over 3,500 products. Ara Barsoumian dies in February. Levon and Paul Barsoumian continue to run operations.",
      label: "Reported",
      refs: ["am-vcr"],
    },
  ],
  products: [
    {
      line: "Nut pastes, marzipan and nut based spreads",
      what: "Almond paste, marzipans, pistachio creams, nut flours, nut and seed butters, chocolate and cookie spreads. The original line, built from California almonds and pistachios where possible.",
      who: "Bakeries, pastry chefs and chocolatiers for fillings and centers; also consumers and manufacturers for spreads. Company says almond paste took more than 100,000 experiments to perfect.",
    },
    {
      line: "Extracts, compounds, artisan natural flavors and swirls",
      what: "Concentrated flavors in descending order of concentration, per Amoretti's FAQ: extracts (most concentrated, no fruit), compounds (contain real fruit), artisan flavors (made for cold applications such as ice cream), swirls (least concentrated, used freely).",
      who: "Bakeries, ice cream and gelato makers, chocolatiers, and industrial food makers (an Industrial Compounds collection exists). Use levels are published: for example 1 percent in food and 0.01 to 0.02 percent in drinks for its marshmallow extract.",
    },
    {
      line: "Craft Purées and beverage infusions",
      what: "Fruit and flavor purées for brewers sold in drums (55 pound drums for the 2017 launch), and pump bottle infusions for sodas, teas and lemonades. A TTB registered group exists for alcohol makers.",
      who: "Craft brewers, cideries, distillers, seltzer makers and coffee and tea shops. VinePair quotes an Amoretti account manager estimating it works with around half of roughly 9,000 U.S. breweries, an unverified sales claim.",
    },
    {
      line: "Syrups",
      what: "Premium, gourmet and sugar free flavoring syrups, plus martini and margarita mixes and dessert sauces, in pump bottles.",
      who: "Coffeehouses, bars and restaurants, home users who buy through Amazon or the web store, and any account that buys through a distributor.",
    },
    {
      line: "Pantry and specialty",
      what: "Food colors, olive oils and vinegars, ganaches, dragees, chocolate covered espresso beans, gift sets and merchandise. A long tail beyond the core.",
      who: "Mostly consumers and small shops. Whether these lines earn their keep is an open question.",
    },
    {
      line: "Private label and co-packing",
      what: "Amoretti makes products for other brands: minimum 2,000 units per flavor per pack size, custom batches from 2,000 to 4,000 pounds, high speed filling, no hot fill or glass.",
      who: "Brands, grocers and retailers wanting a private label syrup, sauce or spread.",
    },
  ],
  channels: [
    {
      channel: "Direct web store",
      how: "amoretti.com sells retail and wholesale pack sizes with quantity discounts, no minimum order, free ground shipping over 99 dollars within the lower 48 states, and a phone line for drums and totes.",
      label: "Company says",
    },
    {
      channel: "Amazon",
      how: "Amoretti says it joined Amazon in fall 2011 and later added Amazon Canada and UK. Its FAQ says several hundred of its products appear there.",
      label: "Company says",
    },
    {
      channel: "Foodservice distributors and online restaurant suppliers",
      how: "Amoretti runs an authorized distributor sign up page that promises wholesale pricing and dedicated support. WebstaurantStore lists Amoretti as a vendor and hosts its kosher certificate. Which broadline distributors carry it is not public.",
      label: "Company says",
    },
    {
      channel: "Account managers and brewer team",
      how: "FAQs refer to an Account Manager for orders, and VinePair quotes a brewery specific team member. This suggests direct B2B selling to accounts that are large enough to be assigned a person.",
      label: "Reported",
    },
    {
      channel: "Private label and co-packing",
      how: "Minimum runs apply. This is a contract manufacturing channel that sits beside the branded catalog.",
      label: "Company says",
    },
    {
      channel: "Fortune 500 and industrial food makers",
      how: "Amoretti's FAQ says it is the secret ingredient in many recipes for large, Fortune 500 sized companies, and its older About page says customers range from corner patisseries to Fortune 50 manufacturers. No customer is named.",
      label: "Company says",
    },
  ],
  openQuestions: [
    "Revenue and gross margin by channel: web store and Amazon, distributors, direct B2B, private label and industrial. Which channel is growing and which carries the margin?",
    "Customer concentration: share of revenue from the top 10 and top 50 accounts, and from any single distributor or marketplace. How exposed is the business to one Amazon or WebstaurantStore policy change?",
    "SKU velocity: of the 3,500 or so products, how many produce 80 percent of revenue, how many sold fewer than a given number of units last year, and what does the long tail cost in inventory and changeovers?",
    "Plant capacity and utilization: current output against the claimed 50 fold capacity increase, line by line (pastes, syrup filling, purée), shift pattern, and what is the real bottleneck.",
    "Raw material exposure: spend by input (almonds, pistachios, sugar, fruit, packaging), contract terms, and how pistachio and almond price swings were passed to customers in the past three years.",
    "Gross margin per pack size, from 2 ounce bottles to 3,300 pound totes, and the true cost to serve a no minimum order.",
    "Distributor economics: terms, rebates and chargebacks, who carries the line, and how much of foodservice demand is pulled by Amoretti versus pushed by distributors.",
    "Working capital: days of inventory, payables to growers and processors, receivables from distributors and marketplaces, and how seasonality (holiday baking, pumpkin spice) swings cash.",
    "Quality, safety and compliance record: SQF audit scores, recalls and customer complaints, allergen controls given the facility handles milk, tree nuts, peanuts, soy, eggs and wheat, and certification renewals.",
    "R&D and custom formulation engine: how many custom requests per year, who approves them, hit rate, and how long a request takes from sample to production.",
    "Ownership, governance and succession: how the founders' stakes pass to the second generation, what the legal entity structure is, and whether outside capital or a sale is on the table.",
    "Private label and co-packing: share of volume, margin versus the branded line, and whether it competes with Amoretti's own customers.",
  ],
  sources: {
    "am-about": ["Amoretti · About Us", "Current company description: Oxnard, family owned, 3,500+ products, SQF facility, 120,000 square feet, buyer list, Levon and Paul.", "https://amoretti.com/pages/about-us"],
    "am-about-original": ["Amoretti · About Amoretti (original page)", "Founding team roles, Chatsworth start, almond and pistachio truffle, pivot to pastes, 2002 pastry claim, 2011 Amazon.", "https://amoretti.com/pages/about-us-original"],
    "am-home": ["Amoretti · Home", "Names Jack and Ara Barsoumian and wives Maral and Hasmig; 35 years.", "https://amoretti.com/"],
    "am-terra": ["Terra Firma · Maral Barsoumian, Amoretti (2021)", "Founder interview: origin story, Nordstrom and Neiman Marcus, pivot to pastes, 1,200 square feet, 2,500 products.", "https://www.terrafirmamagazine.com/case-studies/maral-barsoumian-amoretti"],
    "am-vcr": ["Ventura County Reporter · More than a little love (Aug 2024)", "Founder profile: 1973 immigration, Joseph Schmidt order, 2005 Oxnard, 135,000 square feet, 100+ employees, pack sizes.", "https://www.vcreporter.com/dining/more-than-a-little-love-family-biz-amoretti-is-committed-to-big-flavor-and-the/article_add14186-657b-11ef-83c3-4b080b1addf5.html"],
    "am-vinepair": ["VinePair · The Most Important Company in Craft Beer Makes Marshmallow Extract (2022)", "Craft brewing push from 2015, Craft Purée in 2017, brewery penetration claim.", "https://vinepair.com/articles/craft-beer-makes-marshmallow-extract/"],
    "am-press": ["Amoretti · News and Press", "Index of Amoretti press coverage and podcasts.", "https://amoretti.com/blogs/beverages/news-and-press"],
    "am-pastryteam": ["Pastry Team USA · The Club (history)", "Dates the U.S. gold at the Coupe du Monde de la Pâtisserie to 2001, used to cross check Amoretti's 2002 claim.", "https://www.pastryteamusa.com/the-club"],
    "am-faqs": ["Amoretti · FAQs", "Ordering, no minimums, shelf life, Amazon presence, concentration ladder from extract to swirl.", "https://amoretti.com/pages/faqs"],
    "am-privatelabel": ["Amoretti · Co-packing and private label", "Minimums, exclusions (no hot fill, glass or meat), SQF and Kosher and Non-GMO claims.", "https://amoretti.com/pages/amoretti-food-beverage-co-packing-private-label-services"],
    "am-distributor": ["Amoretti · Distributor sign up", "Authorized distributor program with wholesale pricing.", "https://amoretti.com/pages/distributor-sign-up"],
    "am-collections": ["Amoretti · Collections", "Catalog structure: extracts, compounds, syrups, pastes, TTB registered, Non-GMO Project Verified and more.", "https://amoretti.com/collections"],
    "am-product-marshmallow": ["Amoretti · Marshmallow Extract Water Soluble", "Use levels, kosher pareve, TTB approved, no minimum.", "https://amoretti.com/products/marshmallow-extract-ws"],
    "am-kosher": ["WebstaurantStore · Kosher certificate for Noushig, Inc. (Amoretti)", "Kosher status by item; seller named as Noushig, Inc. (Amoretti).", "https://www.webstaurantstore.com/documents/pdf/amoretti_products_kosher_certificate.pdf"],
    "am-comfg": ["Co-Manufacturers.com · Amoretti profile", "Third party directory: 51 to 200 employees, estimated 10 to 50 million dollars, Oxnard address, openFDA check.", "https://www.comanufacturers.com/manufacturers/amoretti"],
  },
};
