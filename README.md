# Enn — Vehicle Registration Numerology

Enn checks a vehicle registration plate against **எண் கணிதம்** (Tamil vehicle-plate
numerology) and scans a whole range of candidate numbers at once, so you can find
the best-suited one instead of checking numbers one at a time.

> Numerology carries real weight for some people and reads as trivia to others.
> Enn describes results neutrally ("this total falls in the Adhishtam band")
> rather than making claims — take it as a traditional reference, not advice.

## Running it

```bash
npm install
npm run dev      # start the dev server
npm run build    # production build (outputs to dist/)
npm run test     # run the calculation test suite
```

Everything runs and is calculated **in your browser** — there's no server and no
account. Your search history is saved only in that browser's local storage; clear
your browser data and it's gone.

---

## Finding the right number

This is the core workflow: top to bottom in the left column on a computer, or
the first screen on a phone.

1. **Enter your plate series.** Type it straight onto the plate: two letters,
   two numbers, then one or two more letters, e.g. `TN 09 AB`, or `TN 09 L`
   if your series uses one trailing letter (leave the last, dashed slot
   blank). Typing moves to the next slot by itself; backspace on an empty
   slot goes back. You can also paste a whole series.
2. **Enter the numbers you can choose from.** Type the first and last number
   of the block the RTO or dealer has open into **From** and **To**. Both
   must be between `0001` and `9999` (type `7` and it becomes `0007`), and
   `To` must be the same as `From` or higher.
3. **Press Check numbers.** The button shows how many numbers it will check.
   Every number is scored in your browser; for a big block you'll see a
   running count as results arrive.
4. **Read the results, luckiest first.** A one-line summary and a coloured
   bar show how the whole block splits across the verdicts. Tap a verdict
   (e.g. **Lucky**) to show only those numbers.
5. **Tap any number** to see why it got its verdict, and save (♡) the ones
   you like to a wishlist you name. Export it as an image or PDF to share.

On a phone, once results are in, the form folds into a small plate header.
Tap the back arrow on it to change the plate or numbers.

## Reading a result

Each number gets a plain-language **verdict**, with the chart's own band
name underneath. Verdicts always come with an icon too, so they never rely
on colour alone:

| Verdict | Tamil | Chart band |
| - | - | - |
| Very lucky | மிக நல்லது | Miga Miga Adhishtam (மிக மிக அதிர்ஷ்டம்) |
| Lucky | நல்லது | Adhishtam (அதிர்ஷ்டம்) |
| Average | சுமார் | Sumar (சுமார்) |
| Weak | குறைவு | Dhuradhishtam (துர அதிர்ஷ்டம்) |
| Trouble | சோதனை | Sodhanai (சோதனை மிக்கது) |
| Avoid | தவிர்க்கவும் | Abathu (ஆபத்து) |

The verdict comes from a **total**: the plate series' letter and number
values plus the digits of the number. If a total isn't on the chart, Enn
adds its digits again (the standard numerology "digit root" step). The
"why" panel explains this in a sentence and shows the full working.

---

## Feature reference

### Filters, search and sort

Above the results:

- **Verdict chips** (Very lucky, Lucky, Average, Weak, Trouble, Avoid), each
  with its count, show only that verdict. Tap more than one to combine them,
  e.g. **Very lucky + Lucky**; **All** clears them. Only verdicts present in
  the block get a chip.
- **✦ Fancy** shows only fancy numbers (below). It combines with the verdict
  chips, so **Lucky + Fancy** gives numbers that are both lucky and
  good-looking.
- **✓ Available** appears once you paste a Parivahan list (below) and shows
  only numbers on it.
- **Find a number** narrows the list to numbers containing what you type.
- **Sort** is **Best first** by default (by verdict, then by number), or
  **Number order**.

### Fancy numbers

Separately from luck, Enn flags numbers with an eye-catching digit pattern.
They're marked in blue with a **✦** and the pattern's name, and as a blue
corner dot in the grid.

| Pattern | Example | Tier |
| - | - | - |
| Quad | 7777 | Premium |
| Sequence | 1234, 6543 | Premium |
| Single digit | 0001–0009 | Premium |
| Round | 5000 (Premium), 9900 (Fancy) | Premium / Fancy |
| Mirror | 7337, 1001 | Fancy |
| Repeating pair | 1212 | Fancy |
| Double pair | 1122 | Fancy |
| Triple | 1119, 9111 | Fancy |

While **✦ Fancy** is on, a second row lets you narrow to one pattern. These
patterns are Enn's own rules, not the RTO's official fancy-number list.

### Available numbers (from Parivahan)

Enn can mark which numbers in your block are still free to book, using the
list from the Parivahan fancy-number portal.

1. On [fancy.parivahan.gov.in](https://fancy.parivahan.gov.in), open
   **All Available (Fancy / Choice) Numbers** and pick your state, RTO and
   series.
2. Select the number boxes on one page and copy them.
3. In Enn, check the same plate series, then tap **Paste numbers** above the
   filters and paste. Enn shows how many numbers it found and how many are
   new, then **Add to list**.
4. The portal splits the list over many pages. Tap **Paste more** for each
   page; numbers pasted twice are only counted once.

Numbers on the list get a **✓ Available** tag in the list, a white tick in
the grid, and a line in **Why this number**. The **✓ Available** filter
combines with the others, so **Very lucky + Available** shows lucky numbers
you can actually book.

Good to know:

- The copied text has no series in it, so a paste always goes to the plate
  you checked. Each series keeps its own list, on this device only.
- Only lines that are just a number are read. Page text such as "9 of 23" is
  skipped.
- A number missing from your list isn't marked "taken", because you may not
  have pasted every page.
- Numbers get booked every day. After 24 hours Enn says the list may be out
  of date; always confirm on Parivahan before you pay.
- Parivahan's orange (fancy) and green (choice) colours don't survive a
  copy. Enn's own **✦ Fancy** tag still uses Enn's patterns.

### List and grid

- **List** (default): one row per number with the number as a small plate,
  its verdict, chart name and total, any fancy pattern, and a ♡ save button.
  Big blocks load 240 rows at a time as you scroll.
- **Grid** *(tablet and larger)*: a coloured square per number; each row is
  a last digit (0–9) and each column ten numbers. It's the quickest way to
  spot clusters of good numbers in a big block. A legend names each colour.

### Why this number

Tap a row or grid square to see the verdict, a one-sentence explanation,
any fancy pattern, and **The full working** (each letter's value, the digit
sum, the total and any reduction step). On a computer it opens beside the
results; on a phone it slides up from the bottom.

### Wishlists

Tap ♡ on any number, in the list or in **Why this number**, to save it.

- The first time, Enn asks you to name the wishlist, for example "Dad's
  Innova". After that, one tap saves to the list you used last, and a
  message at the bottom offers **Change** to pick another list.
- Tapping ♡ on a number that's already saved lets you tick or untick lists,
  or start a new one.
- A wishlist can hold numbers from different series, which is useful when
  you're choosing between RTOs.
- The ♥ button at the top opens your wishlists by name only: each card
  shows how many numbers it holds, how many are lucky and available, and a
  bar coloured by verdict. The list you changed last comes first, and
  **+ New wishlist** starts an empty one.
- Tap a wishlist to see its numbers, luckiest first. Tap a number to see
  why, or ♥ to remove it (an **Undo** shows for 10 seconds and puts it back with its priority and place). The ⋯ menu renames or deletes the list, and
  **Export this list** sits at the bottom.
- ←, Escape and the phone's back button step out one level at a time.
- The "Saved to" message after a save names the list; tap the name to open
  it.

#### Priority

Each saved number can have a priority in its list: **High**, **Medium** or
**Low** (shown as ●●●, ●●○, ●○○). It's how much you want that number, separate
from its verdict, and the same number can rank differently in two lists.

- The "Saved to" message has **High · Medium · Low** buttons. Tap one to set
  it, or ignore them and the number is saved without a priority. The message
  stays while you're touching it.
- The save sheet (first save, **Change**, or ♡ on a saved number) has the same
  buttons; they apply to every list ticked there.
- In a list, each number has a priority pill; tap it to change or clear it.
- Once a list uses priorities, its numbers are grouped under High, Medium,
  Low and No priority headings, luckiest first inside each. A list with no
  priorities looks as before.

#### Your own order

Inside each priority group (or a whole list without priorities), **Arrange**
lets you put the numbers in your own order.

- Arrange shows compact rows. Drag the ⠿ handle, or use ↑ ↓ to move a number
  one place. Only the handle starts a drag, so scrolling is never affected.
  Keyboards and screen readers are supported. Changes save as you go;
  **Done**, Escape or the phone's back button leave Arrange.
- A group you've arranged says **Your order** next to its heading; the others
  say **Luckiest first**. **Reset to luckiest first** undoes it for that group.
- A number added to an arranged group, or moved into it with the priority
  pill, goes to the bottom.
- The drag code (dnd-kit) loads only when Arrange is opened.

Wishlists are saved on this device only. Clearing your browser data removes
them, so export the ones you want to keep.

### Exporting a wishlist

**Export** offers two formats:

- **Image**: up to 8 numbers per picture, made for WhatsApp. Longer lists
  become several images ("1 of 2", "2 of 2"). On a phone they go straight to
  the share menu; on a computer they download.
- **PDF**: one summary table with every number, for printing or keeping.
  Your browser's print window opens; choose **Save as PDF**.

When a list uses priorities or your own order, exports number every row
1, 2, 3… so you can say "my 2nd choice" at the counter, and show each
number's priority. **Order** in the export sheet picks **Your order**
(priority groups under High, Medium, Low headings, each in the order you
arranged) or **Best first** (luckiest first, priority shown alongside).

Both show each number's verdict and chart name, whether it's available or
fancy, the date, and the site address. **Show how each total is worked out**
adds the working (series total + digits = total, and any reduction). Exports
are always in the light theme and follow the app's language.

### Checked before

Your eight most recent checks appear under the form; tap one to run it
again. They're kept only in this browser.

### About page

The ⓘ **About** button in the header (and the **About Enn · Questions ·
Privacy** links at the bottom) opens `/about`: what vehicle numerology is,
how Enn works, the verdicts, fancy patterns, the Parivahan guide, wishlists,
privacy and common questions. It has its own address, so it can be shared,
and **Back to checker** (or the phone's back button) returns to your results
without checking them again.

### Language and theme

**EN / தமிழ்** in the top corner (on phones, one button naming the other
language) switches the whole interface, including
verdicts and band names, to Tamil. The moon / sun button next to it switches
between light and dark. Until you use it, Enn follows your device's setting;
after that it remembers your choice in this browser.

---

## What's under the hood, briefly

React + Vite and Tailwind v4, with Catamaran (English and Tamil) and Saira
Condensed (plate lettering) from Google Fonts. The number-crunching runs in
a Web Worker so a full 0001–9999 range doesn't freeze the tab. See
`src/lib/numerology.js` for the calculation and its test suite for the exact
rules encoded from the source chart, and `src/lib/fancy.js` for the
fancy-number patterns, and `src/lib/available.js` for reading pasted
Parivahan lists. Colours and type live as tokens in `src/index.css`.
