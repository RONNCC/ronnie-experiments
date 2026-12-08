import scheduler from "../labs/d-plant.mjs";

export default {
  id: "D",
  slug: "plant",
  title: "A plant sells control: of ingredients, recipes, hazards and changeovers",
  topic: "Running the plant",
  intro:
    "Chapter C explained what a flavor is. This chapter explains what it takes to make the same thing, safely, thousands of times. It follows a product through the building: how raw materials are bought and trusted, how a recipe becomes a controlled batch, how filling and packaging are chosen, how food safety and allergens are managed, which certifications customers demand, and why a catalog of thousands of products turns cleaning time into the main constraint. It comes after the science because a plant can only make what the chemistry and the law allow, and before selling and money because both depend on what the plant can reliably deliver.",
  lessons: [
    {
      id: "d-sourcing-specs",
      title: "A plant trusts a raw material only after it meets a spec, a certificate and a supplier program",
      concept: "Sourcing and specs",
      predict: {
        q: "What share of the world's almonds does California grow?",
        choices: ["About a quarter", "About half", "About three quarters"],
        answer: 2,
        why: "The Almond Board of California's 2024 Almanac says California grows 76 percent of the world's almonds, for crop year 2023/24. That concentration shapes almond prices and risk for every paste maker.",
      },
      definition:
        "A flavor plant buys four kinds of material: agricultural inputs such as vanilla beans, almonds, pistachios and fruit; commodities such as sugar, glycerin and ethanol; flavor inputs such as extracts and aroma chemicals; and packaging. Each is bought against a specification, a written list of limits for identity, moisture, Brix, pH, microbial counts, allergens, origin and sensory quality. For each lot the supplier sends a certificate of analysis, called a COA, with its own test results against the spec. Before any of that, the supplier is qualified: a questionnaire, audit reports or a certificate from a recognized food safety scheme, samples and a plant trial, then a place on the approved supplier list. The law adds a layer. Under 21 CFR 117.405 a receiving facility must have a written, risk based supply chain program for any raw material where its hazard analysis finds a hazard that the supplier must control.",
      why: "Raw materials are concentrated by origin, so a bad harvest, a storm or a supplier failure hits supply and price together. A supplier program is also a recall defense: a contaminated ingredient enters every batch it touches, and the plant must be able to prove it checked. For the P&L, the spec decides what a batch costs, because tighter specs reject more lots and cost more to certify.",
      example:
        "Three of Amoretti's key inputs come from a few places. Madagascar produced 3,090 tonnes of vanilla in 2024, 43 percent of the world's 7,115 tonnes, per FAOSTAT as compiled by Commodity Origins. Within Madagascar, a 2019 Göttingen study calls the SAVA region in the northeast the largest vanilla producing area worldwide, with an estimated 70,000 smallholder farmers. California grows 76 percent of the world's almonds, and only 95 handlers process the California crop, according to the Almond Board's 2024 Almanac. American Pistachio Growers says California is 99 percent of US commercial pistachio production. A bean buyer, an almond buyer and a pistachio buyer each deal with a handful of regions, not a global market.",
      amoretti: [
        ["Company says", "Amoretti's brochure says its vanilla extracts are made from Madagascar or Tahitian beans, and that its nut flours come in blanched and natural almond, hazelnut, pistachio and pecan. A trade directory listing says it sources fruits, herbs, spices, chocolates, vanillas and peppers."],
        ["Inferred", "A California company selling almond and pistachio pastes almost certainly buys from the California handlers described above, but Amoretti has not published its suppliers, spec limits or contract terms."],
      ],
      insider:
        "The raw material buyer holds the supplier relationships and watches prices and harvest news. A supplier quality specialist runs qualification: sends questionnaires, reads audit reports and signs the approved supplier list. At the receiving dock, a warehouse team checks seals, lot codes and temperatures, matches the COA to the lot, pulls a sample for the lab and holds the material in quarantine until quality releases it. Quality assurance spot tests lots against the COA, because a COA is the supplier's statement and not the plant's own measurement. Buyers and quality meet whenever a lot fails, to decide whether to return, rework or reject it.",
      fact: "California supplies 76 percent of the world's almonds, and just 95 handlers process the whole California crop, according to the Almond Board of California's 2024 Almanac.",
      trap: "The trap is to treat the COA as proof. It is one supplier's statement about one lot. It protects the plant only if the supplier was qualified and the plant spot tests. Another trap is to assume a second source exists because a second name is on the approved list: an approved supplier that has never shipped a lot is not tested supply.",
      deeper:
        "Concentration turns procurement into risk management. If one region supplies most of an input, the question is how much stock to hold, how far ahead to contract, and whether a second origin is truly interchangeable. Qualifying a second source is a project, not an order: audits, samples, plant trials and, where the customer's spec names the ingredient, the customer's approval. For a consultant the useful questions are: which raw materials have a single qualified source, what share of purchases is on contract versus spot, how many days of the top five inputs are in the building, and how fast can a failed lot be replaced. Then ask what the supplier program actually checks and whether it reaches back to farms or stops at a handler's certificate.",
      jots: ["Spec defines limits; COA reports results", "Qualify supplier before first lot", "Few regions supply the key crops"],
      terms: [
        ["Specification", "A written list of limits a raw material or product must meet."],
        ["COA", "Certificate of analysis: the supplier's test results for one lot against the spec."],
        ["Supplier qualification", "The checks that approve a supplier before a plant buys from it."],
        ["Supply chain program", "A written program under 21 CFR 117 Subpart G to control hazards through suppliers."],
        ["Handler", "A company that receives, processes and packs a crop, such as almonds, for sale."],
      ],
      refs: ["d-ecfr-117-405", "d-commodity-origins", "d-goettingen-sava", "d-almond-almanac", "d-apg-history", "d-amoretti-brochure", "d-amoretti-exhibitor"],
      check: {
        q: "A supplier's COA shows a lot meets spec. What is the right way to treat it?",
        choices: [
          "As the supplier's statement that the plant verifies through qualification and spot testing",
          "As proof, so the plant can skip its own checks",
          "As unnecessary if the supplier is large",
        ],
        answer: 0,
        why: "A COA is a supplier document. The plant remains responsible for its own hazard analysis and verification, which the supply chain program sets out.",
      },
      ask: [
        "Which three raw materials would hurt this company most if they became unavailable for a month?",
        "A good answer names inputs by cost and by substitutability, such as vanilla, almonds or sugar, and shows days of stock, a qualified second source and whether the customer's specs allow a swap. If the answer is that nobody has checked, the first deliverable is a map of single source inputs.",
      ],
    },
    {
      id: "d-formula-batching",
      title: "The formula is a controlled document, and scale up is where a good bench sample goes wrong",
      concept: "Formula and batch record",
      definition:
        "A formula is the recipe: ingredients with weights, usually as percentages, plus the process steps and the finished product spec. It lives under revision control, so every change has a number, a reason and an approver. A batch record is the formula turned into a work order for one lot. It scales the weights to the batch size, lists the lot number of each ingredient actually used, and records times, temperatures, who weighed what and who checked it. The lot itself is, in the canning rules' words, the product produced during a period indicated by a specific code (21 CFR 113.3(m)), which is what makes a recall traceable. Scale up is the move from a bench sample of a few hundred grams to pilot batches and then production batches of hundreds or thousands of pounds. Heat up and cool down take longer, mixing changes, order of addition matters, and pumps can shear or aerate. The same formula can taste different at scale, so plants adjust the process, not the recipe.",
      why: "The formula is the company's intellectual property and its cost structure at the same time. Yield, giveaway and rework are all measured against it, so a point of yield lost across thousands of batches moves margin. Controlled change also protects customers: a spec in customer approved products cannot be altered without telling them, and an uncontrolled change is both a quality failure and a legal risk.",
      example:
        "Amoretti says its custom items have a minimum batch of 2,000 to 4,000 pounds, depending on product mix. Take a bench sample of 1 kilogram. A 2,000 pound batch is about 907 kilograms, so scale up is about 907 times. Illustrative: if the bench sample heats from room temperature to 85 degrees Celsius in 10 minutes and the production kettle takes 90, flavor top notes and color see 80 more minutes of heat. The customer approved the bench sample, not the kettle product. That is why pilot batches and first article sensory checks sit between the two.",
      amoretti: [
        ["Company says", "Amoretti's co-packing page states a minimum batch of 2,000 to 4,000 lbs for custom items, depending on product mix, and says it has a brand new production plant with high speed filling lines."],
        ["Company says", "Amoretti's FAQ recommends that customers weigh its concentrated products on a digital gram scale, because eyeballing recipes makes them hard to replicate."],
      ],
      insider:
        "A formulation scientist owns the master formula and signs changes. The planner turns orders into batch records. In the batching area, a weigh up technician measures each ingredient, often with a second person verifying the potent or allergen containing ones, and logs lot numbers. Production supervisors run the kettle or blender and sign steps as they happen. Quality holds the finished lot until it passes Brix, pH, sensory and weight checks, then releases it. When a customer complains, the lot code lets the team pull the batch record in minutes and see what went into that lot.",
      trap: "The trap is to treat scale up as multiplication. Weights scale, but heat transfer, mixing and hold times do not. Another is to let operators fix a drifting batch by adding a little here and there. If the formula needs on the floor adjustments to taste right, the process or the spec is wrong, and the batch record no longer matches what was made.",
      deeper:
        "Formula control is also where customer owned and company owned recipes diverge. In private label and co manufacturing work, the customer may own the formula, which changes who can approve changes and who bears a recall. Rework policy matters too: putting leftover product back into a later batch is common, but the rework carries its allergens, so the batch record must track it. A consultant should ask where the master formula lives, how many revisions occurred last year, who can approve a change, how often batches miss yield or spec, and what the cost of a failed batch is in raw material and line time. If the answers sit in spreadsheets and memory, the plant depends on a few people.",
      jots: ["Formula changes need a number and approver", "Batch record proves what went in", "Scale up changes heat and mixing"],
      terms: [
        ["Formula", "The controlled recipe: ingredients, amounts, process steps and finished spec."],
        ["Batch record", "The record of one lot: actual weights, lot numbers, times, temperatures and sign offs."],
        ["Lot", "The product made during a period indicated by a specific code."],
        ["Scale up", "Moving a recipe from bench to pilot to production size."],
        ["Rework", "Product reprocessed into a later batch instead of discarded."],
      ],
      refs: ["d-ecfr-113-3", "d-amoretti-copack", "d-amoretti-faq"],
      check: {
        q: "A flavor approved at bench scale tastes different in a 2,000 pound batch. What is the most likely cause?",
        choices: [
          "The formula weights were multiplied incorrectly",
          "Heat up, mixing and hold times changed with the size, so the process needs adjusting",
          "The bench sample was always wrong",
        ],
        answer: 1,
        why: "Scale changes heat transfer and mixing. The fix is to adjust and validate the process, and to pilot batches before releasing the formula to production.",
      },
      ask: [
        "A customer's approved syrup now tastes different after a plant move. Where do you look?",
        "Start with the batch records: compare ingredient lots, heat up time, hold times and the equipment used before and after the move. Then compare retained samples. The likely cause is a process difference at the new scale or equipment, so the fix is a validated process and a customer re approval, not a formula change.",
      ],
    },
    {
      id: "d-fill-lines",
      title: "How a product is filled is dictated by its pH and water activity, and fill type sets what the plant can promise",
      concept: "Filling and packaging",
      definition:
        "Two numbers sort products. In the canning rules, a low acid food has a finished pH above 4.6 and a water activity above 0.85 (21 CFR 113.3(n)). Acid foods have a natural pH of 4.6 or below (114.3(a)). Fill type follows. Hot fill heats an acid product to about 90 to 95 degrees Celsius, cools it to about 82 to 85, fills the container and caps it at once, then holds the container inverted so the hot product sanitizes the cap; the container must tolerate the heat. Cold fill packs a product that is already safe by other means, such as high sugar, high acid or preservatives, or that stays refrigerated; it allows light bottles and low cost. Aseptic filling, defined at 21 CFR 113.3(a), fills a commercially sterilized, cooled product into presterilized containers and seals it in a sterile atmosphere. It gives a long shelf life without preservatives but needs costly equipment. Packaging formats follow: bottles, jugs, pails, drums, totes, pouches and tubs.",
      why: "Fill type sets which customers a plant can serve and how much capital it needs. A line without hot fill or glass cannot bid for retail glass bottles, and an aseptic line costs far more than a cold filler. Fill also determines labor, scrap and the allergen and sanitation risk at the very last step. Pack size drives price per pound: small retail packs cost more per pound to fill, label and ship than pails and totes.",
      example:
        "Illustrative: a syrup at pH 3.2 is an acid food, so it can be hot filled at about 85 degrees Celsius, and a high Brix puts its water activity low enough to resist most spoilage. A sugar free syrup at pH 5.0 is above the 4.6 line, with its sugar removed, so hot fill alone would not make it safe and it needs a process authority's review. Real pack ladders are wide. Amoretti's Peach Craft Puree page lists 750 ml bottles, 1 gallon, 6 gallon buckets, 55 gallon drums and 330 gallon totes. A 330 gallon tote holds about 1,250 liters, the same as roughly 1,670 of the 750 ml bottles.",
      amoretti: [
        ["Company says", "Amoretti's co-packing page says it does not offer hot fill and does not fill in glass bottles or jars, and that its new plant has high speed filling lines."],
        ["Inferred", "Without hot fill, Amoretti's shelf stable liquids likely depend on their own sugar, acid, pasteurization and cold filling into plastic, such as the PET bottles its puree page lists. It has not published the process. The no glass rule also means a retail glass bottle customer must go elsewhere."],
      ],
      insider:
        "Line operators run the filler and capper, check fill weights and clear jams. A maintenance mechanic keeps pumps, seals and filler heads working, because a small leak stops a line. Quality checks seals, torque, date codes and weights at intervals, and a metal detector or X ray at the end of the line is a common last control. A packaging engineer qualifies bottles and caps, and a planner schedules runs by pack size to limit changeover. Operators read OEE, the share of scheduled time spent making good product, as a daily score.",
      fact: "FDA's technical guide says a finished food with water activity controlled to 0.85 or less is not subject to 21 CFR Parts 108, 113 and 114.",
      trap: "The trap is to treat hot fill as a universal safety step. It works for acid products with the right pH; for low acid or low sugar products it is not enough on its own, and pH and water activity must be measured per product. Another trap is to assume one line can fill everything. Viscosity, particulates, container type and allergen risk differ, and each line has a short list of products it fits.",
      deeper:
        "Fill capability is a strategic boundary. Choosing not to offer hot fill or glass is a choice to serve fewer categories in return for a simpler, cheaper plant, and it should be tested against what customers ask for. Count the requests turned away. Aseptic capacity would open longer shelf life retail and foodservice formats, but it requires validated sterilization and a tight process authority review. Pack mix also matters for margin: small packs carry more labor and label cost per pound than totes. For a consultant the questions are: which fill types the plant owns, which customers it declines for lack of a fill type, how many hours each line runs per week, what the OEE is, and what share of volume is in the three biggest pack sizes.",
      jots: ["pH 4.6 and aw 0.85 sort products", "Hot fill suits acid products only", "Fill type limits which customers fit"],
      terms: [
        ["Hot fill", "Filling an acid product hot, then capping and inverting so the heat sanitizes the closure."],
        ["Cold fill", "Filling a product that is safe by sugar, acid, preservatives or refrigeration, at low temperature."],
        ["Aseptic filling", "Filling a commercially sterile product into presterilized containers in a sterile environment."],
        ["Low acid food", "A food with finished pH above 4.6 and water activity above 0.85."],
        ["OEE", "Overall equipment effectiveness: the share of scheduled time a line makes good product at full speed."],
        ["Tote", "A large reusable bulk container for liquids, often moved by forklift."],
      ],
      refs: ["d-ecfr-113-3", "d-ecfr-114-3", "d-fda-aw", "d-hot-fill", "d-amoretti-copack", "d-amoretti-peach-puree"],
      check: {
        q: "A sugar free syrup has a pH of 5.0. Is hot fill alone enough to make it shelf stable?",
        choices: [
          "Yes, because hot fill sterilizes everything",
          "Yes, if the bottle is glass",
          "No: its pH is above 4.6 and its sugar no longer holds water, so it needs a validated process or preservation design",
        ],
        answer: 2,
        why: "Hot fill works for acid products. Above pH 4.6 the product is outside the acid food definition, and without sugar the water activity does not help either.",
      },
      ask: [
        "A prospect wants glass bottled sugar free syrup with a 12 month shelf life. Can this plant serve them?",
        "Not if the plant has no hot fill or glass filling, and not without process validation for a low sugar, higher pH product. The honest answer lists the missing capabilities, the capital to add them, and the volume the prospect would bring. Then decide whether to partner or decline.",
      ],
    },
    {
      id: "d-food-safety",
      title: "Food safety is a written system of hazard analysis, controls and proof, not an inspection at the end",
      concept: "Preventive controls",
      definition:
        "Food safety in US plants is organized by the FSMA Preventive Controls for Human Food rule, 21 CFR Part 117. The sequence is: a written hazard analysis (117.130) that considers biological, chemical, including allergens, and physical hazards; preventive controls for each significant hazard (117.135), which include process controls, allergen controls, sanitation controls, supply chain controls and a recall plan; monitoring with written procedures (117.145); corrective actions; and verification (117.165) that the controls work. HACCP, Hazard Analysis and Critical Control Points, is the older method behind this; the rule keeps controls at critical control points where a plant has them. Verification includes calibrating instruments, product testing and, where a ready to eat food is exposed to the environment, environmental monitoring, which means swabbing surfaces for environmental pathogens. A written recall plan under 117.139 names who notifies customers, how the public is warned, how effectiveness is checked and how product is disposed of. A preventive controls qualified individual reviews the records.",
      why: "A plant either controls hazards by design or finds them by accident. A recall costs product, line time, customer trust and sometimes the customer relationship itself, and a failed audit can stop sales to large buyers. Records are also the plant's only evidence: if a control was done but not documented, it did not happen in an inspector's eyes. The program is a fixed cost that does not scale with volume, which makes it a heavier burden for smaller plants.",
      example:
        "Nuts show how the system works. Salmonella outbreaks traced to raw almonds led to a rule that every California almond handler must treat almonds to achieve a minimum Salmonella reduction. Under 7 CFR 981.442(b) handlers apply a treatment process determined to achieve at least a 4 log reduction, per a published treatment study. A paste maker that receives treated almonds can use that as a supply chain applied control under its hazard analysis, as long as it verifies the supplier's certificate. A fruit puree plant, by contrast, controls its pathogens with a validated heat step and monitors the temperature at the outlet, because heat is its control.",
      amoretti: [
        ["Company says", "Amoretti says its facility is SQF certified, and its about page says the plant was recently reconstructed with equipment that raised capacity more than 50 times."],
        ["Inferred", "As a US food facility handling nuts, fruit and liquids, Amoretti must hold a written food safety plan with a recall plan under 21 CFR 117. Its plan is private and has not been published."],
      ],
      insider:
        "The food safety manager owns the plan, often the preventive controls qualified individual. Daily work includes reviewing monitoring records, such as temperature logs and metal detector checks, within the timeframes the rule sets, running the corrective action log, and managing the environmental swabbing schedule. Sanitation crews clean at night, and their work is verified by swabs and inspection. Production operators carry out monitoring steps and sign records, so food safety is a task for the whole plant. Customers and auditors read these records, so the manager spends much of the week preparing for, or answering, an audit.",
      fact: "Under 21 CFR 117.165(a)(4)(i), monitoring and corrective action records must be reviewed within 7 working days of creation, unless a written justification supports longer.",
      trap: "The trap is to treat testing as the control. Finished product testing is a verification step, and a negative result from a few samples does not prove a lot is safe. The control is the process: the kill step, the sanitation, the supplier check. Another trap is to write a plan once and file it: the rule expects monitoring, corrective action and review with records.",
      deeper:
        "HACCP thinking asks which steps are critical and what limit each must meet. In a plant making many product types, the hard part is that hazards differ by product: a nut paste, a sugar syrup and a fruit puree have different hazard profiles, so one plan holds many product specific analyses. Environmental monitoring only applies if a ready to eat food is exposed to the environment and a pathogen is a hazard requiring a control (117.165(a)(3)). That makes the hazard analysis the document to read first: it says which controls the plant believes it needs, and an inspector will compare it with what the floor does. Ask when the hazard analysis was last reviewed, what corrective actions were opened last year, and when the recall plan was last exercised.",
      jots: ["Hazard analysis comes before controls", "Monitor, correct, then verify", "Records are the proof"],
      terms: [
        ["FSMA", "The Food Safety Modernization Act, which moved US food law toward preventing hazards."],
        ["Preventive controls", "Written measures, such as process, allergen, sanitation and supply chain controls, that minimize significant hazards."],
        ["HACCP", "Hazard Analysis and Critical Control Points: a method that finds hazards and controls them at critical steps."],
        ["Environmental monitoring", "Swabbing plant surfaces to test for environmental pathogens."],
        ["Recall plan", "A written procedure for notifying customers, warning the public and disposing of product."],
        ["PCQI", "Preventive controls qualified individual: the trained person who oversees and reviews the food safety plan."],
      ],
      refs: ["d-ecfr-117-130", "d-ecfr-117-135", "d-ecfr-117-139", "d-ecfr-117-145", "d-ecfr-117-165", "d-ams-981-442", "d-sciencedirect-almond", "d-amoretti-about", "d-nsf-sqf"],
      check: {
        q: "A plant tests finished product and finds nothing. Why is that not enough?",
        choices: [
          "Testing is illegal under FSMA",
          "A few negative tests do not prove the lot is safe; the controls and their records do",
          "Only the customer can test",
        ],
        answer: 1,
        why: "Under 21 CFR 117.165 product testing is a verification activity. The preventive controls themselves, such as a validated heat step or supplier control, are what minimize the hazard.",
      },
      ask: [
        "How would you tell whether a mid sized plant's food safety plan is working or just filed?",
        "Ask to see monitoring records for the last month, the corrective action log and the last mock recall. A working plan has records with signatures and dates, open actions with owners, and a recall exercise that found real gaps. A filed plan has blank logs, no open actions and a recall plan nobody has read.",
      ],
    },
    {
      id: "d-allergens",
      title: "Allergen control is a sequencing and cleaning problem, and one miss becomes a recall",
      concept: "Allergens",
      predict: {
        q: "A line makes a tree nut paste and a sugar free syrup. Which order needs the deep wet clean?",
        choices: ["Syrup first, then nut paste", "Nut paste first, then syrup", "Both orders need it equally"],
        answer: 1,
        why: "Nut residue in the syrup would be an undeclared allergen. Syrup residue in a nut paste adds no allergen, because the nut paste's label already declares tree nuts. That asymmetry is why plants schedule allergen products last, just before the full sanitation, so no wet clean is needed between runs in the week.",
      },
      definition:
        "FDA lists nine major food allergens: milk, eggs, fish, crustacean shellfish, tree nuts, peanuts, wheat, soybeans and sesame. The Food Allergen Labeling and Consumer Protection Act of 2004 (Public Law 108-282) required labels to declare them, and the FASTER Act of 2021 (Public Law 117-11) added sesame, effective January 1, 2023. Almonds are tree nuts, so almond and pistachio pastes carry a tree nut declaration. The plant risk is cross contact, FDA's term for the inadvertent introduction of a major food allergen into a product. Under 21 CFR 117.135(c)(2), allergen controls must protect food from cross contact during storage, handling and use, and make sure the finished food label is correct. Plants do this by scheduling allergen products last, by dedicating lines or equipment, by cleaning between runs with a validated wet clean, by testing swabs for allergen protein, and by label controls that match the right label to the right product.",
      why: "A single mix up can recall thousands of units, and allergen mistakes are among the most common recall causes. The cost is the cleaning time itself: every nut to non nut changeover is hours of line time with no product made. It also shapes the scheduling logic of the whole plant and how much a company can offer in small runs.",
      example:
        "FDA's Reportable Food Registry report for September 2009 to September 2014 showed undeclared allergens rising from 30 percent of all food recalls in year 1 to 47 percent in year 5, as reported by Food Safety News. Illustrative: in Lab D, a six batch week with two nut pastes, three syrups and a puree costs 12.5 hours of changeover when nut batches are scattered through the week, and 4.5 hours in the best order, which runs the non nut batches first and the two nut pastes last. All 8 hours saved come from two avoided wet cleans, 240 minutes each. The full sanitation after the last batch is the same for any order, so Lab D does not count it.",
      amoretti: [
        ["Company says", "Amoretti's Premium Brown Sugar Syrup page says it is produced in a facility that uses milk, tree nuts, peanuts, soy, eggs and wheat."],
        ["Company says", "Amoretti's brochure lists a roasted black sesame praline among its straight use ingredients."],
        ["Inferred", "Sesame has been a major allergen since January 2023, and the syrup page statement does not mention it. The page may predate the change, so it is a question for the company, not a finding."],
      ],
      insider:
        "The allergen program sits with quality and the food safety lead, but it runs through the planner, who orders the week to keep allergen runs last, and through sanitation, who execute the wet clean. Cleaning is verified by swabs sent to a lab or tested with rapid kits, and a clean passes only when allergen protein is not detected. Label control staff check the right artwork on each lot, and the receiving team checks the allergen declarations of incoming ingredients. When a customer asks for a product without a nut declaration, the planner and quality jointly decide whether the line can honestly run it.",
      fact: "Some manufacturers changed recipes after the FASTER Act and added small amounts of sesame that were not there before, according to FDA's own consumer page.",
      trap: "The trap is to treat an advisory statement, made in a facility that also processes tree nuts, as the control. It tells a buyer about risk, but it does not replace the controls 21 CFR 117.135(c)(2) requires. Another trap is to see cleaning as pure cost: a validated clean is what lets the plant sell a product without a nut declaration at all.",
      deeper:
        "The FASTER Act created a choice: segregate or declare. FDA notes that some manufacturers changed recipes after the act took effect and added small amounts of sesame. Adding and declaring an allergen spares a plant from proving it is kept out by cross contact controls. For a plant running many products, adding an allergen to the shared facility declaration is cheaper than validating a clean, but it narrows the market, since buyers who need an allergen free supply will go elsewhere. Allergen status also travels with ingredients: a nut paste used as a flavor in a syrup makes the syrup a nut product. Ask which allergens are on which lines, how each changeover is validated, how often rework is made, and what the plant's customers require. Then use Lab D to see how much time the plant spends on the cleaning order alone.",
      jots: ["Cross contact is the plant risk", "Allergen products run last", "Wet clean needs swab proof"],
      terms: [
        ["Major food allergen", "One of nine foods that US law requires to be declared: milk, eggs, fish, crustacean shellfish, tree nuts, peanuts, wheat, soybeans and sesame."],
        ["FALCPA", "The Food Allergen Labeling and Consumer Protection Act of 2004."],
        ["FASTER Act", "The 2021 law that made sesame the ninth major allergen, effective January 1, 2023."],
        ["Cross contact", "The inadvertent introduction of a major food allergen into a product."],
        ["Wet clean", "A full cleaning with water and detergent, then verification, used to remove allergen residue."],
        ["Changeover", "The work to switch a line from one product to the next, including cleaning."],
      ],
      refs: ["d-fda-faster", "d-fda-food-allergies", "d-fda-allergen-guidance", "d-ecfr-117-135", "d-fsn-allergen-recalls", "d-amoretti-brown-sugar", "d-amoretti-brochure"],
      check: {
        q: "Which statement about allergen controls is right?",
        choices: [
          "A made in a facility that processes nuts statement replaces cleaning between runs",
          "21 CFR 117.135(c)(2) requires controls against cross contact and correct allergen labeling, whatever the facility statement says",
          "Allergen controls apply only to peanuts",
        ],
        answer: 1,
        why: "The preventive controls rule requires allergen controls for cross contact and for labeling. A facility statement is disclosure, not control.",
      },
      ask: [
        "A customer wants a nut free syrup from a plant that also makes nut pastes. What do you ask?",
        "Ask about the validated wet clean between nut and non nut runs, the swab results, the line scheduling, the shared equipment, and the label controls. Then ask whether the claim can be made honestly or whether a dedicated line is needed. A confident yes with no swab data is a warning sign.",
      ],
    },
    {
      id: "d-certifications",
      title: "Certifications are how customers audit a plant without visiting, and each one has a different job",
      concept: "Certifications",
      definition:
        "The Global Food Safety Initiative, GFSI, is a benchmarking body. It does not certify companies: its own page says its requirements are not a standard a business can be audited against, so it relies on recognized certification programme owners. FSSC 22000 and BRCGS are among them, and SQF, owned by FMI, The Food Industry Association, and run by its SQFI division, is GFSI benchmarked too. An accredited third party audits a plant against one scheme, and large buyers often require it. Other certifications answer different questions. Organic is USDA's National Organic Program, 7 CFR Part 205: handlers need certification, and 205.301 sets composition: 100 percent organic, organic at 95 percent or more, or made with organic ingredients at 70 percent or more. Kosher is third party rabbinic supervision of ingredients and production by a mashgiach who checks the plant. Halal is third party certification to Islamic dietary standards. Non GMO is a claim that ingredients are not genetically engineered, checked by a program.",
      why: "Certifications are the price of entry to large customers and a cost the plant carries every year: audit fees, staff time and equipment. They also constrain operations. Organic requires separation from prohibited substances, and kosher and halal limit ingredients, including alcohol in flavors for some halal certifiers. Each added claim narrows the production schedule and multiplies paperwork, so a plant must choose which ones earn their cost.",
      example:
        "Amoretti claims several. Its about page says its facility is SQF certified, its co-packing page says the facility is SQF, Kosher certified and Non GMO, and many products are TTB approved. Its Premium Brown Sugar Syrup page says Kosher Pareve and GMO or GEO free, while its spreads are listed as Kosher dairy, so kosher status splits products into classes. The USDA numbers show how thresholds work: a product labeled organic must hold at least 95 percent organic ingredients by weight or fluid volume, excluding water and salt, and made with organic ingredients needs at least 70 percent.",
      amoretti: [
        ["Company says", "Amoretti says its facility is SQF certified, Kosher certified and Non GMO, and that many of its products are TTB approved."],
        ["Inferred", "Amoretti sells some products described as organic, such as agave nectars and finishing olive oils, but the pages reviewed show no organic or halal certificate for the plant itself. A customer needing either would have to ask. A 35 percent alcohol vanilla extract is also a question for halal buyers, since at least one halal certifier states that alcohol in flavors disqualifies a product."],
      ],
      insider:
        "The quality or regulatory manager keeps the certificate calendar: when each audit is due, which findings are open and which customers need which letter. Customers send questionnaires and request copies of certificates, kosher letters of certification and organic certificates, which regulatory affairs supplies. Before an audit, the plant runs an internal audit, checks records and trains staff. The kosher supervisor visits and signs off on ingredient changes, so purchasing must clear a new raw material before it is bought, not after.",
      fact: "GFSI's benchmarking requirements were first created in 2001 by a group of retailers who wanted to harmonize food safety standards across the global supply chain.",
      trap: "The trap is to treat GFSI as a certificate a plant can hold. GFSI benchmarks schemes; the plant is certified to a scheme such as SQF or BRCGS. Another trap is to stack certifications without counting what they do to the schedule: an extra claim means an extra constraint on which ingredients, lines and cleaning rules can be used.",
      deeper:
        "Each certification is a lever on revenue and a constraint on cost. Retail and large foodservice customers often make a GFSI scheme a condition of listing, so its absence is a revenue ceiling. Organic, kosher and halal are market segment keys, and each needs its own ingredient files and supervision. Because the rules overlap, one approach is to design products to the strictest common rules, though that can raise costs for products that did not need it. For a consultant the questions are: which certifications each top customer requires, what each costs a year in fees and staff time, what share of revenue depends on each, and which claims appear on labels without a certificate behind them. A claim without paper is the exposure to find.",
      jots: ["GFSI benchmarks, it does not certify", "SQF and BRCGS are audited schemes", "Organic needs 95 percent organic content"],
      terms: [
        ["GFSI", "Global Food Safety Initiative: benchmarks food safety certification schemes for buyers."],
        ["SQF", "Safe Quality Food: a GFSI benchmarked food safety certification scheme."],
        ["BRCGS", "A GFSI recognized food safety certification scheme."],
        ["FSSC 22000", "A GFSI recognized food safety management certification scheme."],
        ["Kosher", "Food produced and supervised under Jewish dietary law, certified by a rabbinic agency."],
        ["Halal", "Food produced to Islamic dietary standards, certified by a third party."],
        ["Organic (NOP)", "Food produced and handled under USDA's National Organic Program, 7 CFR Part 205."],
      ],
      refs: ["d-gfsi", "d-sqfi-edition9", "d-nsf-sqf", "d-ecfr-7-205-301", "d-ou-mashgiach", "d-ifanca", "d-halal-alcohol", "d-amoretti-about", "d-amoretti-copack", "d-amoretti-brown-sugar"],
      check: {
        q: "A buyer asks for a GFSI certificate. What is the right reading?",
        choices: [
          "GFSI audits and certifies the plant directly",
          "The plant needs certification to a GFSI recognized scheme such as SQF, BRCGS or FSSC 22000, from an accredited auditor",
          "Any food safety plan counts",
        ],
        answer: 1,
        why: "GFSI benchmarks schemes. Plants are certified to a recognized scheme by accredited third party auditors.",
      },
      ask: [
        "A growing customer wants organic and kosher versions of a syrup. What do you check before saying yes?",
        "Check whether the ingredients and processing aids qualify, which line and cleaning rules apply, what the certifier requires and the cost, and how much volume depends on it. Organic needs separation and ingredient files, and kosher needs supervisor approval for each raw material. Quote with those costs included.",
      ],
    },
    {
      id: "d-sku-complexity",
      title: "A catalog of thousands of SKUs means the plant sells changeovers and inventory, not just product",
      concept: "SKU complexity",
      definition:
        "A SKU, or stock keeping unit, is one product in one flavor and one pack size. A formula in four pack sizes is four SKUs, so SKU counts grow much faster than formulas. Each SKU brings short runs, changeovers with cleaning and line clearance, a minimum order quantity, inventory that ages against its shelf life, and obsolescence when it stops selling. Plants manage this by making fast movers to stock and the long tail to order; by postponement, which means making a bulk base and filling or labeling to order; and by ranking SKUs by revenue so the tail is priced for its cost. Co manufacturing means making product to another company's specification, and private label means putting a retailer's or brand's name on it. Both fill capacity and tie customers in, but they bring minimums, formula ownership questions and label control.",
      why: "Complexity cost is invisible in an average margin. A SKU that sells little still takes a changeover and a batch, and each changeover takes hours with no product made. Inventory and shelf life add working capital and write off risk. That is why a plant with thousands of SKUs can look profitable on the P&L and still lose money on the tail, and why minimum order quantities exist.",
      example:
        "Amoretti's private label minimum is 2,000 units per flavor per pack size. A buyer who wants 5 flavors in 3 pack sizes has 15 combinations, so a minimum commitment of 30,000 units. Amoretti says shelf life is generally 8 to 12 months and that it ships nothing with 90 days or less left, so a buyer has roughly 5 to 9 months to sell a 2,000 unit run before it becomes closeout stock. That arithmetic is mine, from Amoretti's published numbers. Illustrative: in Lab D, a line running 4 week cycles with 40 run hours a week hits capacity at about 76 SKUs with the scattered order, or 212 SKUs with the best ordering.",
      amoretti: [
        ["Company says", "Amoretti says it serves over 3,500 products on its about page, nearly 3,500 in its brochure, and a catalog of over 2,500 products on its co-packing page."],
        ["Company says", "For private label it requires 2,000 units per flavor per pack size, and for custom items a minimum batch of 2,000 to 4,000 lbs, while its FAQ says it has never had a minimum order requirement for catalog orders."],
        ["Inferred", "The three counts probably use different scopes or dates, for example SKUs versus formulas versus catalog items. A consultant should ask for a definition of the SKU count and its trend."],
      ],
      insider:
        "The demand planner forecasts by SKU and decides what to make to stock. The production planner sequences runs to cut changeovers and watches shelf life. Customer service handles minimums and lead times, and tells buyers when a run is not worth making. The warehouse manager checks first expired, first out and flags stock nearing its date. Finance runs the inventory write off report. Together they decide which SKUs to rationalize, and the sales team resists, because every SKU belongs to a customer who asked for it.",
      fact: "Amoretti's FAQ says it has never had a minimum order requirement, yet its private label minimum is 2,000 units per flavor and pack size, and custom batches start at 2,000 pounds.",
      trap: "The trap is to count SKUs as a sign of strength. More SKUs can mean more customers served, but only if each earns its changeover and its inventory. Another trap is to treat one margin per product as the real number, ignoring the changeover hours and write offs that tail SKUs generate. Look for contribution after complexity, not gross margin.",
      deeper:
        "Pareto effects usually apply: a small share of SKUs carry most of the revenue, and the long tail carries most of the complexity. Make to order shifts inventory risk to the customer through minimums and lead times; make to stock shifts it to the company. Postponement splits the difference by holding bulk. The scheduling lab shows the mechanism: changeover hours per batch times batches per week is a capacity tax, and the tax grows with SKU count, not volume. A consultant should ask for the top 20 percent of SKUs by revenue, the number of batches per week, average changeover hours per batch, the share of production time spent in changeover, inventory days by class and write offs last year. Then ask which SKUs the plant would drop first and who objects.",
      jots: ["SKUs multiply faster than formulas", "Changeovers are a capacity tax", "Minimums shift inventory risk to buyers"],
      terms: [
        ["SKU", "Stock keeping unit: one product in one flavor and pack size."],
        ["MOQ", "Minimum order quantity: the smallest run a supplier will make."],
        ["Make to order", "Producing only against a customer's order, with a lead time."],
        ["Make to stock", "Producing ahead against a forecast and holding inventory."],
        ["Postponement", "Holding a bulk base and finishing, filling or labeling it only when ordered."],
        ["Co manufacturing", "Making a product to another company's specification, often in its name."],
        ["Private label", "A product sold under a retailer's or brand's own name but made by another company."],
      ],
      refs: ["d-amoretti-about", "d-amoretti-copack", "d-amoretti-faq", "d-amoretti-brochure"],
      check: {
        q: "A plant doubles its SKUs while total volume stays the same. What happens to line time?",
        choices: [
          "More batches mean more changeovers, so less of the week makes product",
          "Nothing, because volume is unchanged",
          "Line time falls, because smaller runs are quicker",
        ],
        answer: 0,
        why: "Changeovers scale with batch count, not with volume. The same volume split across more SKUs needs more batches, and each batch brings cleaning time.",
      },
      ask: [
        "A client says it has 3,500 SKUs and wants to cut cost. Where do you start?",
        "Start with the SKU definition, then rank SKUs by revenue and by batches per year. Compute changeover hours and write offs for the tail and compare them with its contribution. The first cut is usually tail SKUs that are near duplicates of a formula in another pack size, with the customer conversation planned before the cut.",
      ],
    },
  ],
  labs: [scheduler],
  sources: {
    "d-ecfr-117-130": ["eCFR · 21 CFR 117.130 Hazard analysis", "Written hazard analysis covering biological, chemical including allergens, and physical hazards.", "https://www.ecfr.gov/current/title-21/section-117.130"],
    "d-ecfr-117-135": ["eCFR · 21 CFR 117.135 Preventive controls", "Lists process, allergen, sanitation, supply chain and recall plan controls; allergen controls at (c)(2).", "https://www.ecfr.gov/current/title-21/section-117.135"],
    "d-ecfr-117-139": ["eCFR · 21 CFR 117.139 Recall plan", "Requires a written recall plan covering notification, public warning, effectiveness checks and disposal.", "https://www.ecfr.gov/current/title-21/section-117.139"],
    "d-ecfr-117-145": ["eCFR · 21 CFR 117.145 Monitoring", "Requires written monitoring procedures, frequency and records for preventive controls.", "https://www.ecfr.gov/current/title-21/section-117.145"],
    "d-ecfr-117-165": ["eCFR · 21 CFR 117.165 Verification", "Verification includes calibration, product testing, environmental monitoring and records review.", "https://www.ecfr.gov/current/title-21/section-117.165"],
    "d-ecfr-117-405": ["eCFR · 21 CFR 117.405 Supply chain program", "A receiving facility must have a written risk based supply chain program for hazards needing supplier control.", "https://www.ecfr.gov/current/title-21/section-117.405"],
    "d-ecfr-113-3": ["eCFR · 21 CFR 113.3 Definitions", "Defines low acid food, aseptic processing and packaging, commercial sterility and lot.", "https://www.ecfr.gov/current/title-21/section-113.3"],
    "d-ecfr-114-3": ["eCFR · 21 CFR 114.3 Definitions", "Defines acid foods as natural pH 4.6 or below.", "https://www.ecfr.gov/current/title-21/section-114.3"],
    "d-ecfr-7-205-301": ["eCFR · 7 CFR 205.301 Product composition", "Sets 100 percent organic, organic at 95 percent or more, and made with organic at 70 percent or more.", "https://www.ecfr.gov/current/title-7/section-205.301"],
    "d-fda-faster": ["FDA · The FASTER Act: sesame is the ninth major food allergen", "Lists the nine major allergens, the January 1, 2023 date and notes recipe changes by manufacturers.", "https://www.fda.gov/food/food-allergies/faster-act-sesame-ninth-major-food-allergen"],
    "d-fda-food-allergies": ["FDA · Food allergies", "Defines cross contact and states FDA checks controls and labeling controls in inspections.", "https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/food-allergies"],
    "d-fda-allergen-guidance": ["FDA · Questions and answers regarding food allergen labeling (Edition 5, January 2025)", "FALCPA is Public Law 108-282 of August 2004 and the FASTER Act is Public Law 117-11 of April 2021.", "https://www.fda.gov/regulatory-information/search-fda-guidance-documents/guidance-industry-questions-and-answers-regarding-food-allergen-labeling-edition-5"],
    "d-fsn-allergen-recalls": ["Food Safety News · Undeclared allergens a leading cause of food recalls in U.S. (2017)", "Reports FDA's Reportable Food Registry rise from 30 to 47 percent undeclared allergen share, 2009 to 2014.", "https://www.foodsafetynews.com/2017/04/undeclared-allergens-a-leading-cause-of-food-recalls-in-u-s"],
    "d-gfsi": ["GFSI · Recognised certification programme owners", "States GFSI benchmarks schemes and does not certify businesses; lists BRCGS and FSSC 22000.", "https://mygfsi.com/how-to-implement/recognition/certification-programme-owners"],
    "d-sqfi-edition9": ["SQFI · SQF Food Safety Code: Food Manufacturing, Edition 9", "Marks which SQF codes are GFSI benchmarked.", "https://www.sqfi.com/docs/sqfilibraries/code-documents/edition-9/code-pdfs/20227fmin_foodmanufacturing_v3-2-final-w-links.pdf"],
    "d-nsf-sqf": ["NSF · Safe Quality Food (SQF) certification", "Describes SQF as a HACCP based food safety and quality management certification system.", "https://www.nsf.org/cn/en/food-beverage/sqf"],
    "d-ou-mashgiach": ["OU Kosher · What is a mashgiach?", "A mashgiach supervises kosher food production for compliance with Jewish law.", "https://oukosher.org/blog/articles/what-is-a-mashgiach"],
    "d-ifanca": ["IFANCA · FAQs", "Defines halal certification as third party supervision against halal ingredient and preparation standards.", "https://ifanca.org/faqs"],
    "d-hot-fill": ["Asmech Systems · Hot filling and bottle inversion", "Describes heat treatment at about 90 to 95 C, fill at 82 to 85 C, inversion and cooling, for products below pH 4.5.", "https://www.asmechsystems.co.uk/case-study/hot-filling-bottle-inversion-case-study"],
    "d-commodity-origins": ["Commodity Origins · Madagascar vanilla", "Madagascar produced 3,090 tonnes, 43 percent of 7,115 tonnes worldwide in 2024, per FAOSTAT.", "https://commodityorigins.com/countries/MDG/vanilla"],
    "d-goettingen-sava": ["Hänke et al. · Vanilla farming in the SAVA region, Madagascar (Göttingen, 2019)", "Calls SAVA the largest vanilla producing area worldwide, with about 70,000 smallholder farmers.", "https://www.uni-goettingen.de/de/document/download/a75e7f3205aebb29ba3ad57540a3e143-en.pdf/DTBS_Ha%CC%88nke_et_al_July_2019_edition.pdf"],
    "d-almond-almanac": ["Almond Board of California · 2024 Almond Almanac", "California grows 76 percent of the world's almonds, crop year 2023/24, processed by 95 handlers.", "https://www.almonds.com/sites/default/files/2024-12/Digital_Almanac_2024.pdf"],
    "d-apg-history": ["American Pistachio Growers · History", "California is 99 percent of US commercial pistachio production.", "https://americanpistachios.org/growing-and-harvesting/history"],
    "d-ams-981-442": ["USDA AMS · Almond handler certificate under 7 CFR 981.442(b)", "Handlers must apply a treatment determined to achieve the required Salmonella reduction.", "https://www.ams.usda.gov/sites/default/files/media/ABCForm55.pdf"],
    "d-sciencedirect-almond": ["Food Research International · Effect of post inoculation drying procedures on the reduction of Salmonella on almonds by thermal treatments (2020)", "States that federal rules mandate pasteurization of raw California almonds to achieve at least a 4 log reduction of Salmonella.", "https://www.sciencedirect.com/science/article/pii/S0963996919307434"],
    "d-amoretti-about": ["Amoretti · About us", "Over 3,500 products, Oxnard plant of 120,000 square feet, SQF certified, family run.", "https://amoretti.com/pages/about-us"],
    "d-amoretti-copack": ["Amoretti · CoPacking and private label services", "No hot fill or glass, 2,000 unit private label minimum, 2,000 to 4,000 lb custom batch, SQF, Kosher, Non GMO.", "https://amoretti.com/pages/copacking-private-label-services"],
    "d-amoretti-faq": ["Amoretti · FAQs", "Shelf life 8 to 12 months typical, 90 day shipping rule, no minimum for catalog orders, drums and totes on request.", "https://amoretti.com/pages/faq"],
    "d-amoretti-brown-sugar": ["Amoretti · Premium Brown Sugar Syrup", "Kosher Pareve, GMO or GEO free, facility allergen statement and use levels.", "https://amoretti.com/products/premium-brown-sugar-syrup"],
    "d-amoretti-brochure": ["Amoretti · Company brochure (November 2025)", "Pack sizes, Kosher dairy spreads, black sesame praline, nut flour range and vanilla origins.", "https://cdn.shopify.com/s/files/1/1143/3886/files/BR1055_Amoretti_Company_Brochure_111925.pdf?v=1764103969"],
    "d-amoretti-exhibitor": ["Ingredients Network · About Amoretti (company profile)", "Company describes sourcing fruits, herbs, spices, chocolates, vanillas and peppers from around the world.", "https://www.ingredientsnetwork.com/amoretti-comp476459.html"],
    "d-halal-alcohol": ["J&M Food Products · Halal food certification standards", "A halal certifier's FAQ stating that alcohol in flavors is not a kosher issue but disqualifies a product from halal certification.", "https://halalcertified.com/halal/halal-food-certification-standards"],
    "d-fda-aw": ["FDA · Inspection technical guide: Water activity (aw) in foods", "Water activity of 0.85 or less takes a food outside 21 CFR Parts 108, 113 and 114; sugar and salt control it.", "https://www.fda.gov/inspections-compliance-enforcement-and-criminal-investigations/inspection-technical-guides/water-activity-aw-foods"],
    "d-amoretti-peach-puree": ["Amoretti · Peach Craft Puree", "Fully pasteurized and shelf stable; sizes 750 ml bottle, 1 gallon, 6 gallon bucket, 55 gallon drum, 330 gallon tote.", "https://amoretti.com/products/peach-craft-puree"],
  },
};
