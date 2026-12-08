import labelIt, { syrupLab } from "../labs/c-science.mjs";

export default {
  id: "C",
  slug: "science",
  title: "A flavor is a few molecules in a format, under a legal name",
  topic: "Flavor science",
  intro:
    "Before you can judge a flavor company you need to know what is in the bottle. This chapter takes the product apart in the order a flavorist would: which senses a flavor works on, which molecules carry a note, which formats a company can put them in, and what the law lets the label say. It comes after the map and the history because everything later depends on it. The plant, the sales pitch and the margin all follow from what the product is made of, how it is preserved, and whether it may be called natural, artificial or vanilla.",
  lessons: [
    {
      id: "c-flavor-is-smell",
      title: "Most of what you call taste is smell, delivered from inside your mouth",
      concept: "Taste, smell, feel",
      predict: {
        q: "You have a head cold and a blocked nose. You sip a vanilla latte. What do you notice?",
        choices: [
          "Nothing changes, because the tongue detects vanilla",
          "It still tastes sweet, but the vanilla note is mostly gone",
          "You taste nothing at all, not even sweetness",
        ],
        answer: 1,
        why: "Sweet, sour, salty, bitter and umami are detected in the mouth, so they survive a cold. The vanilla note is a smell. It reaches the nose from the back of the throat while you drink, and congestion blocks that route.",
      },
      definition:
        "People say taste for everything that happens in the mouth. Sensory scientists split it into three jobs. Taste proper is five basic qualities detected in the mouth: sweet, sour, salty, bitter and umami, the savory one. Smell is the second job. Aroma molecules reach receptors high in the nose by two routes. Orthonasal smell is a sniff from outside. Retronasal smell is what happens when molecules released in your mouth travel up the back of the throat as you chew and swallow, and it is the route that builds flavor. The third job is touch and chemical feel: texture and mouthfeel such as thick, creamy or gritty, plus the trigeminal sense that reacts to chili heat, mint cooling and the tingle of carbonation. Flavor is the brain's blend of all three. US regulation uses the same split: 21 CFR 170.3(o)(12) defines flavoring agents as substances added \"to impart or help impart a taste or aroma in food.\" Most of what people call taste is really flavor, and most of flavor comes from smell. Oxford psychologist Charles Spence's 2015 review found that popular figures of 75 to 95 percent have no solid study behind them, so this book gives no single number.",
      why: "Flavor is sold in small doses, so the aroma side carries most of the value. Amoretti says its compounds are used at about 3 to 5 percent and its liqueur concentrates at about 1 percent by weight, and those few grams decide whether the finished product sells. It also explains why a flavor can win at the bench and fail in the cup: heat, fat, acid and sugar all change how much aroma reaches the nose.",
      example:
        "Taste has five basic qualities. Gas chromatography with mass spectrometry, the lab method that separates and identifies the molecules in a sample, has catalogued more than 7,000 flavor compounds. Now take a vanilla syrup in coffee. The tongue reports sweet, and a little sour if the syrup holds acid. Everything that says vanilla arrives retronasally, as molecules like vanillin rise from the warm drink to the nose. Amoretti's brochure sells a product built on exactly this: Edible Perfume Sprays, which mist aroma over a finished dessert after the oven has driven the original aroma off. The brochure claims restaurants reported a 50 percent increase in dessert sales from the sprays. That is a company claim, not an independent result.",
      amoretti: [
        ["Company says", "Amoretti's brochure states that studies show 60% of what we taste is based on what we smell, and sells Edible Perfume Sprays at over 500 sprays per bottle."],
        ["Inferred", "The sprays are the clearest case of Amoretti selling smell with no taste ingredient at all, which shows where it thinks the value sits. Amoretti has not published how the sprays are formulated."],
      ],
      insider:
        "Two jobs deal with this daily. The flavorist smells diluted materials on paper strips called blotters, then tastes trial flavors in a base such as sugar water, milk or the customer's own product, because the same flavor behaves differently in each. The sensory scientist runs panels of trained tasters who score attributes such as vanilla, sweet or astringent on a scale, in booths with neutral lighting and plain crackers between samples, so that opinion becomes data. Their handoff is simple: the flavorist proposes, the panel scores against the target, and the flavorist adjusts. Salespeople rarely see this loop, yet it sets how long a custom flavor takes to approve.",
      fact: "Gas chromatography with mass spectrometry has pushed the list of known flavor compounds past 7,000, while the tongue has only five basic taste qualities.",
      trap: "The trap is to judge a flavor by tasting it in water, or to repeat that 80 percent of taste is smell as if it were measured. Spence's 2015 review says the one study sometimes cited for such figures, from 1977, does not support them, and that the share varies by food and by how flavor is defined. Test flavors in the real base, at the real temperature, because fat, sugar, acid and heat change how much aroma reaches the nose.",
      deeper:
        "Aroma molecules distribute themselves between water, fat and air. Fat holds many of them, so a low fat version of a product needs a different flavor, not just less of the same one. Heat releases aroma faster and also drives off the volatile top notes, which is why baked goods smell better in the oven than on the shelf. Acid and sugar change release too. For a consultant the useful question is whether a company sells aroma intensity or performance in a base. The first is a commodity comparison on price per gram. The second is application knowledge that takes years to build and is much harder for a customer to switch away from. Ask how much of the R&D budget goes to testing in customer bases, and whether that knowledge is written down or sits in two people's heads.",
      jots: ["Tongue reports five tastes only", "Retronasal smell builds flavor", "Heat, fat and acid shift aroma release"],
      terms: [
        ["Taste", "The five basic qualities detected in the mouth: sweet, sour, salty, bitter and umami."],
        ["Aroma", "The smell of a molecule that evaporates from food and reaches the nose."],
        ["Retronasal olfaction", "Smelling molecules that travel from the mouth up the back of the throat while you eat or drink."],
        ["Trigeminal sense", "The nerve sense of chemical feel, such as chili heat, mint cooling and carbonation tingle."],
        ["Mouthfeel", "Texture as felt in the mouth, such as thick, creamy, watery or gritty."],
        ["Flavoring agent", "In 21 CFR 170.3(o)(12), a substance added to impart or help impart a taste or aroma in food."],
      ],
      refs: ["c-pubmed-retronasal", "c-pmc-retronasal", "c-spence-smell-share", "c-pmc-gco", "c-ecfr-170-3", "c-amoretti-brochure"],
      check: {
        q: "Which description of flavor is most accurate?",
        choices: [
          "Flavor is the five tastes, and smell only matters when you sniff",
          "Flavor is mainly aroma reaching the nose from the mouth, blended with taste and mouthfeel",
          "Flavor is whatever the tongue detects, plus sweeteners",
        ],
        answer: 1,
        why: "Retronasal smell is the main contributor to flavor, and the brain blends it with taste and texture. The five tastes alone cannot tell strawberry from vanilla.",
      },
      ask: [
        "A client says a new drink tastes flat, but only when served hot. What do you ask first?",
        "Ask what the flavor is carried in and at what temperature it was approved. Hot drinks release aroma fast and lose volatile top notes, and fat and sugar hold aroma differently, so a bench approval in cold water may not predict the cup. The fix may be a different format or a stronger top note, not just more flavor.",
      ],
    },
    {
      id: "c-aroma-molecules",
      title: "One molecule can carry a whole note, but a real flavor needs hundreds",
      concept: "Aroma chemicals",
      predict: {
        q: "What share of the world's vanillin comes from vanilla pods?",
        choices: ["About half", "About one in ten", "Under two percent"],
        answer: 2,
        why: "A 2024 review puts synthetic vanillin at 88 percent of the market, vanillin made by fermentation of plant compounds at 11.5 percent, and vanillin from pods at 1.5 percent.",
      },
      definition:
        "An aroma chemical is a single defined molecule that smells like something. Vanillin smells sweet and creamy and is the main aroma component of vanilla, at roughly 1 to 2 percent of a cured bean's weight. Benzaldehyde smells of bitter almond. FEMA's flavor library lists its profile as bitter almond, burnt sugar, cherry, malt and roasted pepper, which is why the same molecule can sit behind an almond extract and a cherry candy. A molecule that carries a recognizable note on its own is called an impact compound. But one impact compound is a sketch, not a portrait. Natural vanilla has more than 200 aroma components, and their balance depends on the cultivar, the origin and how the beans were produced. A flavorist therefore builds a flavor in layers, with fast fading top notes, a body, and lingering base notes, and chooses between natural extracts and individual aroma chemicals to reach a target cost. Each molecule is a separate raw material with its own supplier, price and legal status.",
      why: "The molecule's source sets the cost and the label. A 2024 review quotes synthetic vanillin at about USD 10 to 22 per kg, vanillin from fermenting ferulic acid at about USD 700 per kg, and natural vanillin from pods at about USD 1,200 to more than 4,000 per kg. It is the same molecule at prices that differ by a factor of roughly 50 to 400 between the cheapest and the pod route. That gap is the commercial logic behind natural versus artificial, behind blends, and behind testing that proves where a molecule came from.",
      example:
        "The same 2024 review gives the numbers behind vanilla. About 1,000 kg of cured pods are treated to recover 2 kg of vanillin. Natural vanilla extract is under 1 percent of total vanillin and around 50 tons a year worldwide. In a bag of vanilla ice cream mix, the vanilla can be any of three things: pods, a plant fermentation product, or a petrochemical. Labs tell them apart by isotope ratios, because vanilla fixes carbon in an unusual way. Vanillin from pods shows a carbon 13 value of about minus 22.2 to minus 14.6 parts per thousand, while petrochemical vanillin sits at minus 36.2 to minus 24.9. The review notes the price gap has led to a booming growth of frauds.",
      amoretti: [
        ["Company says", "Amoretti's brochure lists vanilla extracts from single fold to 20 fold made from Madagascar or Tahitian beans, and describes its extracts as highly concentrated extractions and essential oils."],
        ["Inferred", "A company that serves 3,500 products cannot hold 3,500 unique molecules. Most of the range is likely built from a shared shelf of natural extracts and aroma chemicals in different blends. Amoretti has not published any formulas."],
      ],
      insider:
        "The flavorist's bench holds a library of raw materials, each diluted in ethanol or propylene glycol and smelled on blotters. Formulas are written as lists of materials by percentage, weighed on a balance by a compounder, and left to rest because aroma blends change over hours. The procurement buyer watches the price of volatile raw materials, vanilla and citrus oils above all, and the quality manager checks certificates of analysis on incoming lots. The formula itself is the company's main secret. The flavorist, buyer and regulatory lead meet whenever a raw material price jumps, because the answer is usually a reformulation that keeps the note but changes the mix.",
      fact: "About 1,000 kg of vanilla pods must be treated to recover 2 kg of vanillin, according to a 2024 review in Molecules.",
      trap: "The trap is to assume natural means better chemistry. Vanillin from a pod and vanillin from guaiacol are the same molecule, and only isotope testing tells them apart. The pod's real extra is the 200 other components, which a chef notices in a custard and a customer may never notice in a sweet syrup. Whether that is worth the price is a commercial question.",
      deeper:
        "Impact compounds are a pricing lever. A flavor house can build a vanilla note from a little extract for authenticity and a lot of vanillin for strength, so that the finished flavor reads as vanilla at a fraction of the cost of a pure extract. The same logic applies to citrus, almond and dairy notes. Supply shocks push flavorists to reformulate, and each reformulation needs sensory re approval by the customer. For a consultant the questions are: what share of cost sits in the top five raw materials, which of those are single origin, how does the company authenticate lots labeled natural, and how fast can it reformulate when a price doubles? Origin testing costs money, but missing a fraud case costs a customer relationship.",
      jots: ["Impact compound carries one clear note", "Same molecule, prices differ 50 to 400 times", "Isotope tests reveal where vanillin came from"],
      terms: [
        ["Aroma chemical", "A single defined molecule with a smell, bought as a raw material."],
        ["Impact compound", "A molecule that carries a recognizable flavor note on its own."],
        ["Vanillin", "The main aroma molecule of vanilla, present at about 1 to 2 percent of a cured bean."],
        ["Benzaldehyde", "An aroma chemical with a bitter almond and cherry note, FEMA GRAS number 2127."],
        ["Isotope fingerprint", "A lab measurement of carbon isotope ratios used to tell where a molecule came from."],
      ],
      refs: ["c-pmc-vanillin", "c-fema-benzaldehyde", "c-amoretti-brochure"],
      check: {
        q: "Synthetic vanillin costs at least 50 times less than bean vanillin. What explains the gap?",
        choices: [
          "Synthetic vanillin is a weaker, different molecule",
          "Synthetic vanillin is banned in food, so it is sold cheaply as waste",
          "Same molecule, but pods need about 1,000 kg of beans for 2 kg of vanillin and heavy farm labor",
        ],
        answer: 2,
        why: "Chemically the molecule is the same. The difference is the cost of growing, curing and extracting pods versus making it in a chemical plant.",
      },
      ask: [
        "How does a flavor company decide when a natural ingredient is worth its price to a customer?",
        "It starts from the customer's claim: if the label must say natural, the cost is forced. Otherwise it compares price per gram against what the buyer's own customers notice and pay for. A good answer shows the cost gap, a tasting where the premium note is heard in the real base, and the point where the customer chooses a blend instead.",
      ],
    },
    {
      id: "c-extracts-vanilla-standard",
      title: "Extracts and compounds are flavors in a carrier, and for vanilla the law fixes the recipe",
      concept: "Formats and standards",
      definition:
        "Flavors are sold in formats, chosen for how the customer will use them. An extract dissolves flavor material in a solvent such as water, ethanol or propylene glycol. A compound is concentrated flavor in a paste or syrup carrier, used at a few percent. An emulsion disperses oil soluble flavor in water using an emulsifier such as gum arabic or modified starch, often with a weighting agent that matches the oil's density to the water's, so that droplets do not float or sink. For one extract the law sets the recipe. Under 21 CFR 169.175(a), vanilla extract is the solution in aqueous ethyl alcohol of the flavor principles extractable from vanilla beans, with at least 35 percent ethyl alcohol by volume and at least one unit of vanilla constituent per gallon. Section 169.3 defines a unit as the principles extractable from 13.35 ounces of beans. Only glycerin, propylene glycol, sugar, dextrose and corn syrup may be added. A product of two units or more carries a fold number in its name.",
      why: "A standard of identity is a price floor in disguise. A maker cannot call a thin product vanilla extract, so a buyer can compare spec sheets on equal terms. The fold system is the trade's language too: a 2 fold extract holds twice the bean extractives per gallon and is priced and diluted accordingly. Formats also decide who can buy. An alcohol based extract suits a bakery but not a customer who needs an alcohol free ingredient, and an emulsion suits a bottler but not a pastry chef.",
      example:
        "Fold arithmetic follows from the regulation. One gallon of single fold vanilla extract must hold the extractives of at least 13.35 ounces of beans at 25 percent moisture or less. A 2 fold extract holds 26.7 ounces. A 20 fold extract, the top of Amoretti's listed range, holds 20 times 13.35, or 267 ounces, which is about 16.7 pounds of bean extractives in a single gallon. Under 169.175(b)(2) the name of any extract at two units or more includes the fold number, so a bottle called 20 fold extract carries a legal claim, and the lot paperwork must support it. Amoretti's brochure says its compounds are used at most at 3 to 5 percent and its liqueur concentrates at around 1 percent.",
      amoretti: [
        ["Company says", "Amoretti's brochure lists vanilla extracts from single fold to 20 fold, and says most compounds are used at 3 to 5 percent."],
        ["Inferred", "Read literally, the brochure also calls the extracts virtually alcohol free. A product with less than 35 percent alcohol cannot be called vanilla extract under 169.175, and the vanilla flavoring standard in 169.177 applies to products below 35 percent. Check the label of each product to see which name it carries."],
      ],
      insider:
        "Quality and regulatory staff own this standard in practice. The buyer asks the vanilla supplier for fold, alcohol percent, species and origin on the spec. The quality lab checks alcohol by density or gas chromatography and vanillin content by assay, and sends samples out for origin testing when something looks cheap. Regulatory reviews the label against 169.175 and 169.177 before print, because the name on the front is a legal statement. The flavorist, meanwhile, decides when a customer's need is better served by a compound, an emulsion or an extract.",
      fact: "21 CFR 169.3(a) defines vanilla beans as the pods of Vanilla planifolia and Vanilla tahitensis only, so a pod from any other species cannot make a legal US vanilla extract.",
      trap: "The trap is to treat fold as a quality grade. Fold measures how much bean extractive sits in a gallon, not how good the beans were or where they grew. A 2 fold extract from poor beans is still 2 fold. Origin, species and curing are separate claims that need their own paperwork.",
      deeper:
        "The standards form a family. Concentrated vanilla extract (169.176) is concentrated to remove solvent and holds two or more units per gallon with at least 35 percent alcohol. Vanilla flavoring (169.177) follows the extract recipe but has under 35 percent alcohol. Vanilla vanillin extract (169.180) allows up to 1 ounce of added vanillin per unit of vanilla constituent and must state that vanillin is an artificial flavor, and 169.181 repeats that for under 35 percent alcohol. Because the optional ingredient list is closed, innovation happens outside the standard, in flavors and pastes. The economic angle is adulteration: FSMA's hazard analysis rule, 21 CFR 117.130(b)(2)(iii), names hazards intentionally introduced for economic gain, and vanilla is the textbook case. Ask a client what it tests on incoming vanilla and who signs the certificate.",
      jots: ["Extract, compound, emulsion: three carriers", "Vanilla extract needs 35 percent alcohol", "One unit is 13.35 ounces of beans"],
      terms: [
        ["Extract", "Flavor material dissolved in a solvent such as ethanol, water or propylene glycol."],
        ["Compound", "Concentrated flavor in a paste or syrup carrier, used at a few percent."],
        ["Emulsion", "Oil soluble flavor dispersed as tiny droplets in water, held by an emulsifier."],
        ["Standard of identity", "An FDA rule that fixes what a food must contain to carry a given name."],
        ["Fold", "The whole number of vanilla units per gallon; 2 fold holds twice the extractives of single fold."],
        ["Vanilla flavoring", "A product that meets the vanilla extract recipe but has less than 35 percent alcohol."],
      ],
      refs: ["c-ecfr-169-175", "c-ecfr-169-3", "c-ecfr-169-176", "c-ecfr-169-177", "c-ecfr-169-180", "c-ecfr-169-181", "c-ecfr-117-130", "c-beck-emulsions", "c-amoretti-brochure"],
      check: {
        q: "A product has 30 percent alcohol by volume and the extractives of one unit of beans per gallon, nothing else added. What may it be called?",
        choices: ["Vanilla extract", "Vanilla flavoring", "Imitation vanilla"],
        answer: 1,
        why: "Under 21 CFR 169.177, a product that otherwise meets the extract recipe but has less than 35 percent alcohol is vanilla flavoring. Extract needs at least 35 percent alcohol by volume.",
      },
      ask: [
        "A buyer is offered pure vanilla extract at a price that looks too low. What do you check?",
        "Ask for the fold, alcohol percent, species and origin on the spec, and a certificate with a vanillin assay and an authenticity test. A price far below the bean cost implied by the fold suggests dilution, added vanillin, or a product that is really a flavoring. Then look at the supplier's audit history and who signed the certificate.",
      ],
    },
    {
      id: "c-syrups",
      title: "A syrup stays safe on the shelf because sugar ties up water, and it is sold by the pump",
      concept: "Syrups and Brix",
      definition:
        "A flavored syrup is mostly sugar and water with flavor, acid and sometimes color. Its strength is measured in degrees Brix: one degree Brix is one gram of sucrose in 100 grams of solution, so a 65 Brix syrup holds 65 grams of sugar in every 100 grams of syrup. A refractometer reads it in seconds. Shelf stability comes from water activity, the free water that microbes can use, on a scale where pure water is 1.0. Sugar binds water and lowers it. FDA's technical guide notes that water activity is usually controlled by salt or sugar, and lists syrup among foods whose safety rests on controlling it. Three other levers work alongside: acid, since foods with a natural pH of 4.6 or below are acid foods under 21 CFR 114.3; heat from pasteurization or hot fill; and preservatives. The customer buys the syrup by the dose. A pump delivers a fixed amount, and a recipe says how many pumps per cup.",
      why: "Cost and risk both live in the dose. A cafe prices a drink by pumps, so a syrup that is a point stronger or weaker shifts both sweetness and margin at scale. For the maker, sugar is the largest ingredient by weight, which ties syrup cost to the sugar market. Preservative free claims win customers but put the whole burden of safety on Brix, acid, heat and clean filling, so process control is the product.",
      example:
        "Amoretti's Premium Brown Sugar Syrup lists 30 calories per pump, with use levels of 1 and a half to 1 and three quarter pumps per 8 fluid ounces of cold drink. At about 4 calories per gram of sugar, that implies roughly 7.5 grams of sugar per pump, an inference. At an assumed 65 Brix that is about 11.5 grams of syrup per pump. Illustrative: 1.75 pumps then put about 13 grams of sugar into about 257 grams of drink, a drink of about 5 Brix. The syrup is diluted about thirteen times before anyone tastes it, which is why a syrup can read as intensely sweet in the bottle and moderate in the cup.",
      amoretti: [
        ["Company says", "Amoretti lists its Premium Brown Sugar Syrup as preservative free, no crystallization, 30 calories per pump and up to 94 servings per bottle, with a free portion controlling pump."],
        ["Company says", "The page also says the syrup is produced in a facility that uses milk, tree nuts, peanuts, soy, eggs and wheat, which links this product to the allergen schedule in the plant."],
      ],
      insider:
        "An application scientist sets the target Brix, pH and flavor level, then checks that the syrup does not crystallize in a cold room and does not curdle milk, a claim Amoretti makes on its page. Quality assurance releases each batch on Brix by refractometer, pH, color and viscosity, and on water activity where the formula depends on it. The plant batches the sugar solution, adds flavor and acid last, then filters and fills. Customer service handles the pump question: which pump fits which bottle and how many pumps make the recipe.",
      fact: "FDA's technical guide puts the lowest water activity for Clostridium botulinum growth at about 0.93, and treats 0.85 as the regulatory line for low acid canned foods.",
      trap: "The trap is to read Brix as sweetness. Brix counts dissolved solids, mostly sugar, and sweeteners differ in how sweet they taste per gram. A sugar free syrup reads low on Brix but can taste very sweet, and it loses the sugar that held water, so it needs another way to stay safe: acid, heat or preservatives.",
      deeper:
        "Sugar free syrups are a different technical problem, not a cheaper version of the same one. With less sugar there is more free water, so preservation shifts to pH, heat treatment and permitted preservatives, and the filling process must be tighter. The schedule feels it too, as the scheduling lab in Chapter D shows: a sugar free run after a sugar run needs an extra rinse in its illustrative rules. The dose model creates hidden coupling: if a 2 Brix drift across lots is 3 percent of a 65 Brix target, every cup using that lot is 3 percent off, and a chain operator will notice before the maker does. Ask how Brix is verified per lot, who owns the pump specification, and what happens to the shelf life claim if the sugar supply or ratio changes.",
      jots: ["Brix is grams of sugar per 100 g", "Sugar lowers water activity", "Customers buy by pumps per cup"],
      terms: [
        ["Brix", "Degrees Brix: grams of sucrose per 100 grams of solution, read with a refractometer."],
        ["Water activity", "A measure of free water in a food, 1.0 for pure water; lower values slow microbes."],
        ["Acid food", "A food with a natural pH of 4.6 or below under 21 CFR 114.3."],
        ["Pump", "A dispenser that delivers a fixed dose of syrup; recipes are written in pumps per drink."],
        ["Refractometer", "A handheld or inline instrument that reads Brix from how much light bends in the liquid."],
      ],
      refs: ["c-fda-aw", "c-ecfr-114-3", "c-amoretti-brown-sugar"],
      check: {
        q: "Which change makes a sugar syrup easiest for microbes to spoil?",
        choices: [
          "Replacing most of the sugar with a zero calorie sweetener, leaving more free water",
          "Raising it from 60 to 65 Brix",
          "Adding more flavor",
        ],
        answer: 0,
        why: "Sugar binds water and lowers water activity. Removing it leaves more free water, so preservation must come from acid, heat or preservatives instead.",
      },
      ask: [
        "A client wants a preservative free, sugar free syrup with a one year shelf life. What do you ask the R&D lead?",
        "Ask for the pH, the water activity and the process: what heat step is used, how it is filled and what the challenge testing showed. Without sugar there is more free water, so the claim has to be earned by acid, heat and clean filling. If those numbers do not exist yet, the shelf life promise is a hope, not a spec.",
      ],
    },
    {
      id: "c-pastes-purees",
      title: "Nut pastes are roasted and ground into oil and particles, purees are cooked to be safe",
      concept: "Pastes and purees",
      definition:
        "A nut paste starts with shelled nuts, blanched when the skins are removed, then roasted. Roasting develops flavor through browning reactions and drives off moisture. The nuts are then ground in mills until cell walls break and the oil comes out, leaving a paste of solid particles suspended in the nut's own oil. Sugar turns it into almond paste or marzipan, and the grind fineness sets the texture. Left alone, oil rises: bulk almond butter without stabilizers typically separates over time, especially when temperature moves, so makers control grind, cooling and sometimes add a stabilizer. Nuts are also allergens, so the line needs strict controls. A fruit puree is different. Cooked and pasteurized fruit is preserved by heat and acid. Foods with a natural pH of 4.6 or below are acid foods under 21 CFR 114.3, which is why most fruit can be pasteurized and not sterilized. Aseptic processing, defined in 21 CFR 113.3(a), fills commercially sterile product into presterilized containers in a sterile atmosphere.",
      why: "Each format needs a different plant, so the format shapes capital, labor and customers. Nut pastes need roasters, mills and strict allergen separation. Purees need heat exchangers and fillers. Nut pastes also tie a company to California crops and to prices that move each harvest. A flavor company that wants both lines must either buy both sets of equipment or accept the scheduling cost of switching between them.",
      example:
        "Nut content is the spec that sets price. Amoretti's brochure lists pistachio creams at over 14 percent, over 28 percent, over 56 percent and 58 percent pistachio, a roasted almond cream at over 53 percent, a roasted hazelnut cream at over 50 percent, and a roasted peanut cream at over 59 percent. Same equipment family, very different raw material bills: a 58 percent pistachio cream carries about four times the nut by weight of the 14 percent one. For fruit, Amoretti's Peach Craft Puree page says it is fully pasteurized, filtered, preservative free and shelf stable even after opening, and sells from 750 ml bottles up to 330 gallon totes. California almonds also have a regulatory twist: handlers must treat them to reduce Salmonella before sale.",
      amoretti: [
        ["Company says", "Amoretti sells nut pastes, pralines, gianduja, nut flours, nut butters and nut creams, and describes its Craft Puree as fully pasteurized, filtered and shelf stable with no refrigeration required."],
        ["Company says", "Amoretti does not offer hot fill and does not fill glass bottles or jars, according to its co-packing page."],
        ["Inferred", "Because it offers no hot fill, its purees and syrups likely rely on pasteurization and cold filling into plastic pails and bottles. Amoretti has not published its process."],
      ],
      insider:
        "A roaster operator watches color and moisture, because under roasted nuts taste raw and over roasted ones taste bitter. A mill operator checks particle size from the grinder, and a quality technician checks for rancid oil, which gets worse with heat and air. A scheduler decides when the nut line runs, because the changeover after nuts is the longest cleaning in the plant. On the puree side, operators watch the temperature at the heat exchanger outlet, the pH and the fill weights. Metal detection or X ray at the end of the line catches shell fragments and tramp metal.",
      fact: "A 4 log reduction means Salmonella falls by 99.99 percent; 7 CFR 981.442(b) requires California almond handlers to apply a treatment determined to achieve at least that.",
      trap: "The trap is to judge a nut paste by smoothness alone. Nut percentage, sugar, added oil and grind decide both cost and function. Oil on top is not spoilage by itself, but oxidized oil is rancid and spoils the product, and it develops faster with heat and air. For purees, the trap is to assume every fruit is acid enough: pH is measured per batch, not assumed from the label.",
      deeper:
        "California is the heartland, and that concentrates risk. Nuts follow a harvest calendar, so a paste maker either buys forward and holds inventory, which uses cash, or buys spot and takes price swings. Pasteurization of California almonds is mandated by the almond marketing order (7 CFR 981.442(b)), with at least a 4 log reduction of Salmonella, so the maker's own roast is often a flavor step, not the main kill step. That affects the food safety plan: supplier verification matters more than the roaster. For a consultant the questions are: how much nut is bought on contract versus spot, how many days of nut stock sit in the plant, which products are really nut priced and which are flavor priced, and how pricing passes through when nut costs move.",
      jots: ["Roast, then grind until oil releases", "Oil rises unless grind and cooling control it", "Purees rely on acid and heat"],
      terms: [
        ["Blanching", "Removing the skins from almonds with hot water so the paste is pale and smooth."],
        ["Marzipan", "A sweet paste of ground almonds and sugar used in confectionery."],
        ["Praline", "Roasted nuts ground to a smooth paste, often with sugar."],
        ["Puree", "Fruit cooked and pasteurized into a smooth, pumpable base."],
        ["Aseptic processing", "Filling commercially sterile product into presterilized containers in a sterile atmosphere."],
      ],
      refs: ["c-amoretti-brochure", "c-amoretti-copack", "c-amoretti-peach-puree", "c-ecfr-114-3", "c-ecfr-113-3", "c-atlas-nut-butter", "c-ams-981-442", "c-sciencedirect-almond"],
      check: {
        q: "A paste maker sees a layer of oil on top of a stored almond paste. What is the most accurate reading?",
        choices: [
          "The product has spoiled and must be discarded",
          "Oil separation is expected in a paste without stabilizers; rancidity is a different problem to test for",
          "The nuts were not roasted",
        ],
        answer: 1,
        why: "Ground nuts release oil, and without stabilizers or fine grinding the oil rises. Whether the oil has gone rancid is a separate test.",
      },
      ask: [
        "A paste customer wants a cheaper almond cream. What do you look at before agreeing?",
        "Look at the nut percentage and the price per pound of almonds first, because nut content is the main cost driver. Then ask what the customer will accept: more sugar, a vegetable oil, a coarser grind. Each change alters texture, the label and possibly the claims, so the answer is a new spec, not a discount.",
      ],
    },
    {
      id: "c-natural-artificial",
      title: "Natural and artificial are legal categories about a molecule's source, not its chemistry",
      concept: "Natural vs artificial",
      definition:
        "US law decides by source and process. Under 21 CFR 101.22(a)(3), a natural flavor is the essential oil, oleoresin, essence or extractive, protein hydrolysate, distillate, or any product of roasting, heating or enzymolysis, derived from a spice, fruit, vegetable, edible yeast, herb, bark, bud, root, leaf or similar plant material, meat, seafood, poultry, eggs, dairy products, or fermentation products thereof. Under 101.22(a)(1), an artificial flavor is any flavoring substance not derived from those sources. So vanillin fermented from a plant compound is generally treated as natural, and the identical molecule made from guaiacol is artificial. A flavor sold to a food maker is labeled under 101.22(g)(3) as natural, artificial or natural and artificial. On a finished food, 101.22(h)(1) allows the ingredient name natural flavor. If a flavor is partly from the named source, 101.22(i)(1)(iii) uses the words with other natural flavor, which the trade shortens to WONF. The EU differs. Regulation 1334/2008, Article 16(4), allows natural vanilla flavouring only if at least 95 percent of the flavouring component comes from vanilla.",
      why: "Natural is a price tier. With the numbers from the 2024 review, synthetic vanillin at USD 10 to 22 per kg and fermentation vanillin at about USD 700 per kg put natural at about 32 to 70 times the cost of the same molecule. Customers who print natural on a label pay it, and clean label demand keeps pulling formulas up that ladder. The word also carries legal risk, because a false natural claim is mislabeling and customers will ask the supplier for paper that proves it.",
      example:
        "Take three vanilla flavors from the same shelf. A pure vanilla extract with nothing added is labeled vanilla extract. A flavor built on vanillin fermented from a plant compound is a natural flavor and, under 101.22(i)(1)(ii), a food made with it cannot claim vanilla as its source because none of it came from vanilla: it names the source or says artificially flavored. A flavor built on guaiacol vanillin is artificial vanilla flavor. Their raw material costs differ by 50 times or more, from USD 10 to 22 per kg for synthetic to USD 1,200 or more per kg from pods, per the 2024 review. Lab C runs these cases and returns the label.",
      amoretti: [
        ["Company says", "Amoretti lists its Premium Brown Sugar Syrup as naturally flavored, and sells Natural Artisan Flavors such as Natural Birthday Cake and Natural Blood Orange."],
        ["Public record", "A flavor supplier that labels a flavor as containing no artificial flavor must certify that in writing and keep the certification for the supply period plus at least three years (21 CFR 101.22(i)(4)). That rule applies to Amoretti as a flavor supplier."],
      ],
      insider:
        "Regulatory affairs owns this. They keep the supplier certificates for every natural claim, answer natural flavor questionnaires from customers, and review each label against 101.22. The flavorist designs to a claim: natural flavor, natural WONF or artificial, each with its own raw material list. Purchasing needs documentation from raw material suppliers saying how each natural ingredient was made. Customers' own regulatory teams audit the trail, and the Society of Flavor Chemists syllabus expects flavorists to know the rules for natural flavor declarations and the natural flavor questionnaire used for organic products.",
      fact: "When FDA verifies a supplier's no artificial flavor certification, 21 CFR 101.22(i)(4)(v) limits review to the qualitative formula and bars access to the quantitative formula.",
      trap: "The trap is to read natural as safer, purer or from the named fruit. The word concerns source and process, not safety. Many artificial flavor substances are the same molecules as natural ones, and natural extracts can carry compounds that regulators limit: the EU regulation sets maximum levels for undesirable substances that occur naturally in flavourings.",
      deeper:
        "The same SKU can need two labels. In the US, natural vanillin from fermentation can be a natural flavor. In the EU, natural vanilla flavouring requires at least 95 percent of the flavouring component to come from vanilla (16(4)), and partial vanilla uses natural vanilla flavouring with other natural flavourings (16(5)); a blend of vanillin from other sources would be natural flavouring (16(6)). A company exporting both ways needs formulas for each, which multiplies SKUs. Safety status is a separate question: FDA's GRAS page notes it proposed a rule on August 10, 2026 to enhance oversight of GRAS claims, and any change to the GRAS framework flows through to flavor suppliers. Ask what share of revenue carries a natural claim, how the claim is documented, and what is exported.",
      jots: ["Natural depends on source and process", "WONF means with other natural flavors", "EU natural vanilla needs 95 percent vanilla"],
      terms: [
        ["Natural flavor", "A flavor derived from listed plant or animal sources by listed processes, per 21 CFR 101.22(a)(3)."],
        ["Artificial flavor", "Any flavoring substance not derived from the listed natural sources, per 21 CFR 101.22(a)(1)."],
        ["WONF", "With other natural flavors: the trade shorthand for a natural flavor partly from the named source."],
        ["Characterizing flavor", "The primary recognizable flavor a label claims, such as vanilla."],
        ["Qualitative formula", "The list of ingredients without their amounts."],
      ],
      refs: ["c-ecfr-101-22", "c-eur-1334", "c-pmc-vanillin", "c-fda-gras", "c-amoretti-brown-sugar", "c-amoretti-brochure", "c-sfc-syllabus"],
      check: {
        q: "Two vanillin batches are chemically identical. One is made from guaiacol, the other by fermenting a plant compound. How does US law treat them?",
        choices: [
          "Both are artificial, because vanillin is a synthetic molecule",
          "Both are natural, because the molecule occurs in vanilla",
          "The fermented one can be natural flavor and the guaiacol one is artificial, because the source and process differ",
        ],
        answer: 2,
        why: "21 CFR 101.22 defines natural and artificial by where a substance is derived from and how, not by its structure.",
      },
      ask: [
        "A customer wants to relabel a flavored syrup as natural. What do you ask?",
        "Ask for the full ingredient list of the flavor and the origin documents for each natural component, plus the supplier certificates. A natural claim is only as strong as the weakest component in the formula. Then ask whether the product is exported, because the EU rule on natural flavouring is stricter.",
      ],
    },
    {
      id: "c-safety-matching",
      title: "A flavor must be proven safe, then matched to a brief in a loop of smelling and measuring",
      concept: "Approval and matching",
      definition:
        "Two gates stand between an idea and a bottle. The first is legal safety. A substance added to food is a food additive needing FDA approval unless it is generally recognized as safe, or GRAS. FDA's rule at 21 CFR 170.3(i) defines safe as a reasonable certainty in the minds of competent scientists that the substance is not harmful under its intended conditions of use. For flavor ingredients, most of the work is done by the FEMA Expert Panel. FEMA began the program in 1959, established the panel in 1960, and the panel usually has six to eight scientists. FEMA's own page says FDA's receipt of its determinations is not FDA approval. The second gate is the brief. A customer describes a target, the flavorist drafts a formula, and a compounder makes a sample. A sensory panel scores it against the target in the customer's base, and the flavorist adjusts. Matching an existing flavor adds instruments: GC-MS identifies the molecules, and gas chromatography with olfactometry lets a person sniff each peak.",
      why: "The two gates set the speed and the risk of the business. Safety status determines which raw materials a flavorist may use, and a change in the rules can remove an ingredient. The brief loop determines how many sample rounds a custom flavor takes, which is the main cost of winning business. Shelf life then decides how long approved flavors stay approved, and Amoretti's own FAQ puts typical shelf life at 8 to 12 months and up to 2 to 3 years depending on the product.",
      example:
        "FEMA's page says group summaries on approximately 2,200 FEMA GRAS flavoring substances have been published by JECFA, the joint FAO and WHO expert committee. On matching, the 2013 Sensors review notes that GC-MS has expanded the known flavor compounds to over 7,000 but gives no information about odor activity, so trained human noses on a sniffing port are still the most sensitive detector. A matching job therefore runs in two halves: the instrument says what is there, and the panel says what matters. Amoretti's FAQ adds a commercial rule: it does not ship anything with 90 days or less remaining of shelf life, and sells such items through a closeout collection.",
      amoretti: [
        ["Company says", "Amoretti's FAQ says shelf life is item and lot specific, generally 8 to 12 months from manufacture and up to 2 to 3 years for some products, and that nothing ships with 90 days or less left outside its Closeout Collection."],
        ["Company says", "Amoretti's brochure, quoting a trade magazine, calls founder Jack Barsoumian self made and self educated in this field, and he says it is more art than science."],
      ],
      insider:
        "A certified flavorist is the center of this job. The Society of Flavor Chemists notes that there are no formal courses in flavor chemistry, so most knowledge comes from work experience, trial and error, and counsel from experienced practitioners. Around the flavorist sit the compounder who weighs the trials, the sensory panel, the analytical chemist who runs instruments, and the regulatory specialist who checks each raw material's status. A typical handoff begins with a customer brief, runs through several rounds of samples over days or weeks, and ends with a stability check and a signed specification.",
      fact: "The FEMA Expert Panel usually meets in person three times a year, and members are paid an honorarium whether or not they find any substance GRAS.",
      trap: "The trap is to think a clean instrument report equals a matched flavor. GC-MS finds molecules but cannot say which ones the nose notices, and a match in water may fail in the customer's base. The other trap is to treat GRAS as a one time stamp: safety is assessed for specific conditions of use, and a new use needs a new look.",
      deeper:
        "GRAS is a legal route, not an FDA stamp. FDA's page explains that a substance is GRAS through scientific procedures or, for pre 1958 uses, through common use in food, and that FDA runs a voluntary notification program. The agency has put out a proposed rule dated August 10, 2026 to enhance oversight of GRAS claims, which would change the paperwork for new ingredients. FEMA publishes its decisions, and supplies the underlying science to FDA, so its list is a practical shared standard. Stability work then asks whether the flavor survives heat, light, acid and time, because oxidation and reactions with the base can change the note. For a consultant the questions are: how many sample rounds a typical custom brief takes, who approves safety status of each raw material, and how shelf life is verified.",
      jots: ["GRAS means safe under intended use", "FEMA panel reviews flavor ingredients", "GC-MS needs a human nose to finish"],
      terms: [
        ["GRAS", "Generally recognized as safe: a substance judged safe by qualified experts under its conditions of use."],
        ["FEMA Expert Panel", "An independent panel of scientists that assesses the GRAS status of flavor ingredients."],
        ["Flavorist", "A trained flavor creator who designs formulas and signs off on matches."],
        ["GC-MS", "Gas chromatography with mass spectrometry: separates and identifies the molecules in a sample."],
        ["Sensory panel", "A group of trained tasters who score flavor attributes against a target."],
        ["Shelf life", "The time a product stays within its quality spec under stated storage conditions."],
      ],
      refs: ["c-ecfr-170-3", "c-fda-gras", "c-fema-gras", "c-pmc-gco", "c-sfc-syllabus", "c-amoretti-faq", "c-amoretti-brochure"],
      check: {
        q: "Which statement about GRAS and flavors is correct?",
        choices: [
          "FDA approves every flavor ingredient before it is sold",
          "GRAS means a substance is safe in any amount in any food",
          "A flavor ingredient can be used if qualified experts judge it safe for its intended use, and FEMA's panel is a main route",
        ],
        answer: 2,
        why: "GRAS is determined for conditions of intended use by qualified experts. FEMA says FDA's receipt of its determinations is not FDA approval.",
      },
      ask: [
        "A customer asks for a new custom flavor and wants it in six weeks. What do you ask before agreeing?",
        "Ask what the brief really is: the target, the base, the claims and the shelf life, since each adds sample rounds. Then confirm that every raw material has a safety status for that use. If the customer cannot say whether it must be natural, or in what base it will run, six weeks is optimistic.",
      ],
    },
  ],
  labs: [labelIt, syrupLab],
  sources: {
    "c-pubmed-retronasal": ["Goldberg et al. · Ortho and retronasal perception of flavors (review, 2018)", "Explains that olfaction is a critical element of flavor and separates sniffing from smelling inside the mouth.", "https://pubmed.ncbi.nlm.nih.gov/27646486"],
    "c-spence-smell-share": ["Spence · Just how much of what we taste derives from the sense of smell? (Flavour, 2015)", "Review finds the often quoted 75 to 95 percent has no solid evidence behind it, and that most researchers still agree smell plays a dominant role in flavor.", "https://doi.org/10.1186/s13411-015-0040-2"],
    "c-pmc-retronasal": ["Retronasal odor perception requires taste cortex but orthonasal does not (PMC)", "Defines orthonasal smell from outside the body and retronasal smell from inside the mouth during consumption.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC6604050"],
    "c-pmc-gco": ["Sensors 2013 · Gas chromatography with olfactometric detection", "States GC-MS expanded known flavor compounds past 7,000 but gives no odor activity, so GC-O adds human sniffing.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC3892869"],
    "c-ecfr-170-3": ["eCFR · 21 CFR 170.3 Definitions", "Defines safe, common use in food and flavoring agents and adjuvants in paragraph (o)(12).", "https://www.ecfr.gov/current/title-21/section-170.3"],
    "c-ecfr-101-22": ["eCFR · 21 CFR 101.22 Labeling of spices, flavorings, colorings and chemical preservatives", "Defines artificial flavor (a)(1) and natural flavor (a)(3), supplier labeling (g), ingredient declaration (h) and characterizing flavor (i).", "https://www.ecfr.gov/current/title-21/section-101.22"],
    "c-ecfr-169-3": ["eCFR · 21 CFR 169.3 Definitions (vanilla)", "Defines vanilla beans, the unit weight of 13.35 ounces and the unit of vanilla constituent.", "https://www.ecfr.gov/current/title-21/section-169.3"],
    "c-ecfr-169-175": ["eCFR · 21 CFR 169.175 Vanilla extract", "Sets 35 percent alcohol by volume, one unit per gallon, optional ingredients and the fold naming rule.", "https://www.ecfr.gov/current/title-21/section-169.175"],
    "c-ecfr-169-176": ["eCFR · 21 CFR 169.176 Concentrated vanilla extract", "Concentrated to two or more units per gallon with at least 35 percent alcohol.", "https://www.ecfr.gov/current/title-21/section-169.176"],
    "c-ecfr-169-177": ["eCFR · 21 CFR 169.177 Vanilla flavoring", "Same recipe as vanilla extract but under 35 percent alcohol by volume.", "https://www.ecfr.gov/current/title-21/section-169.177"],
    "c-ecfr-169-180": ["eCFR · 21 CFR 169.180 Vanilla vanillin extract", "Allows up to 1 ounce of added vanillin per unit and requires an artificial flavor statement.", "https://www.ecfr.gov/current/title-21/section-169.180"],
    "c-ecfr-169-181": ["eCFR · 21 CFR 169.181 Vanilla vanillin flavoring", "The vanilla vanillin recipe at under 35 percent alcohol.", "https://www.ecfr.gov/current/title-21/section-169.181"],
    "c-ecfr-117-130": ["eCFR · 21 CFR 117.130 Hazard analysis", "Includes hazards intentionally introduced for economic gain in the required hazard analysis.", "https://www.ecfr.gov/current/title-21/section-117.130"],
    "c-ecfr-114-3": ["eCFR · 21 CFR 114.3 Definitions (acidified foods)", "Defines acid foods as natural pH 4.6 or below and water activity 0.85 as a regulatory line.", "https://www.ecfr.gov/current/title-21/section-114.3"],
    "c-ecfr-113-3": ["eCFR · 21 CFR 113.3 Definitions (thermally processed low acid foods)", "Defines aseptic processing and packaging and commercial sterility.", "https://www.ecfr.gov/current/title-21/section-113.3"],
    "c-fda-aw": ["FDA · Inspection technical guide: Water activity (aw) in foods", "Defines water activity, notes sugar and salt control it and lists syrup among water activity controlled foods.", "https://www.fda.gov/inspections-compliance-enforcement-and-criminal-investigations/inspection-technical-guides/water-activity-aw-foods"],
    "c-fda-gras": ["FDA · Generally Recognized as Safe (GRAS)", "Explains GRAS, the notification program and the August 10, 2026 proposed rule on GRAS oversight.", "https://www.fda.gov/food/food-ingredients-packaging/generally-recognized-safe-gras"],
    "c-fema-gras": ["FEMA · About the FEMA GRAS program", "Program began 1959, panel established 1960, six to eight members, and FDA receipt is not approval.", "https://www.femaflavor.org/gras"],
    "c-eur-1334": ["EUR-Lex · Regulation (EC) No 1334/2008 on flavourings", "Article 3 definitions and Article 16 rules for using the term natural, including the 95 percent rule.", "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX:32008R1334"],
    "c-pmc-vanillin": ["D'Arrigo et al. · From waste to value: producing vanillin from lignin (Molecules, 2024)", "Vanillin market shares by source, price per kg, yield from pods and isotope authentication methods.", "https://pmc.ncbi.nlm.nih.gov/articles/PMC10818928"],
    "c-fema-benzaldehyde": ["FEMA · Benzaldehyde flavor library entry", "GRAS reference 2127, flavor profile bitter almond, burnt sugar, cherry, malt and roasted pepper.", "https://www.femaflavor.org/flavor-library/benzaldehyde"],
    "c-sfc-syllabus": ["Society of Flavor Chemists · Syllabus", "Notes there are no formal flavor chemistry courses and lists vanilla fold and the natural flavor questionnaire as expected knowledge.", "https://flavorchemist.org/membership-policy/syllabus"],
    "c-beck-emulsions": ["Beck Flavors · Solving separation issues with flavor emulsions", "Explains emulsifiers, weighting agents and small droplet size in beverage emulsions.", "https://beckflavors.com/flavor-emulsions-beverage-separation-solutions"],
    "c-atlas-nut-butter": ["Atlas Nut Academy · Almond butter in bulk: oil separation", "Notes that almond butter without stabilizers commonly separates oil, especially with temperature swings.", "https://almondsandwalnuts.com/academy/almond-butter-in-bulk-viscosity-targets-oil-separation-and-packaging.html"],
    "c-ams-981-442": ["USDA AMS · Almond handler certificate under 7 CFR 981.442(b)", "Shows handlers must treat almonds with a process determined to achieve the required Salmonella reduction.", "https://www.ams.usda.gov/sites/default/files/media/ABCForm55.pdf"],
    "c-sciencedirect-almond": ["Food Research International · Effect of post inoculation drying procedures on the reduction of Salmonella on almonds by thermal treatments (2020)", "States that federal rules mandate pasteurization of raw California almonds to achieve at least a 4 log reduction of Salmonella.", "https://www.sciencedirect.com/science/article/pii/S0963996919307434"],
    "c-amoretti-brochure": ["Amoretti · Company brochure (November 2025)", "Company statements on product families, vanilla fold range, use levels, nut percentages and Edible Perfume claims.", "https://cdn.shopify.com/s/files/1/1143/3886/files/BR1055_Amoretti_Company_Brochure_111925.pdf?v=1764103969"],
    "c-amoretti-brown-sugar": ["Amoretti · Premium Brown Sugar Syrup", "Preservative free, no crystallization, 30 calories per pump, use levels and allergen facility statement.", "https://amoretti.com/products/premium-brown-sugar-syrup"],
    "c-amoretti-faq": ["Amoretti · FAQs", "Shelf life of 8 to 12 months typical, the 90 day shipping rule and concentration ladder from extract to swirl.", "https://amoretti.com/pages/faq"],
    "c-amoretti-copack": ["Amoretti · CoPacking and private label services", "No hot fill, no glass bottles or jars, minimums and certifications.", "https://amoretti.com/pages/copacking-private-label-services"],
    "c-amoretti-peach-puree": ["Amoretti · Peach Craft Puree", "Fully pasteurized, filtered, preservative free, shelf stable; sizes from 750 ml to 330 gallon totes.", "https://amoretti.com/products/peach-craft-puree"],
  },
};
