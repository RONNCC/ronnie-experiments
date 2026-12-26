// Facts for the eight living bear species, plus the quiz and bonus card.
// Every fact points at a key in SOURCES. Each key links to a page that was checked for the claim.
// Adult sizes are typical ranges and vary by sex, region and food supply.
window.SOURCES = {
  iucnPolar:   { label: "IUCN SSC Polar Bear Specialist Group, 2024 to 2025 report", url: "https://iucn.org/sites/default/files/2025-04/2024-2025-iucn-ssc-polar-bear-sg-report_publication_r2.pdf" },
  iucnBrown:   { label: "IUCN Red List: Ursus arctos", url: "https://www.iucnredlist.org/species/41688/121229971" },
  iucnAmBlack: { label: "IUCN Red List: Ursus americanus", url: "https://www.iucnredlist.org/species/41687/114251609" },
  iucnAsian:   { label: "IUCN Red List: Ursus thibetanus", url: "https://www.iucnredlist.org/species/22824/166528664" },
  iucnPanda:   { label: "IUCN Red List: Ailuropoda melanoleuca", url: "https://www.iucnredlist.org/species/712/121745669" },
  iucnSun:     { label: "IUCN Red List: Helarctos malayanus", url: "https://www.iucnredlist.org/species/9760/123798233" },
  iucnSloth:   { label: "IUCN Red List: Melursus ursinus", url: "https://www.iucnredlist.org/species/13143/45033815" },
  iucnSpect:   { label: "IUCN Red List: Tremarctos ornatus", url: "https://www.iucnredlist.org/species/22066/123792952" },
  britannica:  { label: "Britannica: bear (Ursidae)", url: "https://www.britannica.com/animal/bear" },
  britSun:     { label: "Britannica: sun bear", url: "https://www.britannica.com/animal/sun-bear" },
  natgeo:      { label: "National Geographic: bears", url: "https://www.nationalgeographic.com/animals/mammals/facts/bears-grizzly-polar-panda" },
  smPanda:     { label: "Smithsonian National Zoo: giant panda", url: "https://nationalzoo.si.edu/animals/giant-panda" },
  smSloth:     { label: "Smithsonian National Zoo: sloth bear", url: "https://nationalzoo.si.edu/animals/sloth-bear" },
  smAndean:    { label: "Smithsonian National Zoo: Andean bear", url: "https://nationalzoo.si.edu/animals/andean-bear" },
  sfZoo:       { label: "San Francisco Zoo: American black bear", url: "https://www.sfzoo.org/american-black-bear/" },
  wikiAsian:   { label: "Wikipedia: Asian black bear", url: "https://en.wikipedia.org/wiki/Ursus_thibetanus" },
  bcukAsian:   { label: "Bear Conservation UK: Asiatic black bear", url: "http://www.bearconservation.org.uk/asiatic-black-bear/" },
  guinness:    { label: "Guinness World Records: longest tongue on a bear", url: "https://www.guinnessworldrecords.com/world-records/544278-longest-tongue-on-a-bear" },
  usaToday:    { label: "USA Today: Brooks River brown bears and salmon", url: "https://ftw.usatoday.com/story/sports/outdoors/2023/07/13/us-brooks-river-brown-bears-break-out-the-moves-to-catch-salmon-alaska/81021359007/" },
  sciquest:    { label: "SciQuest: how big is a polar bear (summarises Polar Bears International)", url: "https://sciquest.org/how-big-is-a-polar-bear-polar-bear-size-facts/" }
};

window.BEARS = [
  {
    id: "polar",
    common: "Polar bear",
    latin: "Ursus maritimus",
    tint: "#e4ece8",
    range: "Arctic sea ice and coasts, in Canada, Alaska, Russia, Norway and Greenland",
    size: "Adult males about 350 to 590 kg",
    sizeKg: 590,
    diet: "Mostly ringed and bearded seals, hunted from sea ice",
    greeting: "Hi, I'm the polar bear. My office is the sea ice.",
    status: "Vulnerable",
    statusKey: "iucnPolar",
    statusNote: "Listed as Vulnerable because sea-ice loss from climate change is the main threat.",
    youre: {
      line: "You're this bear if you're happiest on a long, patient stakeout.",
      why: "Polar bears wait by seal breathing holes on the sea ice, sometimes for hours, to ambush their prey."
    },
    facts: [
      { text: "Hunts mainly ringed and bearded seals, and often waits at the seals' breathing holes on the sea ice to ambush them.", src: "iucnPolar" },
      { text: "Either the polar bear or the Kodiak brown bear is the largest bear, depending on how it is measured, and either can weigh up to 720 kg.", src: "britannica" },
      { text: "Some polar bears roam ranges of more than 125,000 square kilometres.", src: "britannica" },
      { text: "It can go through the summer without eating while it waits for the sea ice to form again.", src: "natgeo" }
    ],
    photo: {
      file: "assets/photos/polar.jpg", w: 800, h: 450,
      alt: "A polar bear mother and her cub on drift ice in Svalbard, with open water behind them.",
      credit: "Andreas Weith", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      source: "https://commons.wikimedia.org/wiki/File:Polar_bear_(Ursus)_maritimus_female_with_its_cub,_Svalbard_(2).jpg",
      place: "Svalbard, Norway"
    },
    sources: ["iucnPolar", "britannica", "natgeo", "sciquest"]
  },
  {
    id: "brown",
    common: "Brown bear",
    latin: "Ursus arctos",
    tint: "#f1e4d6",
    range: "North America, Europe and Asia, the widest range of any bear",
    size: "Grizzly bears about 136 to 363 kg",
    sizeKg: 363,
    diet: "Omnivore: roots, berries, insects and, on coasts, salmon",
    greeting: "Hey there! I'm the brown bear. I've got the biggest map of any bear.",
    status: "Least Concern",
    statusKey: "iucnBrown",
    statusNote: "Least Concern globally. Some small, isolated groups are threatened.",
    youre: {
      line: "You're this bear if you'll go anywhere and try almost anything.",
      why: "Brown bears live across three continents and eat everything from fish to berries, depending on the season."
    },
    facts: [
      { text: "It is the most widely distributed ursid, the bear family member that ranges across the most land.", src: "iucnBrown" },
      { text: "At Brooks Falls in Katmai National Park, Alaska, brown bears snag salmon leaping out of the water.", src: "usaToday" },
      { text: "Its habitats run from dry Asian steppes to Arctic shrublands and temperate rainforests.", src: "iucnBrown" },
      { text: "A grizzly, which is a North American brown bear, can roam 300 to 700 square kilometres.", src: "britannica" }
    ],
    photo: {
      file: "assets/photos/brown.jpg", w: 800, h: 450,
      alt: "A brown bear walking toward the camera through a dark pine forest.",
      credit: "Per Harald Olsen", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      source: "https://commons.wikimedia.org/wiki/File:Brown_bear_(Ursus_arctos)_Photo-Per_Harald_Olsen.jpg",
      place: "Norway"
    },
    sources: ["iucnBrown", "natgeo", "britannica", "usaToday"]
  },
  {
    id: "american-black",
    common: "American black bear",
    latin: "Ursus americanus",
    tint: "#e7e9e4",
    range: "Across North America, from Canada and the United States to northern Mexico",
    size: "Males about 59 to 227 kg",
    sizeKg: 227,
    diet: "Omnivore: berries, plants, nuts and insect larvae",
    greeting: "Hi! I'm the American black bear. Don't judge me by my coat.",
    status: "Least Concern",
    statusKey: "iucnAmBlack",
    statusNote: "Least Concern, with a population trend that IUCN reports as increasing.",
    youre: {
      line: "You're this bear if you feel at home almost anywhere.",
      why: "IUCN lists its habitats as forest, shrubland, grassland, wetlands, desert and artificial land, so it adapts well."
    },
    facts: [
      { text: "IUCN reports its global population trend as increasing.", src: "iucnAmBlack" },
      { text: "Like most bears, it climbs with ease and swims strongly.", src: "britannica" },
      { text: "Its diet includes berries and insect larvae when they are available.", src: "natgeo" },
      { text: "It roams home ranges of about 40 to 200 square kilometres, depending on food.", src: "britannica" }
    ],
    photo: {
      file: "assets/photos/american-black.jpg", w: 500, h: 333,
      alt: "An American black bear with a brown muzzle peeking out of tall green grass and dandelions.",
      credit: "Thomas Fuhrmann (SnowmanStudios)", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      source: "https://commons.wikimedia.org/wiki/File:American_black_bear_(Ursus_americanus)_-_Jasper_National_Park_08.jpg",
      place: "Jasper National Park, Canada"
    },
    sources: ["iucnAmBlack", "britannica", "natgeo", "sfZoo"]
  },
  {
    id: "asian-black",
    common: "Asian black bear",
    latin: "Ursus thibetanus",
    tint: "#ece6d8",
    range: "From southeastern Iran and the Himalayas to China, Japan and mainland Southeast Asia",
    size: "Males about 60 to 200 kg",
    sizeKg: 200,
    diet: "Omnivore: fruit, nuts, plants and insects",
    greeting: "Moon bear here! Look for the crescent on my chest.",
    status: "Vulnerable",
    statusKey: "iucnAsian",
    statusNote: "Vulnerable, with a population that IUCN reports as decreasing.",
    youre: {
      line: "You're this bear if you're a moonlit wanderer with a signature glow-patch.",
      why: "The pale, often crescent-shaped chest patch is why it's called the moon bear."
    },
    facts: [
      { text: "It is called the moon bear for the pale, often crescent-shaped patch on its chest.", src: "bcukAsian" },
      { text: "Its range runs from southern Iran to eastern Asia.", src: "britannica" },
      { text: "Smithsonian ecologists study Asiatic black bears alongside giant pandas in China.", src: "smPanda" },
      { text: "IUCN estimates its population fell by about 31 percent over 30 years.", src: "iucnAsian" }
    ],
    photo: {
      file: "assets/photos/asian-black.jpg", w: 500, h: 375,
      alt: "An Asian black bear with a cream-coloured chest patch standing on grass, mouth slightly open.",
      credit: "Dr. Raju Kasambe", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      source: "https://commons.wikimedia.org/wiki/File:Asian_Black_Bear_Ursus_thibetanus_by_Dr._Raju_Kasambe_05.jpg",
      place: "Bhagawan Birsa Biological Park, Ranchi, India (zoo)"
    },
    sources: ["iucnAsian", "bcukAsian", "britannica", "smPanda", "wikiAsian"]
  },
  {
    id: "giant-panda",
    common: "Giant panda",
    latin: "Ailuropoda melanoleuca",
    tint: "#ebebe6",
    range: "Mountain bamboo forests in Sichuan, Shaanxi and Gansu provinces, China",
    size: "Males up to about 113 kg",
    sizeKg: 113,
    diet: "About 99% bamboo: shoots, stems and leaves",
    greeting: "Hello! I'm the giant panda. Bamboo is my whole world.",
    status: "Vulnerable",
    statusKey: "iucnPanda",
    statusNote: "Downlisted from Endangered in 2016. Its population trend is increasing.",
    youre: {
      line: "You're this bear if your ideal day is a long, cozy snack session.",
      why: "About 99% of a giant panda's diet is bamboo, so its days are built around eating it."
    },
    facts: [
      { text: "A giant panda may need to eat 70 to 100 pounds of bamboo a day, because its digestion is so inefficient.", src: "smPanda" },
      { text: "It grips bamboo with an enlarged wrist bone that works like a pseudo-thumb.", src: "smPanda" },
      { text: "A newborn cub is about 1/900th of its mother's weight, and is pink, blind and hairless.", src: "smPanda" },
      { text: "It lives in broadleaf and coniferous forests with a dense bamboo understory, between about 1,500 and 3,000 metres.", src: "smPanda" }
    ],
    photo: {
      file: "assets/photos/giant-panda.jpg", w: 800, h: 600,
      alt: "A giant panda sitting on a rock in green shrubs, looking to one side.",
      credit: "Wayne77", license: "CC BY-SA 4.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
      source: "https://commons.wikimedia.org/wiki/File:Beauval_-_Panda_g%C3%A9ant_06.jpg",
      place: "Zoo de Beauval, France (zoo)"
    },
    sources: ["iucnPanda", "smPanda"]
  },
  {
    id: "sun",
    common: "Sun bear",
    latin: "Helarctos malayanus",
    tint: "#f3e6cf",
    range: "Lowland tropical rainforest from northeast India and Myanmar through Borneo and Sumatra",
    size: "About 27 to 65 kg, the smallest bear",
    sizeKg: 65,
    diet: "Honey, insect larvae, fruit and insects",
    greeting: "Hi, I'm the sun bear. I'm small, but I climb like a pro.",
    status: "Vulnerable",
    statusKey: "iucnSun",
    statusNote: "Vulnerable, with a population trend that IUCN reports as decreasing.",
    youre: {
      line: "You're this bear if you're small, bold and have a serious sweet tooth.",
      why: "It is the smallest bear, and it is nicknamed the honey bear because it loves honey."
    },
    facts: [
      { text: "It is the smallest bear in the world, at about 27 to 65 kg.", src: "britSun" },
      { text: "Its tongue can reach 20 to 25 cm, the longest tongue in the bear family, and it uses it to pull termites and honey from tree trunks and nests.", src: "guinness" },
      { text: "It is sometimes called the honey bear because it loves honey.", src: "britannica" },
      { text: "IUCN lists it as Vulnerable and decreasing, with its forest habitat under pressure.", src: "iucnSun" }
    ],
    photo: {
      file: "assets/photos/sun.jpg", w: 500, h: 375,
      alt: "A sun bear in a wire cage reaching out with its long pink tongue to take a leaf from a hand.",
      credit: "Ninjakeg", license: "CC BY-SA 3.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
      source: "https://commons.wikimedia.org/wiki/File:Malayan_sun_bear.JPG",
      place: "Avilon Zoo, Philippines (zoo)"
    },
    sources: ["iucnSun", "britSun", "britannica", "guinness"]
  },
  {
    id: "sloth",
    common: "Sloth bear",
    latin: "Melursus ursinus",
    tint: "#ebe2d4",
    range: "Dry and moist forests of India, Sri Lanka and southern Nepal",
    size: "About 90 to 140 kg",
    sizeKg: 140,
    diet: "Termites and ants, about 95% of the diet outside fruiting season",
    greeting: "Hiya! I'm the sloth bear. I'm not slow, and I love termites.",
    status: "Vulnerable",
    statusKey: "iucnSloth",
    statusNote: "Vulnerable, with a population trend that IUCN reports as decreasing.",
    youre: {
      line: "You're this bear if you're a playful clown with a big appetite for small snacks.",
      why: "Termites and ants make up about 95% of its diet outside fruiting season, and its cubs hitch rides on its back."
    },
    facts: [
      { text: "Adults are missing their top two front teeth, which lets them slurp termites up through a gap.", src: "smSloth" },
      { text: "Outside fruiting season, insects make up 95% of its diet.", src: "smSloth" },
      { text: "It routinely carries its cubs on its back, which few other bears do.", src: "smSloth" },
      { text: "Its name is a mix-up: the scientist who first described it in 1791 thought it was related to sloths.", src: "smSloth" }
    ],
    photo: {
      file: "assets/photos/sloth.jpg", w: 800, h: 541,
      alt: "A sloth bear standing on grey rock with a cub riding on its back.",
      credit: "L. Shyamal", license: "CC BY-SA 3.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/3.0/",
      source: "https://commons.wikimedia.org/wiki/File:MelursusUrsinusFemaleCub.jpg",
      place: "Daroji Sloth Bear Sanctuary, Karnataka, India"
    },
    sources: ["iucnSloth", "smSloth", "britannica"]
  },
  {
    id: "spectacled",
    common: "Spectacled bear",
    latin: "Tremarctos ornatus",
    tint: "#e5ebe0",
    range: "The Andes of South America, from western Venezuela to Bolivia, in cloud and grassland habitats",
    size: "Males up to about 154 kg, females up to about 81 kg",
    sizeKg: 154,
    diet: "Mostly plants, such as bromeliads and fruit, plus some small animals",
    greeting: "Hola! I'm the spectacled bear. Those pale rings are my glasses.",
    status: "Vulnerable",
    statusKey: "iucnSpect",
    statusNote: "Vulnerable, with a population trend that IUCN reports as decreasing.",
    youre: {
      line: "You're this bear if you love a cozy treetop nest and the night shift.",
      why: "It builds stick platforms in trees to reach food and sleep, and it is mostly active at night."
    },
    facts: [
      { text: "It is the only bear native to South America.", src: "smAndean" },
      { text: "It builds stick platforms in trees to reach food and to sleep.", src: "smAndean" },
      { text: "Males can weigh up to about 154 kg, and females rarely exceed about 81 kg.", src: "smAndean" },
      { text: "It is mostly active at night, and fruit and bromeliads are its favourite foods.", src: "smAndean" }
    ],
    photo: {
      file: "assets/photos/spectacled.jpg", w: 710, h: 800,
      alt: "A spectacled bear sitting upright on grass, with pale markings around its eyes and across its chest.",
      credit: "Steve Wilson", license: "CC BY 2.0", licenseUrl: "https://creativecommons.org/licenses/by/2.0/",
      source: "https://commons.wikimedia.org/wiki/File:Rare_Spectacled_or_Andean_Bear_(31645919165).jpg",
      place: "Chester Zoo, UK (zoo)"
    },
    sources: ["iucnSpect", "smAndean"]
  }
];

// Quiz: each option points at one bear. The bear with the most picks wins.
// Ties go to whichever bear comes first in BEARS.
window.QUIZ = [
  {
    q: "Your ideal weekend looks like…",
    options: [
      { label: "Waiting quietly by a seal's breathing hole on the ice", bear: "polar", why: "you like a long, patient wait for the perfect moment" },
      { label: "Watching fish leap upstream", bear: "brown", why: "you're happy to try whatever the season offers" },
      { label: "Wandering the forest edge for berries", bear: "american-black", why: "you adapt to almost anywhere" },
      { label: "A long, cozy afternoon with bamboo", bear: "giant-panda", why: "you're happiest with a steady routine" }
    ]
  },
  {
    q: "Your snack of choice is…",
    options: [
      { label: "Honey, the sweeter the better", bear: "sun", why: "you have a serious sweet tooth" },
      { label: "Termites, crunchy and plentiful", bear: "sloth", why: "small snacks by the thousand suit you" },
      { label: "Fruit and bromeliads from a cloud forest", bear: "spectacled", why: "you like fresh fruit from the treetops" },
      { label: "Whatever is on the menu, honestly", bear: "brown", why: "you're an omnivore at heart" }
    ]
  },
  {
    q: "How do you get around?",
    options: [
      { label: "Long solo walks across big territories", bear: "brown", why: "you like a big map" },
      { label: "Quietly up a tree, under the moon", bear: "asian-black", why: "you prefer a moonlit wander" },
      { label: "Building a cozy platform up in the trees", bear: "spectacled", why: "you build a cozy nest and love the night shift" },
      { label: "Piggyback rides with a friend", bear: "sloth", why: "you're the friend everyone wants to ride with" }
    ]
  },
  {
    q: "Which of these describes you best?",
    options: [
      { label: "Small, bold and unbeatable", bear: "sun", why: "you're small but mighty" },
      { label: "Calm, focused and a little bit of a specialist", bear: "giant-panda", why: "you love doing one thing extremely well" },
      { label: "Easy to get along with, anywhere", bear: "american-black", why: "you blend in everywhere" },
      { label: "Big, serene and hard to rattle", bear: "polar", why: "you stay calm under pressure" }
    ]
  },
  {
    q: "Pick a superpower.",
    options: [
      { label: "An impossibly long tongue", bear: "sun", why: "you can reach what others can't" },
      { label: "Swimming through anything", bear: "american-black", why: "you handle any situation with confidence" },
      { label: "A glowing crescent on your chest", bear: "asian-black", why: "you have a signature look" },
      { label: "Making a cozy nest up high", bear: "spectacled", why: "you build the perfect spot" }
    ]
  }
];

// Bonus joke card. This is not a ninth species.
window.CAL_BEAR = {
  title: "Cal Bear: a joke, not a ninth species",
  disclaimer: "An original joke character. Not made, endorsed or affiliated with UC Berkeley or UCLA, and no mascot artwork is used.",
  facts: [
    { text: "The California grizzly is on the state flag, and it has been extinct in California since 1924.", src: "wikiGrizzly" },
    { text: "The last documented California grizzly killed was shot in Tulare County in August 1922.", src: "latimes" },
    { text: "Berkeley's costumed mascot, Oski, was first shown to fans in 1941.", src: "dailycal" },
    { text: "UCLA's teams were once the Cubs, and the Bruin name was adopted in 1926, borrowed from Berkeley.", src: "ucla" }
  ],
  jokes: [
    "The state flag bear has been on the flag for over a century, and it has never once been benched.",
    "UCLA's mascot history is a hand-me-down story: Cubs, then Grizzlies, then Berkeley's Bruin name. Honestly, it's the most successful naming hand-me-down in California.",
    "The real grizzly retired from California in 1924. Cal Bear has never once asked for a pension."
  ],
  sources: {
    wikiGrizzly: { label: "Wikipedia: California grizzly bear", url: "https://en.wikipedia.org/wiki/California_grizzly_bear" },
    latimes: { label: "Los Angeles Times: California grizzly bears (2026)", url: "https://www.latimes.com/california/story/2026-08-13/we-killed-off-californias-grizzly-bears-over-century-ago-can-we-resurrect-them" },
    dailycal: { label: "Daily Cal: the history of Oski the Bear", url: "https://www.dailycal.org/archives/oski-the-bear-the-history-of-uc-berkeleys-mascot/article_f1551705-344e-5f86-8218-5b9119c94f4a.html" },
    ucla: { label: "UCLA Newsroom: from Rags to Bruins", url: "https://newsroom.ucla.edu/magazine/ucla-mascots-history-rags-bruins" }
  }
};
