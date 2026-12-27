# Information architecture

> Status: third version, December 2026. The outfit planner is the main feature; everything else feeds it.

## What the app is for

You give it a trip and your clothes, and it helps you decide what to wear each day and what to pack. The trip
supplies the days, the weather and the plans; the closet supplies the pieces; the planner is where they meet. The
packing list is whatever the looks use and whatever was packed for a stop, plus documents and essentials.

Three questions, each with one home:

| Question           | Home       | Holds                                                                                   |
| ------------------ | ---------- | --------------------------------------------------------------------------------------- |
| What do I wear?    | **Looks**  | One day at a time: its sky, weather and plans, a Day and an Evening look, and the shelf |
| What do I have?    | **Closet** | Every piece as a sticker, by kind on a dial and by stop                                 |
| Where, when, what? | **Trip**   | Stops and days, bookings, entry rules to _do_ before you go, and the suitcase           |

**Home** answers "what now?", and changes with the calendar.

## Navigation

```
Floating bar: Home · Looks · Closet · Trip, with [ + ] beside it
├── Home
│   ├── Before        days to go, what's next, the suitcase, what's left to do, the stops
│   ├── During        today's stop under its own sky, what you're wearing, tomorrow, don't forget
│   └── Between       where to next, the closet, what's in, every trip
├── Looks             a row of days; the day's look laid out as a collage in the stop's colours; the shelf of
│                     pieces packed for that stop, which pulls up into the whole closet
├── Closet            turn the dial for a kind, tap a stop to narrow it, search
│   └── What's in     this season's trends, starting from the ones the closet already has, with sources
├── Trip              Days | Bookings | Ready, the suitcase, settings
└── [ + ] Add
    ├── Photos        as many as you like: each is cut out, one tap says what it is
    ├── Camera, link, type it in → Piece
    └── New trip      typed in stop by stop, or from an agent's link
Day                   the plan, the sky from sunrise to sunset, weather, both looks, don't forget, what's booked
Suitcase              every piece going, by stop, with ticks; then documents and essentials
Piece · Stay · Flight
```

### Why these choices

- **Looks sits next to Home.** It's the reason to open the app, so it's one tap from anywhere.
- **One day on the screen.** A look needs room to be laid out. The row of days shows which are still bare.
- **The planner opens where you need it.** Today during a trip; otherwise the first day without a look.
- **Drag, or tap.** Drag a piece up from the shelf, anywhere on the look; drag it off to take it out. Tapping does
  the same for anyone who prefers not to drag. A sideways finger scrolls the shelf, an upward one lifts a piece.
- **A trip needs places and nights, nothing more.** An itinerary link fills in bookings; it is never required. If a
  place can't be looked up, the trip still works, without weather for it.
- **Trends start from the closet.** What's in is shown through pieces the person owns, with at most one thing to
  get. On a look, it only tips the balance between ideas that already suit the weather and the plans.
- **Stops have names.** They start as the city and can be anything ("Wine country"). The label's colour then marks
  that stop everywhere: the look's card, the closet, the suitcase.
- **The closet belongs to the person, not the trip.** Pieces carry over; looks belong to a trip.
- **Do, bring, wear never mix.** Ready is things to do. The suitcase is things to bring. Looks is what to wear.

## Look and feel

- **Paper and ink.** Light cream paper and plum ink, one light theme. Five pairs of label colours carry the stops.
- **Outside the labels, pink means it needs you:** a missing transfer, a piece to get, a photo to check.
- **Type:** Basteleur Moonlight for titles and numbers, Interlope for asides, Lineal for small capitals, Apfel
  Grotezk for reading, Le Murmure on the labels. All open licensed; see `apps/mobile/assets/fonts/LICENSES.txt`.
- **Every piece is a sticker.** A photo is cut out on the device; a piece without one is drawn in its colour and cut.
- **Motion follows the hand:** pieces swing when carried and press down when dropped. Reduced motion turns it off.
