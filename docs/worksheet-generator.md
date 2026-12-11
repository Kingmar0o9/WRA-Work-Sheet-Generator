# How the worksheet generator works

The [plant cell worksheet generator](https://wrastem.com/cell-kit-generator/) makes a 3-page worksheet and a 1-page answer key for the WRA STEM Kits plant cell kit. This page explains exactly how it builds each sheet, so any teacher can check it.

**The short version:** no AI writes the questions. Every question comes from a fixed bank of 68 that you can read in full in **[question-bank.md](question-bank.md)**. A worksheet's version number (1000 to 9999) decides which questions it uses and in what order, so the same number always rebuilds the same sheet.

## What's on every worksheet

Every worksheet has the same six sections, in the same order. Only the questions inside them change.

| Page | Section | What students do | Picked from |
|---|---|---|---|
| 1 | Goal line | "I can explain what each part of a plant cell does and how the parts work together." (NGSS MS-LS1-2) | Same on every sheet |
| 1 | 1. Label the plant cell | Label a drawing of the kit, rendered from its 3D model | 6 versions (2 drawings × 3 ways to label) |
| 2 | 2. Match each part | Match each part to its job, a comparison, or what would happen without it | 7 versions |
| 2 | 3. How the parts work together | Fill in the blank, true or false, put in order, which one doesn't belong, yes or no, follow the path, fix the mistake | 10 versions |
| 3 | 4. Think and write | One short written answer with a sentence starter | 18 questions |
| 3 | 5. Circle the best answer | 3 multiple-choice questions of one type | 4 types, 27 questions |
| 3 | 6. Think and write | A second, different written question | 18 questions |
| 4 | Answer key | Every answer, plus sample answers for sections 4 and 6 | Built with the sheet |

Every section uses only the five cell parts that NGSS MS-LS1-2 names: **nucleus, chloroplast, mitochondrion, cell membrane and cell wall**. Questions ask how each part helps the whole cell, which matches the standard's assessment boundary.

## How a version number becomes a worksheet

1. **The number is the seed.** Pressing **New worksheet** picks a random number from 1000 to 9999. Typing a number into **Load this version** uses yours.
2. **A seeded random generator.** The number goes into a small, standard pseudo-random function (mulberry32). Given the same number it always produces the same sequence of "random" picks, on any computer, offline or online.
3. **Picks, in this order:**
   - one labeling version (section 1);
   - one matching version (section 2);
   - one "work together" version (section 3);
   - one multiple-choice type, then 3 of its questions (section 5);
   - two different written questions (sections 4 and 6).
4. **Shuffles.** Inside each section the generator shuffles the order of parts, rows and answer choices with the same seeded sequence, so two students with different versions can't copy answers by position.
5. **The answer key** is built at the same moment from the same picks, so it always matches its worksheet. The version number is printed at the top and bottom of every page.

The code is in [`cell-kit-generator/index.html`](../cell-kit-generator/index.html). Search it for:

- `const PARTS` to find the question bank (`LABEL`, `MATCH`, `TEAM`, `MC`, `WRITE`);
- `function rng` for the seeded random generator;
- `function build(ver)` for how one version is assembled.

```js
function build(ver){
  const r = rng(ver);                                  // same number, same picks
  const label = pick(LABEL, r), match = pick(MATCH, r), team = pick(TEAM, r);
  const mcType = /* one of the 4 multiple-choice types */, mcQs = shuffle(mc.qs, r).slice(0, 3);
  const w = shuffle(WRITE, r), w1 = w[0], w2 = w[1];   // two different written questions
  // ...then each section is drawn, shuffled with r, and the answer key is filled in
}
```

## PDFs, printing and offline use

- **PDFs are made in your browser.** The page turns each sheet into an image and puts the images into a letter-size PDF (with [jsPDF](https://github.com/parallax/jsPDF) and [html2canvas](https://html2canvas.hertzen.com), both MIT licensed). Nothing is uploaded.
- **Everything is in one file.** The question bank, the drawings and the PDF tools are stored inside `index.html`, so once the page has loaded it works without internet.
- **Several at once.** Under More options you can make up to 30 different versions in one PDF, for example one per student.
- **Print** under More options uses the browser's own print dialog instead of a PDF.

## Free worksheets and signing in

On wrastem.com, anyone can make 3 worksheets for free. Teachers who have requested kits sign in with a one-time code emailed to them and can make as many as they like. The sign-in only decides who can use the live site; it doesn't change any question.

## Run your own copy

The generator is a single HTML file with no build step, so a teacher who wants to look under the hood can run it on their own computer:

1. Download this repository: the green **Code** button, then **Download ZIP** (or `git clone https://github.com/Kingmar0o9/WRA-STEM-Kits-Software`).
2. Unzip it, open a terminal in the folder and start a small local web server:
   ```bash
   python3 -m http.server 8000
   ```
3. Open http://localhost:8000/cell-kit-generator/ in your browser.

Your copy can't sign in to wrastem.com, so it gives you the same 3 free worksheets. In your own copy, the number is `FREE_WS = 3` near the top of `cell-kit-generator/index.html`. Changing your copy never changes the live site or this repository.

Want to change the questions in your copy? Edit the lists after `const PARTS` in the same file, then run `node src/worksheet-bank/export-bank.mjs` to refresh your copy of [question-bank.md](question-bank.md). Keep each list's shape the same (look at the entries around it), or the page won't draw.

## Who can change it

This repository is public so anyone can read it, download it and run it. Only Mark can change the code here or on wrastem.com. If you spot a mistake in a question, use the [feedback form](https://wrastem.com/feedback/) or open an issue on GitHub.

The questions have not yet been reviewed by a science teacher; that review is planned.
