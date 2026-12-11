<p align="center">
  <img src="docs/screenshots/come-apart.gif" width="520" alt="The 3D plant cell kit coming apart into its labeled parts: cell wall, cell membrane, cytoplasm tray and every organelle">
</p>

<h1 align="center">WRA STEM Kits</h1>

<p align="center">
  <b>A 3D printed plant cell that middle school students can take apart, plus the web tools their teachers need to teach with it.</b>
</p>

<p align="center">
  <a href="https://wrastem.com"><img alt="Live site: wrastem.com" src="https://img.shields.io/badge/live-wrastem.com-124A2B?style=flat-square"></a>
  <img alt="Grades 6–8" src="https://img.shields.io/badge/grades-6%E2%80%938-F6C343?style=flat-square">
  <img alt="Designed to align with NGSS MS-LS1-2" src="https://img.shields.io/badge/designed%20to%20align%20with-NGSS%20MS--LS1--2-13261C?style=flat-square">
  <img alt="Hosted on GitHub Pages and Cloudflare" src="https://img.shields.io/badge/hosting-GitHub%20Pages%20%2B%20Cloudflare-3E5446?style=flat-square">
</p>

<p align="center">
  <a href="https://wrastem.com"><b>Website</b></a> ·
  <a href="https://wrastem.com/standards-ai/"><b>Standards AI</b></a> ·
  <a href="https://wrastem.com/build-instructions/"><b>Build Instructions</b></a> ·
  <a href="https://wrastem.com/cell-kit-generator/"><b>Worksheet Generator</b></a> ·
  <a href="https://wrastem.com/purchase/"><b>Request kits</b></a>
</p>

<p align="center"><i>A student Compass project at Western Reserve Academy</i></p>

---

## Open source for teachers

This repository holds all the software behind WRA STEM Kits. It is public so any teacher can see exactly how the tools work, download them and run their own copy.

| I want to... | Go here |
|---|---|
| See how a worksheet is built, step by step | [How the worksheet generator works](docs/worksheet-generator.md) |
| Read every question a worksheet can use (all 68) | [The question bank](docs/question-bank.md) |
| Run my own worksheet generator | [Run your own copy](docs/worksheet-generator.md#run-your-own-copy) |
| Turn ChatGPT, Claude or Gemini into my own Standards AI | [Make your own Standards AI](docs/standards-ai-prompt.md) (one prompt to copy and paste) |
| Use the tools without setting anything up | [wrastem.com](https://wrastem.com) |

Anyone can read and download this code. Only Mark can change it, so nothing you do with your own copy affects wrastem.com. Found a mistake? Open an issue or use the [feedback form](https://wrastem.com/feedback/).

## What it is

WRA STEM Kits makes hands-on science kits for middle school classrooms. The first kit is a **plant cell model made of 12 custom-designed, 3D printed pieces**. Students lift each organelle out of its custom-shaped slot, name it, explain its job, and set it back. Magnets hold the pieces in their slots, and nothing gets used up, so one kit serves class after class.

This website introduces the kit and the tools that come with it. A teacher can explore the kit in 3D, print a worksheet and answer key, ask questions about the science standards, and request kits for their class.

![The home page: a live 3D model of the plant cell kit beside the headline "A plant cell you can take apart."](docs/screenshots/hero.jpg)

## The kit

<table>
  <tr>
    <td width="50%"><img src="assets/img/photos/kit-assembled-1000.jpg" alt="Photo of the assembled 3D printed plant cell kit"></td>
    <td width="50%"><img src="assets/img/photos/kit-laid-out-1000.jpg" alt="Photo of every piece of the kit laid out"></td>
  </tr>
  <tr>
    <td align="center"><sub>The printed kit, assembled</sub></td>
    <td align="center"><sub>Every piece laid out</sub></td>
  </tr>
</table>

| | |
|---|---|
| **12 pieces** | Cell wall, cell membrane, cytoplasm tray, nucleus, nucleolus, chloroplast, mitochondrion, Golgi apparatus, endoplasmic reticulum, central vacuole, peroxisome and amyloplast |
| **Magnets** | Magnets hold the pieces in their slots. The small holes are for labels. |
| **Grades** | Middle school life science, grades 6–8 |
| **Standard** | Designed to align with NGSS MS-LS1-2: *"Develop and use a model to describe the function of a cell as a whole and ways the parts of cells contribute to the function."* The five parts the standard names (nucleus, chloroplast, mitochondrion, cell membrane, cell wall) use the same names in the kit. |
| **Reusable** | Nothing gets used up, so one kit lasts for years of classes. |

On the website, the kit comes apart as you scroll, and every part is labeled. Further down, teachers can turn the model, take it apart, and tap any part to read what it does.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/apart.jpg" alt="Scrolling takes the 3D model apart, with every part labeled"></td>
    <td width="50%"><img src="docs/screenshots/viewer.jpg" alt="Interactive viewer: pick a part (here the nucleus) and the rest of the cell fades back"></td>
  </tr>
  <tr>
    <td align="center"><sub>Scroll and the cell comes apart, with every part labeled</sub></td>
    <td align="center"><sub>Tap a part to see it on its own and read what it does</sub></td>
  </tr>
</table>

## Tools for teachers

### Standards AI
A teaching assistant for science teachers that talks like a helpful colleague. It answers first in plain words, then gives the facts and an everyday comparison. If something doesn't click, just say "I don't get it" and it explains it another way. It also helps teachers explain an idea to students, and plans lessons and activities, asking about the class first. Its science comes from a set of checked science notes; anything it says about the Next Generation Science Standards\* is checked against the standard's text, and **Find it in the NGSS** under each answer opens the exact spot in the standard with the topic highlighted.

![Standards AI answering "What are mitochondria?" with a plain answer, key facts, an everyday comparison and a "Find it in the NGSS" button for MS-LS1-2](docs/screenshots/standards-ai.jpg)

### Build Instructions
The step-by-step guide students follow to build the cell, shown on one page and as a PDF to download. Each of the 12 steps has a Build card that shows where the piece goes and a Learn card that says what the part is, what it does and why it matters. It ends with how the parts work together and how to put the kit away. It works without scripts and on old tablets, because every page of the guide is a plain picture with its words given as a description for screen readers.

![The build instructions at step 4: a Build card showing the nucleus going into the cell, beside a Learn card about the nucleus](docs/screenshots/build-instructions.jpg)

### Worksheet Generator
One click prints a new 3-page plant cell worksheet and its answer key.
- **Fixed question bank:** every question comes from a bank of 68 that a teacher can review, rather than being generated on the spot.
- **Same six sections each time:** labeling, matching, how the parts work together, two short written answers, and multiple choice.
- **Drawings from the kit:** the labeling drawings are rendered from the kit's own 3D model.
- **Version numbers:** each worksheet has a number (1000–9999) that rebuilds exactly the same sheet later.
- **PDF or print, even offline:** it downloads as a PDF or prints from the browser, and works without internet once the page has loaded.

![The worksheet generator: a toolbar with Download worksheet PDF, Answer key PDF and New worksheet above a printable worksheet](docs/screenshots/generator.jpg)

### Request kits
A short form (number of sets, school, email). Each request is emailed straight to the kit maker, who replies to the teacher. A photo of the real kit opens a gallery of eight photos that visitors can swipe through.

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/request-section.jpg" alt="The home page's Request a set section with a photo of every piece laid out"></td>
    <td width="50%"><img src="docs/screenshots/purchase.jpg" alt="The Request the Plant Cell Kit page with the kit photo"></td>
  </tr>
  <tr>
    <td colspan="2"><img src="docs/screenshots/gallery.jpg" alt="The photo gallery: one large photo of the kit with a row of thumbnails below"></td>
  </tr>
</table>

## On a phone

The whole site works on phones. The words sit at the bottom of the screen and the model fills all the room above them.

<table>
  <tr>
    <td width="33%"><img src="docs/screenshots/phone-hero.jpg" alt="Home page on a phone"></td>
    <td width="33%"><img src="docs/screenshots/phone-apart.jpg" alt="The kit coming apart on a phone"></td>
    <td width="33%"><img src="docs/screenshots/phone-purchase.jpg" alt="Request page on a phone"></td>
  </tr>
</table>

## How it's built

```mermaid
flowchart LR
  subgraph Kit["The physical kit"]
    CAD["CAD files (STEP)"]
  end
  subgraph Pipeline["Model pipeline (Python)"]
    MESH["Tessellate, seat each organelle in its pocket, find magnet holes"]
    GLB["Compressed 3D model (GLB)"]
  end
  subgraph Site["wrastem.com (GitHub Pages)"]
    VIEW["3D viewer (three.js)<br/>with still pictures for slow devices"]
    GEN["Worksheet Generator<br/>(runs in the browser, PDF export)"]
    SAI["Standards AI page<br/>(search runs in the browser)"]
    REQ["Request kits form"]
  end
  subgraph Worker["Cloudflare Worker (free plan)"]
    ASK["/ask: find standards, write answer, check every citation"]
    BUY["/purchase: email the request"]
    AUTH["/auth: teacher sign-in codes"]
  end
  NGSS["NGSS text, 208 performance expectations"]

  CAD --> MESH --> GLB --> VIEW
  NGSS --> SAI
  NGSS --> ASK
  SAI --> ASK
  REQ --> BUY
  GEN -. "sign in" .-> AUTH
  SAI -. "sign in" .-> AUTH
```

- **3D model.** The kit's CAD files are turned into one small web model by scripts in [`src/model-pipeline/`](src/model-pipeline).
  - Each organelle is seated in its pocket in the cytoplasm tray automatically.
  - Every magnet hole gets its magnet.
  - Each part is painted its real print colour.
  - The viewer ([`src/cell-viewer.js`](src/cell-viewer.js)) draws only while something moves. Slower devices automatically get still pictures rendered from the same model instead.
- **Standards AI.**
  - **Search in the browser:** the page searches the full text of all 208 NGSS performance expectations. It understands misspelled and even scrambled words, and works without the AI.
  - **Written answers:** the [Cloudflare Worker](worker) has a language model write a short answer from the matching standards.
  - **Checks before an answer goes out:** every quote must match the standard word for word, every code must point at a standard it was given, and grade levels are corrected.
  - **Standards text:** collected from nextgenscience.org by [`src/ngss-pipeline/`](src/ngss-pipeline).
- **Worksheet Generator.** A single self-contained page that works offline. PDFs are made in the browser. Its PDF tools are stored in the page as plain text and only start when a PDF is wanted (or once the computer is idle), so the worksheet appears first on slow laptops.
- **Fast on slow networks and old computers.**
  - **Offline copy:** [`sw.js`](sw.js) (a service worker) keeps the pages and files you have opened on the device. Pages always try the network first, but if it hasn't answered in 3 seconds the saved copy shows instead, and with no network at all the site still opens.
  - **Next page early:** pointing at (or pressing) a link to another page starts loading it, so it opens almost at once. Browsers under Data Saver skip this.
  - **3D only when it will be quick:** the live model is skipped on slow connections, Data Saver, low memory and software-only graphics; those devices get still pictures of the same model.
  - **Right-sized photos:** the photo viewer downloads a 1000-pixel photo on laptop and Chromebook screens and the full 1600-pixel one only on large screens.
  - **Installable:** [`manifest.webmanifest`](manifest.webmanifest) lets a teacher add the site to a Chromebook or phone home screen.
- **Request kits.** The same Worker emails each request through Cloudflare's email service. A hidden field and a rate limit keep spam out. Each email also shows the sender's IP address, its rough location, and whether the email address looks like a school's, so a fake request is easy to spot.
- **Hosting.** The site runs on GitHub Pages and the server on Cloudflare's free plans, so the tools cost nothing to run.

## Security

The site has no passwords. Teachers sign in to the worksheet generator and Standards AI with a one-time code emailed to the address they used to request a kit, once Mark has confirmed the kit and added them on his admin page (or with a school code), and a cookie keeps them signed in on that browser for 30 days after their last visit. What the site has is protected like this:

- **Sign-in without passwords.** Only teachers Mark has added on the admin page (`/admin/`, for admins listed in a secret, with its own separate sign-in), plus listed domains, listed addresses or a school code, can get in. Sending the Request kits form adds nobody. Codes last 10 minutes, are stored only as a hash, and stop after 5 wrong tries; sign-in tries are rate limited, and one visitor can hear "we couldn't find that email" only 10 times a day. Sessions are signed notes in an `HttpOnly`, `Secure` cookie (with a copy in the page's storage for offline use), not stored on the server. Standards AI checks the note on the server; the worksheet generator, which runs offline, checks it on the device. See [worker/README.md](worker/README.md#teacher-sign-in-no-passwords).
- **No secrets in the code.** The inboxes that kit requests go to, the email-service key and the sign-in signing key are saved in Cloudflare as secrets, not in this repository. The AI runs inside Cloudflare.
- **Only wrastem.com may use the server.** The Worker refuses questions and kit requests that don't come from the site's own pages, limits how many one visitor can send a minute, refuses oversized or malformed requests, and never shows a visitor the inside of an error.
- **Nothing a visitor or the AI writes can run as code.** The pages show it as plain text, and each page carries a Content Security Policy (the `Content-Security-Policy` line near the top of each HTML file) that tells the browser what the page may load and where it may send data.
- **Checked by tests.** `npm test` in [`worker/`](worker) runs the server's protections against attacks.

**If you add something from another website** (a video, a font, an analytics script), the browser will block it until that site's address is added to the `Content-Security-Policy` line of the page that uses it. On the Standards AI, Request kits, Privacy Policy and page-not-found pages, scripts must be in their own `.js` files: a `<script>` written into those pages will not run.

## Repository map

| Path | What it is |
|---|---|
| [`index.html`](index.html) | Home page: the kit coming apart as you scroll, the 3D viewer (Take a closer look), the teacher tools, why it was built and the kit at a glance, Request kits |
| [`standards-ai/`](standards-ai) | Standards AI chat page (`index.html`), its script (`app.js`), its search code and the NGSS data |
| [`cell-kit-generator/`](cell-kit-generator) | Worksheet and answer key generator (how it works: [`docs/worksheet-generator.md`](docs/worksheet-generator.md)) |
| [`build-instructions/`](build-instructions) | Build instructions: the guide's PDF and the page that shows it step by step. The pictures of its pages are in [`assets/img/instructions/`](assets/img/instructions), made from the PDF by [`src/instructions/make_pages.py`](src/instructions/make_pages.py) |
| [`docs/`](docs) | Open-source guides: [how worksheets are made](docs/worksheet-generator.md), [the question bank](docs/question-bank.md), the [Standards AI prompt](docs/standards-ai-prompt.md) ([plain text](docs/standards-ai-prompt.txt)), and the README screenshots |
| [`sign-in/`](sign-in) | Teacher sign-in: a 6-digit code by email, or a school code (its script is [`assets/js/sign-in.js`](assets/js/sign-in.js); [`assets/js/teacher.js`](assets/js/teacher.js) shows a tool or its sign-in prompt) |
| [`admin/`](admin) | Mark's admin page (not linked, `noindex`): add or remove the teachers who may sign in (script: [`assets/js/admin.js`](assets/js/admin.js)) |
| [`purchase/`](purchase) | Request kits form (its script is [`assets/js/purchase.js`](assets/js/purchase.js)) |
| [`privacy/`](privacy) | Privacy Policy. The request form can't be sent until its "I agree" box is ticked |
| [`accessibility/`](accessibility) | Accessibility Statement: the WCAG 2.1 AA goal, known gaps (image-only PDFs, 3D model) and how to report a problem |
| [`404.html`](404.html) | The "page not found" page (its script is [`assets/js/not-found.js`](assets/js/not-found.js)). GitHub Pages shows it for any address that doesn't exist, so its links and files all start with `/` |
| [`worker/`](worker) | Cloudflare Worker for Standards AI answers and purchase requests ([setup notes](worker/README.md)) |
| [`src/`](src) | Source for the 3D viewer, the model pipeline, the NGSS pipeline and the photo rotation script ([build notes](src/README.md)); [`src/worksheet-bank/export-bank.mjs`](src/worksheet-bank/export-bank.mjs) rewrites `docs/question-bank.md` from the generator |
| [`assets/`](assets) | Fonts, images, the 3D model and the built viewer. The header, footer, buttons and motion every page shares are in [`assets/css/site.css`](assets/css/site.css) and [`assets/js/site.js`](assets/js/site.js) (the worksheet generator keeps its own copy so it works offline). Logo files are in [`assets/brand/`](assets/brand) |
| [`DESIGN.md`](DESIGN.md) | The design system |
| [`sw.js`](sw.js), [`manifest.webmanifest`](manifest.webmanifest) | The offline copy (service worker) and the install details for the whole site |
| [`.claude/skills/modern-web-guidance/`](.claude/skills/modern-web-guidance) | Modern Web Guidance, a Claude Code skill from the Chrome, Edge, Firefox and MDN teams: 210 guides on current HTML, CSS and JavaScript practice, kept here so any Claude Code session in this repository can use it (type `/modern-web-guidance`) |
| [`sitemap.xml`](sitemap.xml), [`robots.txt`](robots.txt) | The list of pages and pictures for search engines, and which folders they should skip |
| `favicon.ico`, `favicon-96x96.png`, `favicon.svg`, `apple-touch-icon.png` | The site icon in the sizes browsers, phones and search results ask for |
| `9113d54f23e68ee25a1596c5112c4986.txt` | Public IndexNow verification file, so search engines accept page updates from wrastem.com (not a secret) |

## How the site shows up in search

Each page tells search engines what it is in its `<head>`: a title, a description, the site icon, the share picture, and a short block of facts (`application/ld+json`) with the site name, the page's place on the site and, on the home page, a real photo of the printed kit.

- **Site icon in Google.** Google reads the icon from the home page only, and can take days to weeks to show a new one. Until then it shows a grey globe.
- **Site name.** "WRA STEM Kits" comes from the facts block on the home page. Google shows the bare address until it has read it.
- **Picture next to a result.** Google chooses this itself. The home page allows a large picture (`max-image-preview:large`) and points to the kit photo in `assets/img/photos/` (4:3 and a square crop).
- **After changing a page,** update its date in `sitemap.xml`. To ask Google to re-read a page sooner, open [Google Search Console](https://search.google.com/search-console), paste the page's address into the bar at the top and choose "Request indexing".

## Run it locally

The website is plain HTML, CSS and JavaScript, so no build step is needed:

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000 (the worksheet generator is at http://localhost:8000/cell-kit-generator/; see [Run your own copy](docs/worksheet-generator.md#run-your-own-copy)). The server for Standards AI and the request form lives in `worker/`. See [worker/README.md](worker/README.md) to deploy your own.

The live server only answers pages on wrastem.com, so on your own computer the Standards AI page shows the matching standards without a written answer, and the request form can't send. [worker/README.md](worker/README.md#who-can-use-the-server) explains how to allow a local address.

## Status

Built and working: the 3D printed kit, the website, the build instructions, the worksheet generator, Standards AI and the request form are all live. The kit has **not yet been tried in a classroom**, and a science teacher review of the worksheet questions is planned. The kit is designed to align with the NGSS.

## Why I built it

> I built WRA STEM Kits because I want to help students learn science by holding it in their hands, not just reading about it in a textbook. I designed the kit to be affordable and reusable, so that as many teachers and students as possible, anywhere in the world, can use it in their classrooms.
>
> — Mark, Western Reserve Academy

## Credits

- **Kit design, 3D modeling and printing, and product direction:** Mark, a student at Western Reserve Academy, as a Compass project.
- **Plant cell model:** the kit's pieces are adapted from ["Multi-Color Mini Plant Cell"](https://www.thingiverse.com/thing:2811554) by MosaicManufacturing, licensed under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). We changed the pieces to hold magnets. MosaicManufacturing does not endorse this kit.
- **Built with:** [Claude Code](https://claude.com/claude-code) (Anthropic's AI coding assistant), which wrote much of the website and tool code under Mark's direction.
- **Libraries:** [three.js](https://threejs.org) and the meshoptimizer decoder (MIT) for the 3D viewer; [jsPDF](https://github.com/parallax/jsPDF) and [html2canvas](https://html2canvas.hertzen.com) (MIT) for worksheet PDFs.
- **Fonts:** [Bricolage Grotesque](https://github.com/ateliertriay/bricolage) and [Poppins](https://github.com/itfoundry/Poppins), both under the SIL Open Font License 1.1 (license text in [`assets/fonts/`](assets/fonts)).
- **AI:** Standards AI answers are written by Meta's Llama models running on Cloudflare Workers AI. Built with Llama.
- **Standards text:** NGSS Lead States. 2013. *Next Generation Science Standards: For States, By States.* Washington, DC: The National Academies Press.

<sub>\*Next Generation Science Standards is a registered trademark of WestEd. Neither WestEd nor the lead states and partners that developed the Next Generation Science Standards were involved in the production of this product, and do not endorse it.</sub>
