import {
  NO_ATTRIBUTES,
  type KeyPiece,
  type Trend,
  type TrendAttributes,
  type TrendBrief,
} from "./trend-model";

/*
 * What's in this season, for the stylist to draw on (OUT-05). Kept as dated data with sources so it can be
 * refreshed, and so a suggestion that leans on a trend can say which one. Trends season the looks; they never
 * outrank the weather, the plans or what the person owns.
 *
 * This brief is made by hand, and covers warm trips and a northern winter: each trend names the climates it suits. The weekly job in packages/trends drafts the same shape from tracked sources, and
 * takes over once a person has approved its drafts for a few weeks (docs/engineering/trends.md). Each trend also
 * says what it looks like in the shared vocabulary, so `matchCloset` can find a person's on-trend pieces.
 */

export type { Trend, TrendBrief };

const look = (a: Partial<TrendAttributes>): TrendAttributes => ({
  ...NO_ATTRIBUTES,
  seasons: ["resort 2027", "ss27"],
  regions: ["global"],
  ...a,
});

const NEUTRALS = ["khaki", "olive", "sand", "beige", "camel"];

const key = (
  name: string,
  categories: KeyPiece["categories"],
  words: string[] = [],
  colors: string[] = [],
): KeyPiece => ({ name, categories, words, colors });

const SS27_PARIS = {
  title: "Who What Wear: Paris Fashion Week trends, spring/summer 2027",
  url: "https://www.whowhatwear.com/fashion/runway/paris-fashion-week-trends-spring-summer-2027",
};
const SS27_MONTH = {
  title: "Essence: 7 runway trends from spring/summer 2027 fashion month",
  url: "https://www.essence.com/fashion/7-trends-from-spring-summer-2027-fashion-month/",
};
const RESORT_STOCK = {
  title: "Gifts & Decorative Accessories: cobalt and crochet, what to stock for the 2027 resort season",
  url: "https://www.giftsanddec.com/trending-gifts/product-trends/cobalt-and-crochet-what-retailers-should-stock-for-the-2027-resort-season/",
};
const RESORT_LOOKS = {
  title: "Club Moda: resort wear trends 2027",
  url: "https://clubmodausa.com/blogs/club-moda-blog-resort-beach-cruise-wear-trends/resort-wear-trends-2027",
};
const RESORT_BUYERS = {
  title: "La Moda: resort wear trends 2027, what buyers should stock",
  url: "https://lamodaclothings.com/blogs/news/resort-wear-trends-2027-what-buyers-should-stock-now",
};
const SWIM_WEEK = {
  title: "Resident: the swim 2027 trends that defined Miami Swim Week",
  url: "https://resident.com/fashion-and-style/2026/07/07/backstage-at-paraiso-the-swim-2027-trends-that-defined-miami-swim-week-2026",
};
const VACATION_IDEAS = {
  title: "Sew Mama Sew: vacation outfit ideas 2026",
  url: "https://www.sewmamasew.com/35-vacation-outfit-ideas-2026/",
};
const WWD_CONTEMPORARY = {
  title: "WWD: pastels to plumage, key contemporary trends for resort 2027",
  url: "https://wwd.com/fashion-news/fashion-trends/contemporary-resort-2027-trends-1239007104/",
};

const PINTEREST = {
  title: "FashionUnited: Pinterest Predicts 2027, from Extradressed to Plaidstruck",
  url: "https://fashionunited.com/news/fashion/pinterest-predicts-2027-from-extradressed-to-plaidstruck-what-fashion-retailers-should-plan-for/2026120876192",
};
const PINTEREST_ZOE = {
  title: "The Zoe Report: Pinterest's 2027 trend predictions",
  url: "https://www.thezoereport.com/fashion/pinterest-2027-trend-predictions",
};
const PINTEREST_WWD = {
  title: "WWD: Pinterest Predicts 2027, Royalberry, Moss Boss, Pixiedusted and more",
  url: "https://wwd.com/fashion-news/fashion-trends/pinterest-2027-trends-royalberry-moss-boss-pixiedusted-1239476585/",
};
const COLORS_2027 = {
  title: "Who What Wear: from cobalt to aquamarine, the 5 biggest color trends for 2027",
  url: "https://www.whowhatwear.com/fashion/fashion-color-trends-2027",
};
const SS27_ZOE = {
  title: "The Zoe Report: spring/summer 2027 fashion trends",
  url: "https://www.thezoereport.com/fashion/spring-summer-2027-fashion-trends",
};
const SS27_REPORT = {
  title: "Who What Wear: the spring/summer 2027 report, 12 major trends",
  url: "https://www.whowhatwear.com/fashion/trends/spring-summer-2027-fashion-trends",
};

const COLD: TrendAttributes["climates"] = ["cold", "mild"];

export const TRENDS: TrendBrief = {
  season: "Winter 2026-27, resort 2027 and the spring/summer 2027 runways",
  checkedOn: "2026-12-27",
  caveat:
    "Gathered from web-search summaries of fashion press, trade and retailer coverage; the articles weren't read in full.",
  trends: [
    {
      id: "safari-utility",
      name: "Refined safari utility",
      wear: "Khaki, sand and olive anchored by crisp white; a utility jacket, a khaki shirt and cargo or Bermuda shapes, polished with a belt or gold jewellery rather than head-to-toe safari.",
      sources: [
        {
          title: "Marie Claire UK: safari chic, the spring/summer 2026 trend to adopt early",
          url: "https://www.marieclaire.co.uk/fashion/safari-fashion-trend",
        },
        {
          title: "Who What Wear: runway trends to wear now, spring 2026",
          url: "https://www.whowhatwear.com/fashion/trends/runway-trends-to-wear-now-spring-2026",
        },
        {
          title: "Luxury Endless: safari style 2026",
          url: "https://www.luxuryendless.com/fashion/safari-style-2026-the-citys-most-effortless-summer-uniform",
        },
      ],
      attributes: look({
        colors: ["khaki", "olive", "sand"],
        silhouettes: ["utility", "cargo", "bermuda", "safari"],
        categories: ["layer", "top", "bottom", "dress", "set"],
        occasions: ["safari", "city", "travel", "everyday"],
        seasons: ["ss26", "ss27"],
      }),
      keyPieces: [
        key("utility jacket", ["layer"], ["utility", "field", "safari", "shacket"], NEUTRALS),
        key("khaki or olive shirt", ["top"], ["shirt"], NEUTRALS),
        key(
          "cargo trousers or tailored shorts",
          ["bottom"],
          ["cargo", "bermuda", "trousers", "shorts"],
          NEUTRALS,
        ),
      ],
    },
    {
      id: "linen-crochet-gauze",
      name: "Linen, crochet and gauze",
      wear: "Airy natural textures for an easy but put-together summer look: a linen shirt or set by day, crochet or gauze over swim.",
      sources: [
        RESORT_STOCK,
        VACATION_IDEAS,
        {
          title: "Duru Magazine: womenswear trend spring 2027, the return of crochet",
          url: "https://durumagazine.com/womenswear-trend-spring-2027-crochet/",
        },
      ],
      attributes: look({
        fabrics: ["linen", "crochet", "gauze"],
        occasions: ["beach", "city", "everyday"],
        climates: ["hot", "warm"],
      }),
      keyPieces: [
        key("linen shirt or set", ["top", "set"], ["linen"]),
        key("crochet piece", ["dress", "top", "accessory"], ["crochet"]),
      ],
    },
    {
      id: "kaftans-beach-to-bar",
      name: "Kaftans and beach-to-bar cover-ups",
      wear: "A kaftan, slip or sheer layer over swim that carries on to a drink or dinner, chosen to go with the swimsuit under it.",
      sources: [RESORT_BUYERS, SWIM_WEEK],
      attributes: look({
        silhouettes: ["kaftan", "cover up", "pareo", "sarong", "slip"],
        fabrics: ["sheer", "mesh"],
        categories: ["dress", "accessory"],
        occasions: ["beach", "dinner"],
        climates: ["hot", "warm"],
      }),
      keyPieces: [
        key("kaftan or cover-up", ["dress", "accessory"], ["kaftan", "cover up", "pareo", "sarong"]),
      ],
    },
    {
      id: "primary-brights",
      name: "Canary yellow, cobalt and tomato red",
      wear: "One clear bright per look, in canary yellow, cobalt or tomato red, against white or a neutral. Bolder: tomato red head to toe.",
      sources: [COLORS_2027, SS27_PARIS, SS27_MONTH, RESORT_STOCK],
      attributes: look({
        colors: ["yellow", "blue", "red", "orange"],
        occasions: ["beach", "dinner", "city", "everyday", "party"],
      }),
    },
    {
      id: "aqua-and-light-blue",
      name: "Aqua, and the light blues near it",
      wear: "Pantone's colour of 2027 is Aqua Splash, a swimming-pool blue-green. One piece is enough, with chocolate brown, white, black or denim; any clear light blue gives the same lift.",
      sources: [
        {
          title: "FashionUnited: what is Pantone's Color of the Year 2027? Meet Aqua Splash",
          url: "https://fashionunited.com/news/fashion/what-is-pantones-color-of-the-year-2027-meet-aqua-splash/2026120176035",
        },
        {
          title: "Marie Claire: Pantone's 2027 color of the year, Aqua Splash",
          url: "https://marieclaire.com/fashion/celebrity-style/pantone-2027-color-of-the-year-aqua-splash",
        },
        COLORS_2027,
      ],
      attributes: look({ colors: ["light blue"], seasons: ["ss27", "2027"] }),
    },
    {
      id: "gold-over-silver",
      name: "Gold, more than silver",
      wear: "Gold as the metal of the season: jewellery, a sandal, a bag or a gold top at night, worn with plain pieces so it does the talking.",
      sources: [SS27_ZOE, COLORS_2027],
      attributes: look({
        colors: ["gold"],
        categories: ["accessory", "shoes", "bag", "top", "dress", "bottom"],
        seasons: ["ss27", "2027"],
      }),
    },
    {
      id: "plaid",
      name: "Loud plaid",
      wear: "One big plaid or check per look, a shirt, skirt or coat, with everything else plain.",
      sources: [PINTEREST, PINTEREST_ZOE, PINTEREST_WWD],
      attributes: look({ patterns: ["check"], seasons: ["winter 2026", "2027"] }),
    },
    {
      id: "prep-meets-trail",
      name: "Rugby shirts and Fair Isle with hiking layers",
      wear: "A striped rugby shirt or a Fair Isle knit under a proper outdoor layer, with jeans or a pleated skirt.",
      sources: [PINTEREST, PINTEREST_WWD],
      attributes: look({
        silhouettes: ["rugby", "fair isle", "fleece", "hiking"],
        occasions: ["active", "travel", "city", "everyday"],
        climates: COLD,
        seasons: ["winter 2026", "2027"],
      }),
    },
    {
      id: "faux-fur-and-shearling",
      name: "Faux-fur trim and shearling",
      wear: "Softness at the edges: a coat or short jacket with a faux-fur collar or cuffs, or a shearling one, over slim plain layers.",
      sources: [
        {
          title: "Who What Wear: the faux-fur trend of 2026",
          url: "https://www.whowhatwear.com/fashion/trends/faux-fur-fashion-trend-2026",
        },
        {
          title: "Marie Claire UK: the faux-fur-trim jacket and coat trend",
          url: "https://www.marieclaire.co.uk/fashion/faux-fur-trim-jacket-coat-trend",
        },
        {
          title: "PureWow: the coat everyone wants for winter 2026",
          url: "https://www.purewow.com/fashion/fur-trim-puffer-trend",
        },
      ],
      attributes: look({
        fabrics: ["fur", "faux fur", "shearling"],
        categories: ["layer", "accessory"],
        climates: COLD,
        seasons: ["winter 2026"],
      }),
    },
    {
      id: "purple-with-red",
      name: "Purple with red",
      wear: "A purple piece against a ripe red one, even if one of them is only a scarf or a shoe.",
      sources: [PINTEREST, PINTEREST_WWD],
      attributes: look({ colors: ["purple"], seasons: ["2027"] }),
    },
    {
      id: "olive-and-soft-greens",
      name: "Olive as the neutral, with sage and pistachio",
      wear: "Olive in place of beige or black as the base of a look; sage or pistachio as the soft colour.",
      sources: [
        WWD_CONTEMPORARY,
        RESORT_LOOKS,
        {
          title: "FashionUnited: spring/summer 2027 fashion trends",
          url: "https://fashionunited.com/specials/spring-summer-2027-fashion-trends",
        },
      ],
      attributes: look({ colors: ["olive", "sage", "green"] }),
    },
    {
      id: "white-and-cream",
      name: "Head-to-toe white, ivory and cream",
      wear: "White, ivory and cream worn together, top to toe, with texture doing the work.",
      sources: [
        {
          title: "Net-a-Porter: the spring/summer 2027 trend report",
          url: "https://www.net-a-porter.com/en-fr/porter/article-13683c4632ee6dac/fashion/art-of-style/ss27-fashion-trends",
        },
        {
          title: "Forbes: Paris Fashion Week spring/summer 2027, key trends to know",
          url: "https://www.forbes.com/sites/laiafarrangraves/2026/10/08/paris-fashion-week-springsummer-2027-key-trends-to-know/",
        },
      ],
      attributes: look({
        colors: ["white", "ivory", "cream"],
        occasions: ["city", "dinner", "beach", "party"],
        seasons: ["ss27"],
      }),
    },
    {
      id: "skirts-volume-ruffles",
      name: "Skirts, airy volume and sculptural ruffles",
      wear: "The skirt as the centre of the look; light, billowing dresses and skirts, a sheer layer, or one bold ruffle.",
      sources: [
        SS27_REPORT,
        SS27_PARIS,
        {
          title: "Who What Wear: Milan Fashion Week trends, spring/summer 2027",
          url: "https://www.whowhatwear.com/fashion/runway/milan-fashion-week-spring-summer-2027-trends",
        },
        {
          title: "Marie Claire: the resort 2027 trends for winter 2026",
          url: "https://www.marieclaire.com/fashion/winter-fashion/resort-2027-winter-fashion-trends/",
        },
      ],
      attributes: look({
        silhouettes: ["skirt", "airy", "ruffle", "maxi", "midi"],
        fabrics: ["sheer"],
        categories: ["bottom", "dress", "top"],
        occasions: ["dinner", "city", "party", "everyday"],
      }),
      keyPieces: [key("skirt", ["bottom"], ["skirt"])],
    },
    {
      id: "dots-stripes-florals-fringe",
      name: "Polka dots, stripes, big florals and fringe",
      wear: "One confident print per look, dots, stripes or a large floral, or movement from fringe on a plain piece.",
      sources: [
        {
          title: "Style Arcade: what retailers are forecasting for resort 27 at Australian Fashion Week",
          url: "https://www.stylearcade.com/blog/australian-fashion-week-what-retailers-are-forecasting-for-resort-27",
        },
        WWD_CONTEMPORARY,
      ],
      attributes: look({
        patterns: ["polka dot", "stripe", "floral"],
        silhouettes: ["fringe"],
        fabrics: ["lace"],
      }),
    },
    {
      id: "matching-sets",
      name: "Matching sets that travel",
      wear: "Two-piece sets worn together or split, so a few pieces make many looks; a set in a luxe fabric for dinner.",
      sources: [RESORT_LOOKS, RESORT_BUYERS, VACATION_IDEAS],
      attributes: look({ silhouettes: ["set"], categories: ["set"] }),
      keyPieces: [key("matching set", ["set"])],
    },
    {
      id: "swim-shine-and-animal",
      name: "Swim with shine, animal print and gold hardware",
      wear: "Swimwear with a metallic finish, a zebra or other animal print, or sculptural gold hardware; midnight blue as the quiet option.",
      sources: [
        SWIM_WEEK,
        {
          title: "Fashion Times: Miami Swim Week swimwear trends",
          url: "https://www.fashiontimes.com/miami-swim-week-swimwear-trends-8-it-girl-looks-everyone-talking-about-14422",
        },
      ],
      attributes: look({
        fabrics: ["metallic"],
        patterns: ["animal"],
        colors: ["gold", "navy"],
        categories: ["swim"],
        occasions: ["beach"],
        climates: ["hot", "warm"],
        seasons: ["swim 2027"],
      }),
    },
    {
      id: "sporty-meets-feminine",
      name: "Sporty pieces with feminine ones",
      wear: "A track jacket, sneakers or sporty shorts mixed with something soft and feminine; good for travel days.",
      sources: [
        {
          title: "WWD: resort 2027 trend, girly and sporty contemporary fashions",
          url: "https://wwd.com/fashion-news/fashion-trends/resort-2027-trend-sporty-feminine-fashion-accessories-1239149750/",
        },
      ],
      attributes: look({
        silhouettes: ["track", "sporty", "sneaker"],
        occasions: ["travel", "active", "everyday"],
        seasons: ["resort 2027"],
      }),
    },
  ],
};
