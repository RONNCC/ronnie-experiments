// Facts for the eight living bear species. Every value is taken from the
// linked sources in index.html. Typical adult ranges vary by sex and region.
window.BEARS = [
  {
    id: "polar",
    common: "Polar bear",
    latin: "Ursus maritimus",
    tint: "#e4ece8",
    range: "Arctic sea ice and coasts in Canada, Alaska, Russia, Norway and Greenland",
    size: "Adult males about 350 to 590 kg",
    sizeKg: 590,
    diet: "Mostly ringed and bearded seals, hunted from sea ice",
    fact: "Polar bears wait by seal breathing holes on the sea ice and ambush their prey there.",
    greeting: "Hi, I'm the polar bear. My office is the sea ice.",
    status: "Vulnerable",
    sources: [
      ["IUCN SSC Polar Bear Specialist Group, 2024 to 2025 report", "https://iucn.org/sites/default/files/2025-04/2024-2025-iucn-ssc-polar-bear-sg-report_publication_r2.pdf"],
      ["WildlifeDB, Ursidae", "https://www.wildlifedb.com/families/ursidae"]
    ]
  },
  {
    id: "brown",
    common: "Brown bear",
    latin: "Ursus arctos",
    tint: "#f1e4d6",
    range: "North America, Europe and Asia, the widest range of any bear",
    size: "About 92 to 357 kg",
    sizeKg: 357,
    diet: "Omnivore: roots, berries, insects and, on coasts, salmon",
    fact: "Alaskan brown bears sometimes catch spawning salmon as the fish leap out of the water.",
    greeting: "Hey there! I'm the brown bear. I've got the biggest map of any bear.",
    status: "Least Concern",
    statusNote: "Globally. Some small isolated groups are threatened.",
    sources: [
      ["IUCN Red List: Ursus arctos", "https://www.iucnredlist.org/species/41688/121229971"],
      ["National Geographic: bears", "https://www.nationalgeographic.com/animals/mammals/facts/bears-grizzly-polar-panda"]
    ]
  },
  {
    id: "american-black",
    common: "American black bear",
    latin: "Ursus americanus",
    tint: "#e7e9e4",
    range: "Across North America, from Canada and the United States to central Mexico",
    size: "Adult males about 60 to 140 kg",
    sizeKg: 140,
    diet: "Omnivore: berries, plants, nuts and insect larvae",
    fact: "Despite the name, coats can be black, brown, cinnamon or blonde.",
    greeting: "Hi! I'm the American black bear. Don't judge me by my coat.",
    status: "Least Concern",
    sources: [
      ["IUCN Red List: Ursus americanus", "https://www.iucnredlist.org/species/41687/114251609"],
      ["We Love Bears: types of bears", "https://lovebears.org/types-of-bears/"]
    ]
  },
  {
    id: "asian-black",
    common: "Asian black bear",
    latin: "Ursus thibetanus",
    tint: "#ece6d8",
    range: "From Iran and Afghanistan through the Himalayas to China, Japan and Southeast Asia",
    size: "About 65 to 200 kg",
    sizeKg: 200,
    diet: "Omnivore: fruit, nuts, plants and insects",
    fact: "Its pale chest crescent is why it is also called the moon bear. It is one of the best tree climbers of all bears.",
    greeting: "Moon bear here! Look for the crescent on my chest.",
    status: "Vulnerable",
    sources: [
      ["Bear Conservation: Asiatic black bear", "http://www.bearconservation.org.uk/asiatic-black-bear/"],
      ["WorldAtlas: Asian black bear", "https://animals.worldatlas.com/animals/asian-black-bear.html"]
    ]
  },
  {
    id: "giant-panda",
    common: "Giant panda",
    latin: "Ailuropoda melanoleuca",
    tint: "#ebebe6",
    range: "Mountain bamboo forests in Sichuan, Shaanxi and Gansu provinces, China",
    size: "About 70 to 125 kg, males larger",
    sizeKg: 125,
    diet: "About 99% bamboo, with shoots, stems and leaves",
    fact: "A newborn panda cub weighs about 1/900th of its mother's weight. It is pink, blind and hairless.",
    greeting: "Hello! I'm the giant panda. Bamboo is my whole world.",
    status: "Vulnerable",
    statusNote: "Downlisted from Endangered in 2016.",
    sources: [
      ["IUCN Red List: Ailuropoda melanoleuca", "https://www.iucnredlist.org/species/712/121745669"],
      ["Smithsonian National Zoo: giant panda", "https://nationalzoo.si.edu/animals/giant-panda"]
    ]
  },
  {
    id: "sun",
    common: "Sun bear",
    latin: "Helarctos malayanus",
    tint: "#f3e6cf",
    range: "Lowland tropical rainforest from Myanmar through Sumatra and Borneo",
    size: "About 25 to 65 kg, the smallest bear",
    sizeKg: 65,
    diet: "Omnivore: honey, insect larvae, fruit and insects",
    fact: "Its tongue can reach 20 to 25 cm, long enough to fish honey and larvae out of tree trunks.",
    greeting: "Hi, I'm the sun bear. I'm small, but I climb like a pro.",
    status: "Vulnerable",
    sources: [
      ["WildlifeDB, Ursidae", "https://www.wildlifedb.com/families/ursidae"],
      ["We Love Bears: bear conservation", "https://lovebears.org/bear-conservation/"]
    ]
  },
  {
    id: "sloth",
    common: "Sloth bear",
    latin: "Melursus ursinus",
    tint: "#ebe2d4",
    range: "Dry and moist forests of India, Sri Lanka and southern Nepal",
    size: "About 90 to 140 kg",
    sizeKg: 140,
    diet: "Termites and ants, which make up about 95% of the diet outside fruiting season",
    fact: "Sloth bear cubs ride on their mother's back, which few other bears routinely do.",
    greeting: "Hiya! I'm the sloth bear. I'm not slow, and I love termites.",
    status: "Vulnerable",
    sources: [
      ["Smithsonian National Zoo: sloth bear", "https://nationalzoo.si.edu/animals/sloth-bear"],
      ["WildlifeDB, Ursidae", "https://www.wildlifedb.com/families/ursidae"]
    ]
  },
  {
    id: "spectacled",
    common: "Spectacled bear",
    latin: "Tremarctos ornatus",
    tint: "#e5ebe0",
    range: "Andes of South America, from western Venezuela to Bolivia, in cloud and grassland habitats",
    size: "Males up to about 154 kg, females up to about 81 kg",
    sizeKg: 154,
    diet: "Mostly plants, such as bromeliads and fruit, plus some small animals",
    fact: "It is South America's only bear. It builds stick platforms in trees to reach food.",
    greeting: "Hola! I'm the spectacled bear. Those pale rings are my glasses.",
    status: "Vulnerable",
    sources: [
      ["Smithsonian National Zoo: Andean bear", "https://nationalzoo.si.edu/animals/andean-bear"],
      ["Our Endangered World: types of bears", "https://www.ourendangeredworld.com/types-of-bears/"]
    ]
  }
];
