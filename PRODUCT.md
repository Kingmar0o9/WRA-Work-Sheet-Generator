# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS/JS hosted free on GitHub Pages from the `main` branch, custom domain wrastem.com (Cloudflare DNS, not proxied). Each page is one self-contained HTML file in its own folder (for example `cell-kit-generator/index.html`). The home page's 3D model is three.js (bundled from `src/cell-viewer.js`). Standards AI and the purchase-request form use a small Cloudflare Worker on the free plan (`worker/`, live at ai.wrastem.com).

## Users

Primary: middle school science teachers (grades 6–8) deciding whether to use a hands-on 3D printed kit and its worksheets in class, and whether to request kits. Secondary: the Western Reserve Academy community and others evaluating the project.

## Product Purpose

WRA STEM Kits is a student Compass project at Western Reserve Academy: hands-on, 3D printed science kits for middle school classrooms, with web tools that go with each kit. Success means a teacher can understand the kit in a minute, print a ready-to-use worksheet and answer key, and request kits for their class.

## Positioning

The worksheets are built around a physical kit: the labeling drawings are rendered from the kit's own 3D model STL files, and every question comes from a fixed, teacher-reviewable bank rather than being generated on the spot.

## Operating Context

- Plant Cell Kit: 12 custom-designed, 3D printed pieces (11 cell structures plus the nucleolus), held in their slots by magnets; the small holes are for labels. Reusable for years.
- Build Instructions (`build-instructions/`): Mark's own guide, "Build a Plant Cell", shown page by page with the PDF to download. 28 small pages: a cover, how to use the guide, 12 steps (each with a Build page that shows where the piece goes and a Learn page that says what the part is, what it does and why it matters), how the parts work together, and how to put the kit away. Written for students; open to everyone, no sign-in. The words are Mark's: change them in the guide, not on the page.
- Plant Cell Worksheet Generator (`cell-kit-generator/`): one click builds a new 3-page plant cell worksheet plus answer key for middle school (grades 6–8). Designed to align with NGSS MS-LS1-2. Uses only cell wall, cell membrane, nucleus, chloroplast, mitochondrion.
- Fixed bank of 68 items; every worksheet has the same 6 sections (label, match, how parts work together, think and write, circle the best answer, a second think and write). Nov 23: 25 new items added (new label, match, section 3 and multiple choice types, 6 new think and write prompts); not yet teacher reviewed.
- Each worksheet has a version number 1000–9999 so it can be rebuilt. Download worksheet PDF, answer key PDF, or print. Works offline.
- A 27-page Teacher Review Packet lists every question for a science teacher to approve or change.

## Capabilities and Constraints

- Live: home page with the interactive 3D kit; build instructions (the step-by-step guide, on screen and as a PDF); plant cell worksheet generator; Standards AI (a teaching-assistant chat: plain answers first, re-explains on request, helps plan lessons; its science comes from checked science notes, and "Find it in the NGSS" shows the exact spot in each standard it uses); Request kits form (emails each request to the kit maker).
- Free tries (built on a branch, not live yet): anyone can make 3 worksheets and ask Standards AI 5 questions without signing in; then the tool asks them to sign in, and says teacher access comes with a kit (Request kits). The worksheet count is kept on the device (the generator works offline), so it can be got around; the Standards AI count is kept on the server, per visitor, for 30 days.
- Teacher sign-in (built on a branch, not live yet): for unlimited use, the worksheet generator and Standards AI ask a teacher to sign in once, with no password: a 6-digit code emailed to the address they used to request a kit, or a school code from Mark (made on the admin page; the sign-in page only offers a school code once one exists). A request alone does not give access: Mark adds the teacher on an admin page (`/admin/`, not linked from the site) once the kit is purchased and confirmed. Every request still gets the thank-you email right away. A cookie keeps them signed in; each visit adds 30 days.
- Coming soon, not built: Instruction sheet editor (a worksheet editor).
- Status: built and tested in software, **not yet tested with students**; teacher review not done yet.
- Never claim NGSS certification, classroom results, or teacher endorsement. Say "designed to align with the NGSS".

## Brand Commitments

Name: **WRA STEM Kits**. Domain: wrastem.com. Voice: plain, honest, student-made. The maker appears by first name only ("Mark").

## Evidence on Hand

- Real plant cell drawings rendered from the kit's STL models (embedded in `cell-kit-generator/index.html`).
- No testimonials, classroom data, or teacher endorsements exist; do not invent them.
- The "Why I built it" text is Mark's approved statement; use it as written.

## Product Principles

1. Honest about status: say what is built, what is coming, and what is untested.
2. Teacher time is precious: one click to something printable.
3. The physical kit is the center; the web tools serve it.
4. Fast on any school device, including offline use.
