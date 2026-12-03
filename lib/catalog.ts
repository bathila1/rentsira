/**
 * The v2 catalog: what can be rented, where, and the URL for each.
 *
 * Every public URL on the site is built from these lists, and every slug that
 * arrives in a URL is resolved against them — never interpolated into a query
 * directly — so a visitor cannot make a page say or query arbitrary text.
 */

export type Category = {
  slug: string;
  /** "Car" — used in "Car for Rent in Kandy". */
  noun: string;
  /** "Cars" — used in headings and navigation. */
  plural: string;
  /** Values of `uploaded_rent_vehicles.type` that belong here. Empty = all. */
  types: readonly string[];
  /** One line for portal headers and cards. */
  tagline: string;
  /** Extra spellings people type. Matched with hyphens removed. */
  synonyms: readonly string[];
  /** Icon key, see components/site/Icon.tsx. */
  icon: string;
  /** Shown in the main navigation and on the home category rail. */
  featured: boolean;
  /** The section this belongs to ("vehicles", "camping-gear", …). */
  section: string;
  /** Vehicles come from uploaded_rent_vehicles; items from item_listings. */
  kind: "vehicle" | "item";
};

type VehicleCategory = Omit<Category, "section" | "kind">;

const VEHICLE_CATEGORIES: readonly VehicleCategory[] = [
  {
    slug: "car-rent",
    noun: "Car",
    plural: "Cars",
    types: ["Car"],
    tagline: "Sedans, hatchbacks and hybrids — self-drive or with a driver.",
    synonyms: ["carrent", "carforrent", "carsforrent", "rentcar", "rentacar", "carhire", "hirecar", "carrental", "carrentals", "cars", "car"],
    icon: "car",
    featured: true,
  },
  {
    slug: "van-rent",
    noun: "Van",
    plural: "Vans",
    types: ["Van"],
    tagline: "KDH, Caravan and family vans for tours, trips and airport runs.",
    synonyms: ["vanrent", "vanforrent", "vansforrent", "rentvan", "rentavan", "vanhire", "vanrental", "kdhrent", "kdhforrent", "kdh", "hiace", "caravan", "vans", "van"],
    icon: "van",
    featured: true,
  },
  {
    slug: "wedding-car-rent",
    noun: "Wedding Car",
    plural: "Wedding Cars",
    types: ["Wedding Hire"],
    tagline: "Decorated luxury and classic cars, with a chauffeur.",
    synonyms: ["weddingcarrent", "weddingcarforrent", "weddingcarsforrent", "weddingcar", "weddingcars", "weddingcarhire", "weddinghire", "rentweddingcar", "weddingcarrental", "bridalcar"],
    icon: "wedding",
    featured: true,
  },
  {
    slug: "bus-rent",
    noun: "Bus",
    plural: "Buses",
    types: ["Bus"],
    tagline: "Coaches and minibuses for staff transport, pilgrimages and groups.",
    synonyms: ["busrent", "busforrent", "rentbus", "bushire", "busrental", "buses", "bus"],
    icon: "bus",
    featured: true,
  },
  {
    slug: "bike-rent",
    noun: "Bike",
    plural: "Bikes",
    types: ["Bike"],
    tagline: "Scooters and motorbikes for getting around town.",
    synonyms: ["bikerent", "bikeforrent", "rentbike", "motorbikerent", "bikehire", "scooterrent", "bikes", "bike"],
    icon: "bike",
    featured: true,
  },
  {
    slug: "tuk-tuk-rent",
    noun: "Tuk-Tuk",
    plural: "Tuk-Tuks",
    types: ["3wheel"],
    tagline: "Three-wheelers to drive yourself or hire with a driver.",
    synonyms: ["tuktukrent", "tuktukforrent", "renttuktuk", "threewheelrent", "threewheelerrent", "3wheelrent", "tuktuk"],
    icon: "tuk",
    featured: true,
  },
  {
    slug: "lorry-rent",
    noun: "Lorry",
    plural: "Lorries",
    types: ["Lorry", "Truck"],
    tagline: "Lorries and trucks for moving house and goods.",
    synonyms: ["lorryrent", "lorryforrent", "rentlorry", "lorryhire", "truckrent", "truckforrent", "truckhire", "lorry", "truck"],
    icon: "lorry",
    featured: false,
  },
  {
    slug: "vehicle-rent",
    noun: "Vehicle",
    plural: "Vehicles",
    types: [],
    tagline: "Every vehicle on renta.lk, from tuk-tuks to coaches.",
    synonyms: ["vehiclerent", "vehicleforrent", "vehiclesforrent", "rentvehicle", "vehiclehire", "vehiclerental", "rent", "hire"],
    icon: "grid",
    featured: false,
  },
] as const;

/** Vehicle portals. Kept under this name: much of the vehicle site uses it. */
export const CATEGORIES: readonly Category[] = VEHICLE_CATEGORIES.map((c) => ({
  ...c,
  section: "vehicles",
  kind: "vehicle" as const,
}));

/** The catch-all category: listings whose type has no dedicated portal live here. */
export const ALL_VEHICLES = CATEGORIES.find((c) => c.slug === "vehicle-rent")!;

// ─── Sections (the cards on the home page) ──────────────────

export type Section = {
  slug: string;
  /** "Camping & Hiking" — card and heading. */
  name: string;
  /** "Camping gear" — used in "Camping gear for rent in Kandy". */
  noun: string;
  icon: string;
  /** Short examples under the card title. */
  examples: string;
  /** One sentence for the section page and meta description. */
  tagline: string;
  /** Card tint, as an rgb triple used at low alpha. */
  tint: string;
  /** Typed spellings that should land on the section page. */
  synonyms: readonly string[];
};

export const SECTIONS: readonly Section[] = [
  { slug: "vehicles", name: "Vehicles", noun: "Vehicles", icon: "car", examples: "Cars · Vans · Wedding cars", tagline: "Cars, vans, wedding cars, buses, bikes and tuk-tuks from local owners.", tint: "225 29 42", synonyms: ["vehicle", "vehicles", "vehiclesforrent"] },
  { slug: "camping-gear", name: "Camping & Hiking", noun: "Camping gear", icon: "tent", examples: "Tents · Sleeping bags · Backpacks", tagline: "Tents, sleeping bags, backpacks and stoves for camping trips and hikes.", tint: "34 139 84", synonyms: ["camping", "camp", "hike", "trek", "trekking", "campinggear", "campingitems", "campingequipment", "campinggearforrent", "hiking", "hikinggear", "hikingequipment", "hikeequipment", "trekkinggear"] },
  { slug: "bbq-party", name: "BBQ & Party", noun: "BBQ & party items", icon: "flame", examples: "BBQ machines · Grills · Popcorn", tagline: "BBQ machines, grills and party machines for get-togethers and events.", tint: "234 108 22", synonyms: ["bbq", "bbqparty", "party", "parties", "birthday", "birthdayparty", "partyitems", "partyitemsforrent", "partyrentals", "partyequipment", "barbecue"] },
  { slug: "sound-lighting", name: "Sound & Lighting", noun: "Sound & lighting", icon: "speaker", examples: "JBL speakers · PA · DJ sets", tagline: "JBL speakers, PA systems, DJ sets and party lights.", tint: "124 58 237", synonyms: ["sound", "soundsystem", "soundandlight", "soundandlighting", "audioequipment", "lighting"] },
  { slug: "event-items", name: "Event & Wedding", noun: "Event items", icon: "party", examples: "Canopies · Chairs · Decor", tagline: "Canopies, chairs, tables, stages and decorations for weddings and events.", tint: "192 38 211", synonyms: ["event", "events", "eventitems", "eventequipment", "eventrentals", "weddingitems", "weddingdecor", "weddingdecorations"] },
  { slug: "cameras-drones", name: "Cameras & Drones", noun: "Cameras", icon: "camera", examples: "Cameras · Lenses · GoPro · Drones", tagline: "Cameras, lenses, GoPros and drones for shoots and trips.", tint: "37 99 235", synonyms: ["cameras", "cameraequipment", "cameragear", "photography", "photographyequipment", "drones"] },
  { slug: "tools-machinery", name: "Tools & Machinery", noun: "Tools & machinery", icon: "tool", examples: "Generators · Mixers · Ladders", tagline: "Generators, concrete mixers, scaffolding, ladders and power tools.", tint: "202 138 4", synonyms: ["tools", "toolhire", "machinery", "equipmenthire", "constructionequipment", "buildingequipment"] },
  { slug: "electronics", name: "Electronics", noun: "Electronics", icon: "tv", examples: "Projectors · TVs · Fridges", tagline: "Projectors, TVs, fridges, laptops and gaming consoles.", tint: "13 148 136", synonyms: ["electronic", "electronicitems", "appliances", "electronicsandappliances", "homeappliances"] },
  { slug: "sports-outdoor", name: "Sports & Outdoor", noun: "Sports gear", icon: "ball", examples: "Bicycles · Surfboards · Kayaks", tagline: "Bicycles, surfboards, kayaks and diving gear.", tint: "2 132 199", synonyms: ["sports", "sportsgear", "sportsequipment", "outdoor", "outdoorgear", "watersports"] },
  { slug: "baby-kids", name: "Baby & Kids", noun: "Baby items", icon: "stroller", examples: "Strollers · Car seats · Cots", tagline: "Strollers, baby car seats and cots for visits and holidays.", tint: "236 72 153", synonyms: ["baby", "babyitems", "babygear", "babyequipment", "kids", "kidsitems"] },
  { slug: "clothing-costumes", name: "Clothing & Costumes", noun: "Clothing & costumes", icon: "shirt", examples: "Sarees · Suits · Costumes", tagline: "Wedding sarees, groom suits, costumes and jewellery for your big day.", tint: "219 39 119", synonyms: ["clothing", "clothes", "costumes", "dress", "dresses", "outfits", "weddingclothes", "bridalwear", "fancydress"] },
  { slug: "musical-instruments", name: "Musical Instruments", noun: "Musical instruments", icon: "music", examples: "Guitars · Keyboards · Drums", tagline: "Guitars, keyboards, drum kits and traditional drums for shows and practice.", tint: "79 70 229", synonyms: ["music", "instruments", "musicalinstrument", "musicalinstruments", "musicequipment", "band"] },
] as const;

export const VEHICLES_SECTION = SECTIONS[0];

export function getSection(slug: string): Section | null {
  return SECTIONS.find((s) => s.slug === slug) ?? null;
}

/**
 * Item types seeded with the site. Owners can suggest more; those live in the
 * item_types table and only appear once an admin approves them.
 */
type Seed = [section: string, noun: string, plural: string, extra?: string[]];

const ITEM_SEEDS: Seed[] = [
  ["camping-gear", "Tent", "Tents", ["campingtent", "tents"]],
  ["camping-gear", "Sleeping Bag", "Sleeping Bags", ["sleepingbags"]],
  ["camping-gear", "Hiking Backpack", "Hiking Backpacks", ["backpack", "rucksack", "campingbag"]],
  ["camping-gear", "Camping Stove", "Camping Stoves", ["gasstove", "portablestove", "campstove"]],
  ["camping-gear", "Camping Chair", "Camping Chairs", ["foldingchair", "campchair"]],
  ["camping-gear", "Hammock", "Hammocks", []],
  ["camping-gear", "Cooler Box", "Cooler Boxes", ["cooler", "icebox", "icechest", "coolbox"]],
  ["camping-gear", "Camping Lantern", "Camping Lanterns", ["lantern", "campinglight", "headlamp", "torch"]],
  ["camping-gear", "Sleeping Mat", "Sleeping Mats", ["sleepingpad", "campingmat", "airmattress", "airbed"]],
  ["camping-gear", "Trekking Pole", "Trekking Poles", ["hikingpole", "hikingstick", "walkingstick"]],
  ["camping-gear", "Camping Table", "Camping Tables", ["foldingcampingtable"]],
  ["camping-gear", "Camping Cookware", "Camping Cookware", ["cookset", "campingpots", "messkit"]],
  ["bbq-party", "BBQ Machine", "BBQ Machines", ["bbq", "bbqgrill", "barbecue", "barbecuemachine", "bbqset", "grill", "grills"]],
  ["bbq-party", "Chafing Dish", "Chafing Dishes", ["foodwarmer", "bainmarie"]],
  ["bbq-party", "Popcorn Machine", "Popcorn Machines", ["popcorn"]],
  ["bbq-party", "Cotton Candy Machine", "Cotton Candy Machines", ["candyfloss", "candyflossmachine"]],
  ["bbq-party", "Bouncy Castle", "Bouncy Castles", ["jumpingcastle", "bouncer", "inflatablecastle"]],
  ["bbq-party", "Gas Cooker", "Gas Cookers", ["gasburner", "burner", "bigburner", "commercialcooker"]],
  ["bbq-party", "Cooking Pot", "Cooking Pots", ["bigpot", "largepot", "deg", "dekchi", "cauldron"]],
  ["bbq-party", "Chocolate Fountain", "Chocolate Fountains", ["chocofountain", "fondue"]],
  ["bbq-party", "Juice Dispenser", "Juice Dispensers", ["drinkdispenser", "beveragedispenser"]],
  ["bbq-party", "Hot Dog Machine", "Hot Dog Machines", ["hotdog", "sausagegrill"]],
  ["bbq-party", "Ice Cream Machine", "Ice Cream Machines", ["softserve", "icecreammaker", "slushmachine"]],
  ["sound-lighting", "JBL Speaker", "JBL Speakers", ["jbl", "speaker", "speakers", "bluetoothspeaker", "partybox", "jblpartybox"]],
  ["sound-lighting", "PA System", "PA Systems", ["soundsystem", "pasystem", "amplifier"]],
  ["sound-lighting", "DJ Equipment", "DJ Equipment", ["dj", "djset", "djmixer", "djcontroller"]],
  ["sound-lighting", "Party Light", "Party Lights", ["discolight", "discolights", "stagelights", "ledlights"]],
  ["sound-lighting", "Microphone", "Microphones", ["mic", "wirelessmic"]],
  ["sound-lighting", "Fog Machine", "Fog Machines", ["smokemachine", "hazemachine", "bubblemachine"]],
  ["sound-lighting", "Karaoke Set", "Karaoke Sets", ["karaoke", "karaokemachine"]],
  ["sound-lighting", "LED Wall", "LED Walls", ["ledwall", "videowall", "ledscreen", "ledpanel"]],
  ["sound-lighting", "Walkie Talkie", "Walkie Talkies", ["walkietalkie", "twowayradio", "radio"]],
  ["event-items", "Event Canopy", "Event Canopies", ["canopy", "marquee", "gazebo", "eventtent", "partytent"]],
  ["event-items", "Chair", "Chairs", ["chairs", "plasticchair", "banquetchair"]],
  ["event-items", "Table", "Tables", ["tables", "buffettable", "foldingtable"]],
  ["event-items", "Wedding Decoration", "Wedding Decorations", ["decoration", "decorations", "poruwa", "weddingdecor"]],
  ["event-items", "Stage", "Stages", ["eventstage", "stageplatform"]],
  ["event-items", "Chair Cover", "Chair Covers", ["chaircovers", "chairsash"]],
  ["event-items", "Red Carpet", "Red Carpets", ["carpet", "aislerunner"]],
  ["event-items", "Photo Booth", "Photo Booths", ["photobooth", "selfiebooth", "360booth"]],
  ["event-items", "Dance Floor", "Dance Floors", ["dancefloor", "ledfloor"]],
  ["event-items", "Flower Stand", "Flower Stands", ["flowerarch", "weddingarch", "backdrop"]],
  ["event-items", "Buffet Set", "Buffet Sets", ["cutlery", "crockery", "plates", "glassware"]],
  ["cameras-drones", "Camera", "Cameras", ["dslr", "mirrorless", "dslrcamera", "videocamera"]],
  ["cameras-drones", "Camera Lens", "Camera Lenses", ["lens", "lenses"]],
  ["cameras-drones", "GoPro", "GoPros", ["actioncamera", "actioncam"]],
  ["cameras-drones", "Drone", "Drones", ["dji", "djidrone"]],
  ["cameras-drones", "Tripod", "Tripods", ["monopod"]],
  ["cameras-drones", "Gimbal", "Gimbals", ["stabilizer", "stabiliser", "ronin"]],
  ["cameras-drones", "Studio Light", "Studio Lights", ["softbox", "videolight", "photographylight"]],
  ["cameras-drones", "Ring Light", "Ring Lights", ["ringlight", "selfielight"]],
  ["cameras-drones", "360 Camera", "360 Cameras", ["insta360", "360cam"]],
  ["cameras-drones", "Binoculars", "Binoculars", ["binocular", "birdwatching"]],
  ["tools-machinery", "Generator", "Generators", ["powergenerator", "dieselgenerator"]],
  ["tools-machinery", "Concrete Mixer", "Concrete Mixers", ["mixer", "cementmixer"]],
  ["tools-machinery", "Scaffolding", "Scaffolding", ["scaffold"]],
  ["tools-machinery", "Ladder", "Ladders", []],
  ["tools-machinery", "Pressure Washer", "Pressure Washers", ["carwasher", "highpressurewasher"]],
  ["tools-machinery", "Power Tool", "Power Tools", ["drill", "grinder", "drillmachine", "jackhammer"]],
  ["tools-machinery", "Welding Machine", "Welding Machines", ["welder", "welding", "weldingplant"]],
  ["tools-machinery", "Water Pump", "Water Pumps", ["pump", "motorpump", "submersiblepump"]],
  ["tools-machinery", "Grass Cutter", "Grass Cutters", ["lawnmower", "mower", "brushcutter", "grasscutting"]],
  ["tools-machinery", "Plate Compactor", "Plate Compactors", ["compactor", "rammer", "tamper"]],
  ["tools-machinery", "Tile Cutter", "Tile Cutters", ["tilecutting", "marblecutter"]],
  ["tools-machinery", "Chainsaw", "Chainsaws", ["chainsaws", "treecutter", "woodcutter"]],
  ["electronics", "Projector", "Projectors", ["multimedia", "multimediaprojector", "projectorscreen"]],
  ["electronics", "TV", "TVs", ["television", "ledtv", "smarttv"]],
  ["electronics", "Fridge", "Fridges", ["refrigerator", "freezer", "displayfridge"]],
  ["electronics", "Laptop", "Laptops", ["computer", "notebook"]],
  ["electronics", "Gaming Console", "Gaming Consoles", ["ps5", "ps4", "playstation", "xbox", "nintendo"]],
  ["electronics", "Air Cooler", "Air Coolers", ["aircooler", "evaporativecooler", "standfan", "fan"]],
  ["electronics", "Portable AC", "Portable ACs", ["ac", "airconditioner", "aircon", "mobileac"]],
  ["electronics", "Washing Machine", "Washing Machines", ["washer", "laundrymachine"]],
  ["electronics", "Printer", "Printers", ["photocopier", "copier", "photocopymachine"]],
  ["electronics", "Tablet", "Tablets", ["ipad", "tab"]],
  ["electronics", "Water Dispenser", "Water Dispensers", ["waterfilter", "waterpurifier"]],
  ["sports-outdoor", "Bicycle", "Bicycles", ["cycle", "pushbike", "mountainbike", "ebike"]],
  ["sports-outdoor", "Surfboard", "Surfboards", ["surf", "surfboards", "bodyboard"]],
  ["sports-outdoor", "Kayak", "Kayaks", ["canoe", "paddleboard", "sup"]],
  ["sports-outdoor", "Diving Gear", "Diving Gear", ["scuba", "snorkel", "snorkeling", "divinggear"]],
  ["sports-outdoor", "Fishing Rod", "Fishing Rods", ["fishing", "fishinggear", "fishingreel"]],
  ["sports-outdoor", "Electric Scooter", "Electric Scooters", ["escooter", "kickscooter"]],
  ["sports-outdoor", "Skateboard", "Skateboards", ["longboard", "rollerskates", "skates"]],
  ["sports-outdoor", "Golf Set", "Golf Sets", ["golfclubs", "golf"]],
  ["sports-outdoor", "Life Jacket", "Life Jackets", ["lifevest", "buoyancyaid"]],
  ["sports-outdoor", "Treadmill", "Treadmills", ["gymequipment", "exercisebike", "dumbbells", "homegym"]],
  ["baby-kids", "Baby Stroller", "Baby Strollers", ["stroller", "pram", "pushchair"]],
  ["baby-kids", "Baby Car Seat", "Baby Car Seats", ["carseat", "childseat", "babyseat"]],
  ["baby-kids", "Baby Cot", "Baby Cots", ["cot", "crib", "babycrib", "playpen"]],
  ["baby-kids", "High Chair", "High Chairs", ["babychair", "feedingchair"]],
  ["baby-kids", "Baby Carrier", "Baby Carriers", ["babysling", "babywrap"]],
  ["baby-kids", "Baby Walker", "Baby Walkers", ["walker"]],
  ["baby-kids", "Kids Ride-On Car", "Kids Ride-On Cars", ["kidscar", "toycar", "electriccar", "rideon"]],
  ["clothing-costumes", "Wedding Saree", "Wedding Sarees", ["saree", "sari", "osariya", "kandyansaree", "bridalsaree"]],
  ["clothing-costumes", "Groom Suit", "Groom Suits", ["suit", "weddingsuit", "nilame", "nilamesuit", "tuxedo"]],
  ["clothing-costumes", "Wedding Dress", "Wedding Dresses", ["bridaldress", "gown", "weddinggown"]],
  ["clothing-costumes", "Costume", "Costumes", ["fancydresscostume", "cosplay", "kidscostume"]],
  ["clothing-costumes", "Bridal Jewellery", "Bridal Jewellery", ["jewellery", "jewelry", "bridaljewelry"]],
  ["clothing-costumes", "Graduation Gown", "Graduation Gowns", ["convocationgown", "academicgown"]],
  ["musical-instruments", "Guitar", "Guitars", ["acousticguitar", "electricguitar", "bassguitar"]],
  ["musical-instruments", "Keyboard", "Keyboards", ["piano", "digitalpiano", "organ", "synthesizer"]],
  ["musical-instruments", "Drum Kit", "Drum Kits", ["drums", "drumset", "electronicdrums", "cajon"]],
  ["musical-instruments", "Violin", "Violins", ["fiddle", "cello"]],
  ["musical-instruments", "Traditional Drum", "Traditional Drums", ["bera", "geta bera", "getabera", "thammattama", "dawula", "tabla"]],
];

/** Spellings people type for an item noun: tentrent, renttent, tenthire, … */
export function itemSynonyms(noun: string, plural: string, extra: readonly string[] = []): string[] {
  const forms = new Set([compact(noun), compact(plural), ...extra.map(compact)]);
  const out = new Set<string>();
  for (const f of forms) {
    if (!f) continue;
    out.add(f);
    for (const s of [`${f}rent`, `${f}forrent`, `rent${f}`, `renta${f}`, `${f}hire`, `hire${f}`, `${f}rental`, `${f}rentals`]) {
      out.add(s);
    }
  }
  return [...out];
}

/** Builds an item Category; also used for admin-approved types from the DB. */
export function makeItemCategory(t: {
  slug?: string;
  section: string;
  noun: string;
  plural: string;
  synonyms?: readonly string[];
}): Category {
  const section = getSection(t.section) ?? SECTIONS[1];
  return {
    slug: t.slug || itemTypeSlug(t.noun),
    noun: t.noun,
    plural: t.plural,
    types: [],
    tagline: section.tagline,
    synonyms: itemSynonyms(t.noun, t.plural, t.synonyms ?? []),
    icon: section.icon,
    featured: false,
    section: section.slug,
    kind: "item",
  };
}

/** "Sleeping Bag" → "sleeping-bag-rent". */
export const itemTypeSlug = (noun: string) => `${slugify(noun)}-rent`;

export const ITEM_CATEGORIES: readonly Category[] = ITEM_SEEDS.map(([section, noun, plural, extra]) =>
  makeItemCategory({ section, noun, plural, synonyms: extra }),
);

/** Every built-in category, vehicles first. */
export const ALL_CATEGORIES: readonly Category[] = [...CATEGORIES, ...ITEM_CATEGORIES];

export function categoriesInSection(section: string, extra: readonly Category[] = []): Category[] {
  if (section === "vehicles") return CATEGORIES.filter((c) => c.slug !== "vehicle-rent");
  return [...ITEM_CATEGORIES, ...extra].filter((c) => c.section === section);
}

export type District = { slug: string; name: string; lat: number; lng: number };

/** District capitals — "near me" ranks by distance from these when an ad has no pin. */
const CENTERS: Record<string, [number, number]> = {
  Ampara: [7.2975, 81.682], Anuradhapura: [8.3114, 80.4037], Badulla: [6.9934, 81.055],
  Batticaloa: [7.731, 81.6747], Colombo: [6.9271, 79.8612], Galle: [6.0535, 80.221],
  Gampaha: [7.084, 80.0098], Hambantota: [6.1241, 81.1185], Jaffna: [9.6615, 80.0255],
  Kalutara: [6.5854, 79.9607], Kandy: [7.2906, 80.6337], Kegalle: [7.2513, 80.3464],
  Kilinochchi: [9.3803, 80.377], Kurunegala: [7.4818, 80.3609], Mannar: [8.981, 79.9044],
  Matale: [7.4675, 80.6234], Matara: [5.9549, 80.555], Moneragala: [6.8728, 81.3507],
  Mullaitivu: [9.2671, 80.8142], "Nuwara Eliya": [6.9497, 80.7891], Polonnaruwa: [7.9403, 81.0188],
  Puttalam: [8.0362, 79.8283], Ratnapura: [6.6828, 80.3992], Trincomalee: [8.5874, 81.2152],
  Vavuniya: [8.7514, 80.4971],
};

const DISTRICT_NAMES = [
  "Ampara", "Anuradhapura", "Badulla", "Batticaloa", "Colombo", "Galle",
  "Gampaha", "Hambantota", "Jaffna", "Kalutara", "Kandy", "Kegalle",
  "Kilinochchi", "Kurunegala", "Mannar", "Matale", "Matara", "Moneragala",
  "Mullaitivu", "Nuwara Eliya", "Polonnaruwa", "Puttalam", "Ratnapura",
  "Trincomalee", "Vavuniya",
] as const;

export const DISTRICTS: readonly District[] = DISTRICT_NAMES.map((name) => ({
  name,
  slug: slugify(name),
  lat: CENTERS[name][0],
  lng: CENTERS[name][1],
}));

/** Great-circle distance in km. */
export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(bLat - aLat);
  const dLng = rad(bLng - aLng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

/** The district whose capital is closest to a point; null outside Sri Lanka. */
export function nearestDistrict(lat: number, lng: number): District | null {
  if (lat < 5.7 || lat > 10 || lng < 79.4 || lng > 82.1) return null;
  return [...DISTRICTS].sort((a, b) => distanceKm(lat, lng, a.lat, a.lng) - distanceKm(lat, lng, b.lat, b.lng))[0];
}

/** "6.93,79.86" → rounded point (≈1 km) or null. Never more precise than needed. */
export function parseNear(value: string): { lat: number; lng: number } | null {
  const m = value.match(/^(-?\d{1,2}(?:\.\d+)?),(-?\d{1,3}(?:\.\d+)?)$/);
  if (!m) return null;
  const lat = Math.round(Number(m[1]) * 100) / 100;
  const lng = Math.round(Number(m[2]) * 100) / 100;
  return nearestDistrict(lat, lng) ? { lat, lng } : null;
}

/** Districts shown first on the home page; the busiest rental areas. */
export const POPULAR_DISTRICTS = ["colombo", "gampaha", "kandy", "kurunegala", "galle", "matara"];

/**
 * Towns people search for by name, mapped to their district. Only used to
 * redirect a typed URL like /carrentnegombo to a real page.
 */
const TOWN_TO_DISTRICT: Record<string, string> = {
  negombo: "gampaha", kadawatha: "gampaha", jaela: "gampaha", wattala: "gampaha", kiribathgoda: "gampaha",
  moratuwa: "colombo", dehiwala: "colombo", nugegoda: "colombo", maharagama: "colombo", homagama: "colombo",
  panadura: "kalutara", horana: "kalutara", beruwala: "kalutara",
  hikkaduwa: "galle", unawatuna: "galle", bentota: "galle", ambalangoda: "galle",
  mirissa: "matara", weligama: "matara",
  ella: "badulla", bandarawela: "badulla",
  sigiriya: "matale", dambulla: "matale",
  kuliyapitiya: "kurunegala",
  chilaw: "puttalam", kalpitiya: "puttalam",
  peradeniya: "kandy", katugastota: "kandy",
  monaragala: "moneragala", nuwaraeliya: "nuwara-eliya",
};

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// A function declaration (hoisted): the item catalogue above calls it while
// this module is still loading.
function compact(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Any built-in category (vehicle or item). Approved owner types: see lib/item-types.ts. */
export function getCategory(slug: string, extra: readonly Category[] = []): Category | null {
  return ALL_CATEGORIES.find((c) => c.slug === slug) ?? extra.find((c) => c.slug === slug) ?? null;
}

/** Vehicle portals only — for forms and filters that only make sense for vehicles. */
export function getVehicleCategory(slug: string): Category | null {
  return CATEGORIES.find((c) => c.slug === slug) ?? null;
}

export function getDistrict(slug: string): District | null {
  return DISTRICTS.find((d) => d.slug === slug) ?? null;
}

/** Districts matched by name or a known alias, after hyphens are removed. */
function districtFromCompact(value: string): District | null {
  if (!value) return null;
  const direct = DISTRICTS.find((d) => compact(d.name) === value);
  if (direct) return direct;
  const town = TOWN_TO_DISTRICT[value];
  return town ? getDistrict(town) : null;
}

/** Which category a listing with this `type` belongs to. */
export function categoryForType(type: string | null | undefined): Category {
  const t = (type ?? "").toLowerCase();
  return (
    CATEGORIES.find((c) => c.types.some((x) => x.toLowerCase() === t)) ??
    ALL_VEHICLES
  );
}

type SynonymKey = { key: string; category: Category };

function buildIndex(categories: readonly Category[]): SynonymKey[] {
  // Longest first, so "weddingcarrent" is tried before "carrent".
  return categories
    .flatMap((category) => [compact(category.slug), ...category.synonyms].map((key) => ({ key, category })))
    .sort((a, b) => b.key.length - a.key.length);
}

const SYNONYM_INDEX = buildIndex(ALL_CATEGORIES);

/** Section page for a typed spelling: /campingequipment → /camping-gear. */
export function resolveSectionAlias(segment: string): Section | null {
  const value = compact(decodeURIComponentSafe(segment));
  if (!value) return null;
  return SECTIONS.find((s) => compact(s.slug) === value || s.synonyms.includes(value)) ?? null;
}

const CONNECTORS = /^(in|at|near)|(in|at|near)$/g;

/**
 * Resolves a one-segment URL that is not a canonical page.
 *
 *   carforrent          → { category: car-rent }
 *   carrentkurunegala   → { category: car-rent, district: kurunegala }
 *   kurunegalarentcar   → same
 *   car-rent-in-kandy   → { category: car-rent, district: kandy }
 *   negombo             → { category: vehicle-rent, district: gampaha }
 *
 * Returns null for anything else, which the caller turns into a 404. The
 * result is only ever used to build a redirect to a canonical URL — these
 * spellings never render pages of their own (that would be duplicate content).
 */
export function resolveAlias(
  segment: string,
  extra: readonly Category[] = [],
): { category: Category; district: District | null } | null {
  const value = compact(decodeURIComponentSafe(segment));
  if (!value || value.length > 60) return null;

  const index = extra.length ? buildIndex([...ALL_CATEGORIES, ...extra]) : SYNONYM_INDEX;

  for (const { key, category } of index) {
    if (value === key) return { category, district: null };
  }

  for (const { key, category } of index) {
    if (value.startsWith(key)) {
      const district = districtFromCompact(value.slice(key.length).replace(CONNECTORS, ""));
      if (district) return { category, district };
    }
    if (value.endsWith(key)) {
      const district = districtFromCompact(value.slice(0, -key.length).replace(CONNECTORS, ""));
      if (district) return { category, district };
    }
  }

  const district = districtFromCompact(value);
  if (district) return { category: ALL_VEHICLES, district };

  return null;
}

function decodeURIComponentSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

// ─── URL builders ───────────────────────────────────────────

export const categoryPath = (c: Category) => `/${c.slug}`;
export const cityPath = (c: Category, d: District) => `/${c.slug}/${d.slug}`;

/** Matches the UUID at the end of a listing slug. */
const LISTING_ID = /([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

export function listingSlug(l: { make: string; model: string; year: number | null; id: string }) {
  const words = slugify(`${l.make} ${l.model} ${l.year ?? ""}`) || "vehicle";
  return `${words}-${l.id}`;
}

export function listingIdFromSlug(slug: string): string | null {
  return slug.match(LISTING_ID)?.[1]?.toLowerCase() ?? null;
}

/** "4 person tent" + id → "4-person-tent-<id>". */
export function itemSlug(title: string, id: string) {
  const words = slugify(title).split("-").slice(0, 8).join("-") || "item";
  return `${words}-${id}`;
}

export function districtFromName(name: string | null | undefined): District | null {
  return name ? getDistrict(slugify(name)) : null;
}

/** Splits free text into words a category or district might be hiding in. */
export function parseSearchText(
  text: string,
  extra: readonly Category[] = [],
): { category: Category | null; section: Section | null; district: District | null; rest: string } {
  const words = text.toLowerCase().replace(/[^a-z0-9 ]/g, " ").split(/\s+/).filter(Boolean).slice(0, 12);
  const index = extra.length ? buildIndex([...ALL_CATEGORIES, ...extra]) : SYNONYM_INDEX;
  const used = new Set<number>();

  let district: District | null = null;
  for (let i = 0; i < words.length && !district; i++) {
    // Two-word districts first ("nuwara eliya").
    const two = i + 1 < words.length ? districtFromCompact(words[i] + words[i + 1]) : null;
    if (two) { district = two; used.add(i).add(i + 1); break; }
    const one = districtFromCompact(words[i]);
    if (one) { district = one; used.add(i); }
  }

  // Longest phrase of up to three words that is a known item spelling.
  let category: Category | null = null;
  outer: for (let len = 3; len >= 1; len--) {
    for (let i = 0; i + len <= words.length; i++) {
      if ([...Array(len).keys()].some((k) => used.has(i + k))) continue;
      const phrase = words.slice(i, i + len).join("");
      const hit = index.find((x) => x.key === phrase);
      if (hit && hit.category.slug !== "vehicle-rent") {
        category = hit.category;
        for (let k = 0; k < len; k++) used.add(i + k);
        break outer;
      }
    }
  }

  let section: Section | null = category ? getSection(category.section) : null;
  if (!section) {
    for (let i = 0; i < words.length && !section; i++) {
      if (used.has(i)) continue;
      const s = SECTIONS.find((x) => x.synonyms.includes(words[i]) || compact(x.slug) === words[i]);
      if (s) { section = s; used.add(i); }
    }
  }

  const STOP = new Set(["rent", "rental", "hire", "for", "in", "at", "near", "a", "an", "the", "to", "i", "need", "want", "looking", "with"]);
  const rest = words.filter((w, i) => !used.has(i) && !STOP.has(w)).join(" ");
  return { category, section, district, rest };
}

/**
 * Below this many listings a category × city page is still shown to people
 * but marked noindex, so empty pages do not count against the domain.
 * Kept at 1 while the catalogue is small; raise it as listings grow.
 */
export const MIN_LISTINGS_TO_INDEX = 1;
