# Standards AI server

The page at `wrastem.com/standards-ai/` works on its own as a search of the full
NGSS text. This small server adds the chat: a teaching assistant that explains science ideas
in plain words (and again another way if they don't click), helps teachers explain them to
students, plans lessons with them, and shows where each idea is in the NGSS. It runs on Cloudflare's
**free** Workers plan, and nothing in it can create a bill.

## Turn it on (one time, about 5 minutes)

On your own computer:

1. Install Node.js (the "LTS" version) from nodejs.org, if you don't have it.
2. Get the project: on GitHub, **Code → Download ZIP**, then unzip it
   (or `git clone https://github.com/Kingmar0o9/WRA-Work-Sheet-Generator`).
3. Open a terminal in the `worker` folder and run:

```bash
npm install
```

```bash
npx wrangler login
```

   A browser window opens. Sign in to the Cloudflare account that owns wrastem.com
   and click **Allow**.

```bash
npx wrangler deploy
```

4. Check it: open `https://ai.wrastem.com/health`. You should see
   `"ok":true` and `"standards":208`. The Standards AI page now writes answers.

To change anything later (the model, the rules), edit the files and run
`npx wrangler deploy` again.

## Where to manage it

All of this is in the Cloudflare dashboard (dash.cloudflare.com):

| What | Where |
|---|---|
| **Questions people asked** | Workers & Pages → `standards-ai` → **Logs**. Each line shows the question, which standards it used, and whether an answer was written. Kept 7 days. Live view from a terminal: `npx wrangler tail` |
| **Traffic** | Workers & Pages → `standards-ai` → **Metrics** |
| **AI used today** | AI → Workers AI → usage. The free allowance is 10,000 neurons a day |
| **Whether you are paying** | Manage Account → **Billing**. Your plan should say **Workers Free**. You only pay if you upgrade to Workers Paid yourself |

Only questions that need a written answer reach the server. A bare code such as
`MS-LS1-2` is answered on the page and does not appear in the logs. "hi", "thanks" and
"who are you" get a ready-made reply without using the AI (they show as `small_talk`).

## Purchase requests (wrastem.com/purchase)

The "Request kits" form sends its answers (number of sets, name, school, email, message) to
this server at `/purchase`, which emails them to you. The form has an "I agree to the
Privacy Policy" box (`wrastem.com/privacy`); the server refuses a request without it. Pressing **Reply** in that email
answers the teacher directly. It's free: Cloudflare delivers to a verified address in your
own account at no charge, on the Workers Free plan.

One-time setup in the Cloudflare dashboard (about 3 minutes):

1. **Compute → Email Service → Email Routing → Onboard Domain**, pick `wrastem.com`, then
   **Done**. Cloudflare adds the email DNS records itself (the site had none before).
2. **Email Routing → Destination Addresses**: add the inbox that should get requests,
   then open the email Cloudflare sends there and click **Verify email address**.
3. That inbox is saved on the server as a secret, not in this code. To change it:
   `npx wrangler secret put NOTIFY_TO`

#### A second inbox

To have every request also go to another address (a second account of yours, or a teammate):

1. **Email Routing → Destination Addresses**: add the second address and click the link in
   the email Cloudflare sends there. Until that is done, Cloudflare refuses to deliver to it;
   the first inbox still gets every request.
2. Save it on the server as its own secret (it asks you to paste the address):

   ```bash
   npx wrangler secret put NOTIFY_ALSO
   ```

Each inbox gets its own copy, ending with "Also sent to: ..." so you can see who else has it.
Pressing Reply answers the teacher from whichever inbox you are in; the other inbox does not
see that reply, so agree who answers. A teacher's reply to the thank-you email reaches both.
For more than two, put several addresses in `NOTIFY_ALSO` with commas between them. To stop:
`npx wrangler secret delete NOTIFY_ALSO`.

Every request is also written to the Logs (Workers & Pages → `standards-ai` → Logs, look
for `purchase`), so if an email ever fails you can still find it there for 7 days. If one of
two inboxes could not be emailed, the line says `emailed_1_of_2` and a `purchase_email_error`
line beside it says why. A
hidden "website" field catches most spam bots, and one visitor can send at most 3
requests a minute.

### The teacher's thank-you email

Right after a request, the teacher can get one thank-you email from `kits@wrastem.com`:
"Thank you for requesting a kit!", their request (sets and school), a picture of the kit and
what it gives them (`src/thank-you.js`; the pictures are in `../assets/img/email/`). Pressing
Reply reaches your inbox (`NOTIFY_TO`, and `NOTIFY_ALSO` if you set one). The form's thank-you page then adds "I've also sent
you a thank-you email".

It is sent through [Resend](https://resend.com)'s free plan (100 emails a day, 3,000 a
month), because Cloudflare's free plan can only email addresses in your own account. **It is
off until you set the key**, so deploying this code changes nothing teachers see.

- No thank-you goes to a request marked **Check this one**, so nobody can use the form to
  send email to someone else's address.
- If Resend fails or the day's 100 emails are used up, the teacher still sees "Thank you",
  you still get the request, and the error goes to the Logs (`thank_you_error`).
- Your request email has a **Thank-you email** line: `sent`, `not sent` (and why) or `failed`.

To turn it on (about 10 minutes):

1. Merge the pull request first, so the email's pictures are on wrastem.com.
2. Make a free account at resend.com. Under **Domains**, add `wrastem.com`.
3. Resend shows a few DNS records (on a `send.` subdomain, so your email routing is not
   affected). Add each one in Cloudflare under **wrastem.com → DNS → Add record**, then press
   **Verify** in Resend.
4. In Resend, under **API Keys**, create a key with "Sending access" and copy it.
5. In this folder, save it on the server (it asks you to paste it; it never goes in the code):

   ```bash
   npx wrangler secret put RESEND_API_KEY
   ```

6. Deploy:

   ```bash
   npm run deploy
   ```

7. Send the Request kits form to yourself and check the email on your phone, in light and
   dark mode.

To turn it off again: `npx wrangler secret delete RESEND_API_KEY`.

### Who sent this (spotting fake requests)

Every request email ends with a **Who sent this** part. No request is ever blocked by it;
it only tells you what to look at before you reply.

| Line | What it is |
|---|---|
| **Verdict** | `Looks like a real school`, `Can't tell` or `Check this one`. A "check this one" request also says so in the email's subject |
| **Why** | The reasons, in plain words |
| **IP address** | The internet address the form was sent from |
| **Location** | The city, state, country, postal code and time zone Cloudflare has for that IP address |
| **Network** | Who owns that address: a home internet company, a school district, a phone company, a data center |
| **Map** | A link that opens the rough spot on OpenStreetMap |

How the verdict is worked out:

- **Looks like a real school:** the email is at a school-style address (`.edu`, `k12`,
  `...schools.org`, `...isd.org`) or at an address named after the school they typed
  (`wra.net` for Western Reserve Academy), and that address can receive email. Or the
  form was sent from a school's own network.
- **Check this one:** the email is a throwaway address, or its domain doesn't exist or has
  no mail server (so your reply could never arrive), or the form came through Tor, or it
  came through a data center or VPN with nothing else to vouch for it.
- **Can't tell:** everything else. Most often a real teacher writing from a personal
  address such as Gmail, at home.

What it can't do:

- **It can't give a street address.** An IP address only shows a rough area, and a teacher
  at home or on a district network can show up a town or more away.
- **It can't prove someone owns an email address.** Anyone can type any address. The proof
  is that its owner answers when you reply.

If you change what is collected or how long it is kept, change `privacy/index.html` to
match, and its effective date.

The same details are written to the Logs with each `purchase` line (kept 7 days). To see
your own, send the form yourself: the email you get shows your IP address and location.
The lists of personal and throwaway email providers, and the words that mark a school
address or a school network, are near `Who sent a kit request` in `src/index.js`.

## Teacher sign-in (no passwords)

The worksheet generator and Standards AI are for teachers whose kit you have confirmed. Anyone
can try them first (see "Free tries" below); for unlimited use, they ask a teacher to sign in
once. Sending the Request kits form does **not** let anyone in: you add the teacher on the admin
page (below) once the kit is confirmed. There are no passwords:

- **Email:** the teacher types the email they used on the Request kits form at
  `wrastem.com/sign-in/` and gets a 6-digit code by email (it works for 10 minutes, and 5 wrong
  tries end it). A code, not a link, because school email often opens on a phone while the tool is
  on a Chromebook, and school mail filters open links by themselves.
  One sign-in sends one email: if the same address asks again within 20 seconds (a double tap,
  or a reply lost on a slow network), the server answers "ok" and sends nothing more, since the
  code on its way still works. The page waits 30 seconds before it offers "send a new code".
- **School code:** or they type a code you gave their school, like `HUDSON-4821`. You make
  these on the admin page (below). The sign-in page only offers "Have a school code?" once at
  least one code exists.

They then stay signed in on that browser: every visit renews the sign-in for another 30 days, so
a teacher who keeps using the tools never signs in again. **Sign out** is in each tool's header.

Who may sign in:

| Who | Where it is set |
|---|---|
| **Teachers on the list:** those you added once their kit was confirmed | the admin page, `wrastem.com/admin/` (below). Each is `teacher:<email>` in the `AUTH` KV store (lowercased; with the date, the kit, the school, your note and who added them). Entries saved by an older version of the server, when a request added its sender automatically, show as "kit request" |
| Admins (they can also sign in to the tools) | the `ADMIN_EMAILS` secret (below) |
| Overrides: any email at a school domain, or a subdomain of it | `TEACHER_DOMAINS` in `wrangler.jsonc` (starts as `wra.net`; separate several with commas) |
| Overrides: single addresses | the `TEACHER_EMAILS` secret (several: commas) |
| **Everyone with a school code** | the admin page, "School codes" (below). Each is `school:<CODE>` in the `AUTH` KV store (the code without dashes, in capitals; with the school's name, the date, your note and who made it). Capitals, spaces and dashes don't matter when typed |
| School codes, the older way (still works) | the `SCHOOL_CODES` secret, like `HUDSON-4821 = Hudson Middle School; MAPLE-1193 = Maple Elementary`. A code needs 6 letters or numbers or more. The admin page lists these too, but they can only be changed in the secret |

An email that is none of these hears "We couldn't find that email" and gets no code. So nobody can
use that answer to find out who requested a kit, one visitor (IP address) gets it at most 10 times
a day; after that every address gets "wait and try again", registered or not. On top of that, a
visitor can make 5 sign-in tries a minute, and each email address 5 a minute.

### The admin page: add or remove teachers

`wrastem.com/admin/` is your list of who may sign in. It isn't linked from the site and search
engines are told not to list it, but that isn't what protects it: only an admin can sign in to it.

**Make yourself an admin (once).** From the `worker` folder:

```bash
npx wrangler secret put ADMIN_EMAILS
```

and paste the admin addresses, separated by commas (for example your own two). Deploy the server
after setting it. To remove an admin, set the secret again without them: their admin pass stops
working at once.

**Using it** (it works on a phone):

1. Open `wrastem.com/admin/` and type your admin email. You get a 6-digit code by email, the same
   way teachers do. The page then stays signed in on that browser for 7 days.
2. Every kit request email has a **Teacher sign-in** line with a link, like
   `wrastem.com/admin/?add=ada%40school.org&school=Hudson%20Middle%20School`. Once the kit is
   confirmed, open it: the email and school are filled in. Add a note if you like ("paid, 2
   sets") and press **Add teacher**. They can sign in straight away.
3. The list shows everyone on it, newest first, with a search box (email, school or note). **Remove**
   asks first, then takes them off; they are signed out the next time a tool checks in.
4. Under the list, "Also allowed without being on the list" shows the overrides (domains,
   `TEACHER_EMAILS` and the admins). These are changed in `wrangler.jsonc` and the secrets, not on
   the page.
5. **School codes** (further down): type the school's name and press **Make school code**. You get
   a code like `HUDSON-482937` (a word from the name and 6 digits, no 0 or 1 so it reads out
   clearly), or type your own (6 letters or numbers or more, not one already in use). It works
   straight away. Each code is shown in full with a **Copy** button, so you can read it out or
   paste it into an email. **Remove** asks first; nobody can sign in with that code after that,
   and teachers who used it are signed out the next time a tool checks in. Codes from the
   `SCHOOL_CODES` secret are listed as well, marked as set in the secret.

   The sign-in page asks the server whether any school code exists (`/auth/options`, which
   answers only true or false) and shows "Have a school code?" only if one does. That answer is
   cached for about a minute, so a first or last code shows up or disappears there within a
   minute. Anyone who learns a code can sign in with it, so treat codes like a shared password:
   give each school its own, and remove one that has spread.

The admin page signs in with its own pass, separate from a teacher's: a teacher's sign-in can never
open it, and the pass is only kept in that browser's storage (no cookie). Changes are written to
the Logs (`"admin":"add"` / `"remove"` / `"school_add"` / `"school_remove"`, with who did it and
the school's name; the school codes themselves are kept out of the Logs).

### Add or remove a teacher by hand

The admin page does the same thing. If you ever need the command line, run these from the
`worker` folder (`--remote` means the live store, not a test copy on your computer):

```bash
# add (the value is a note for you; any text works. The admin page also saves it as metadata)
npx wrangler kv key put --binding AUTH --remote "teacher:ada@school.org" '{"date":"2026-12-01","kit":"Plant Cell Kit","school":"Hudson Middle School","by":"Mark"}'
# remove (they are signed out on their next visit)
npx wrangler kv key delete --binding AUTH --remote "teacher:ada@school.org"
# list everyone registered
npx wrangler kv key list --binding AUTH --remote --prefix "teacher:"
# see one
npx wrangler kv key get --binding AUTH --remote "teacher:ada@school.org"
```

Type the address in lowercase. Removing someone (or a school code) stops new codes and signs
them out the next time a page checks in with the server. A worksheet generator used only offline
can't hear that until it is back online. To sign everyone out at once, set a new `SESSION_SECRET`
(below).

Where things are kept:

- **Teachers on the list:** `teacher:<email>` in the `AUTH` KV store, until you remove them.
- **School codes:** `school:<CODE>` in the same store, until you remove them, and
  `flag:school-codes` while at least one exists (for the sign-in page; opening the admin page puts
  it right if it is ever wrong).
- **Codes:** in the same store, as a scrambled hash, for 10 minutes at most.
- **When a code was last sent:** `sent:<email>`, the time only, for one minute (so a repeat
  within 20 seconds sends no second email).
- **Sessions:** nowhere on the server. A session is a note signed with the `SESSION_SECRET`
  secret. The server puts it in a cookie (below), and the page keeps a copy in its local storage.
  `/ask` refuses questions without one. Changing `SESSION_SECRET` signs everyone out at once.
- **Logs:** a sign-in writes the email's domain (not the address) or the school's name.

**The cookie, and why this kind.** The site (`wrastem.com`, GitHub Pages) and this server
(`ai.wrastem.com`) are different addresses but the *same site*, so browsers treat a cookie the
server sets as first-party: Safari's tracking protection and Chrome's third-party cookie limits
don't block it. So the server sets a real cookie, `__Host-wra_teacher`: `HttpOnly` (page scripts
can't read it), `Secure`, `SameSite=Lax`, only for `ai.wrastem.com`, for 30 days, renewed on each
visit through `POST /auth/session`. Two things it can't do alone, so the page also keeps a copy in
local storage (`wra-teacher`): the worksheet generator runs offline, where it can't ask the server,
and a few browsers refuse cookies. The copy is sent as `Authorization: Bearer` and is checked the
same way. Signing out clears both (`POST /auth/signout`; if the browser is offline at that moment,
the next visit finishes it).

The worksheet generator runs entirely in the browser and works offline, so its sign-in check is
on the device: it keeps out casual visitors, not someone who knows how to edit a web page. The
Standards AI check is on the server.

### Free tries

Visitors who aren't signed in can try both tools before they sign in:

- **Standards AI: 5 free questions**, counted on the server per visitor (IP address, or IPv6
  /64 block, the same as the rate limits) in the `AUTH` KV store as `free:<visitor>`, for 30 days
  from their first question. Each answer to such a visitor carries `"free_left"`; once none are
  left, `/ask` answers `401 {"error": "signed_out", "free_left": 0}` and the page shows "Sign in"
  and "Request kits to get teacher access". "hi" and "thanks" don't use one up. KV is eventually
  consistent, so a couple of extra questions can slip through when sent at the same moment; the
  6-a-minute limit keeps that small. Each free question is one KV write (the free plan allows
  1,000 a day, shared with sign-in codes). Signed-in teachers have no limit. To change the number,
  edit `FREE_QUESTIONS` in `src/index.js` (and `FREE` in `standards-ai/app.js`, which only shows it).
- **Worksheet generator: 3 free worksheets** (3 version numbers; seeing one again is free),
  counted in the browser (local storage, and a cookie for browsers that block storage), since the
  generator works offline. Clearing them gives 3 more; that's accepted.

### Turn it on (about 10 minutes)

1. Set up Resend first (see "The teacher's thank-you email" above). Sign-in codes are sent with
   the same `RESEND_API_KEY`, so without it nobody can get a code.
2. Make the signing secret. In a terminal, `openssl rand -base64 32` prints a long random
   string; copy it, then (it asks you to paste it):

   ```bash
   npx wrangler secret put SESSION_SECRET
   ```

3. Check `TEACHER_DOMAINS` in `wrangler.jsonc`. Set `npx wrangler secret put ADMIN_EMAILS` (your
   admin addresses, comma separated) so you can use the admin page. Optional:
   `npx wrangler secret put TEACHER_EMAILS`. School codes are made on the admin page; the
   `SCHOOL_CODES` secret is no longer needed (codes already in it keep working).
4. Deploy the server **before** the website: `npx wrangler deploy`. The first deploy creates the
   `AUTH` KV store by itself (if Wrangler asks, say yes; or make it with
   `npx wrangler kv namespace create AUTH` and put the `id` it prints next to `"binding": "AUTH"`).
   Until the new pages are live, the old Standards AI page shows standards without written answers.
5. Merge the website change. Sign in on your phone and a Chromebook to check.

To try it on your own computer without sending email, start a test copy that shows the code on
the page instead (only works on `localhost`; the live server never does this):

```bash
npx wrangler dev --var DEV_SHOW_CODE:yes --var SESSION_SECRET:test --var ALLOWED_ORIGINS:http://localhost:8000
```

and point the pages at `http://localhost:8787` instead of `https://ai.wrastem.com`. To let an
address sign in on that test copy, register it in the local store:
`npx wrangler kv key put --binding AUTH --local "teacher:you@school.org" '{}'`.

## Feedback survey (wrastem.com/feedback/)

Ten questions (single choice, pick-all, two number scales, two optional written answers) at `wrastem.com/feedback/`, meant to be reached by QR
code (`?src=qr` records that). No name, email or IP address is stored. Each answer set is one
entry in the `FEEDBACK` KV store, keyed by an id the page makes, so a retry after a bad
connection overwrites instead of doubling. The page keeps answers on the visitor's device until
the server has them.

Turn it on (one time):

1. Nothing to create: like `AUTH`, the `FEEDBACK` store is made for you the first time you deploy.
2. `npx wrangler secret put FEEDBACK_TOKEN`, and type a long random string. This is your read key.
3. `npm run deploy`.

Read the answers:

```
curl -H "Authorization: Bearer YOUR_TOKEN" https://ai.wrastem.com/feedback/export
curl -H "Authorization: Bearer YOUR_TOKEN" "https://ai.wrastem.com/feedback/export?format=csv" > feedback.csv
```

Answers to the written questions are untrusted text: the CSV export defuses spreadsheet formulas,
and the page never shows other people's answers. If you change a question's choices, change them in
`feedback/index.html`, `feedback/results/index.html` and `worker/src/feedback.js` (the `SPEC` list there is the
only thing the server will accept). Each saved answer set has a `v` field: 2 is the ten-question survey,
1 is the first five-question one (still saved and read back, in case an old copy of the page is open).

To see the answers on a page instead of a spreadsheet, open `wrastem.com/feedback/results/` and paste the
`FEEDBACK_TOKEN`. It is kept only in that browser tab (sessionStorage), never in the address. Add `?demo=1`
to see it with made-up answers, clearly marked DEMO. Your tags and stars stay in that browser only.

## Who can use the server

Only the pages on `wrastem.com`. A question or a kit request from any other website, or
from a script with no website at all, gets a "forbidden" reply and uses no AI and sends
no email. On top of that:

- one visitor can ask at most 6 questions and send 3 kit requests a minute, and make 5 sign-in
  tries a minute (each email address also gets 5 a minute); the admin page allows 30 a minute;
- a visitor who isn't signed in gets 5 free questions (see "Free tries"); after that, a question is
  only answered for a signed-in teacher;
- only small JSON messages are read (64 KB for a question, 16 KB for a request);
- an email address may only contain the characters real addresses use, so nothing typed
  into the form can add other recipients;
- if something breaks inside the server, the visitor sees only "server_error"; the
  details go to the Logs;
- every reply tells the browser not to put it in a frame, not to guess its type, not to
  keep a copy, and to use HTTPS.

To let a page on your own computer use the live server too (for example the site opened
at `http://localhost:8000`), add that address to `ALLOWED_ORIGINS` under `vars` in
`wrangler.jsonc` and deploy. Leave it out unless you need it. A test copy started with
`npx wrangler dev` reads the same setting:

```bash
npx wrangler dev --var ALLOWED_ORIGINS:http://localhost:8000
```

To check that the protections still work after a change (it uses stand-ins for the AI and
the email service, so it touches nothing real):

```bash
npm test
```

## What happens when the free allowance runs out

The AI stops until 00:00 UTC (8 pm Eastern in winter). The page says answers are
resting and still shows the matching standards word for word. Nothing is charged.

About how many answers a day fit in the free allowance:

| Model (in `wrangler.jsonc`) | Answers a day | Notes |
|---|---|---|
| `@cf/meta/llama-3.3-70b-instruct-fp8-fast` (current) | about 50 to 70 | Follows the rules most strictly |
| `@cf/meta/llama-3.1-8b-instruct-fp8-fast` | about 400 | Less careful; more answers get thrown out by the citation check |

A repeated question is served from a cache for a week and costs nothing.

## How it finds the right standard

1. **Spelling help (in the browser and on the server):** a word the standards never use is
   swapped for the closest one they do, including swapped or fully scrambled letters
   (`mitocondria`, `mtiochondira`, `aidnorhcotim` all become `mitochondria`).
2. **Routing (server):** a small, cheap model (`ROUTER_MODEL`) works out what a messy search
   meant ("the powerhouse thing in cells" -> mitochondria) and which grade band. It does not
   answer anything.
3. The search runs on those words. A grade band in the question keeps that band's standards
   first, plus the two best from other grades, so the answer can say where a topic is taught.
4. The page shows "Showing standards for ..." and jumps to the best match.

## How it answers

It talks like a friendly teaching assistant: the answer first, in plain words, then the facts.
The server picks one of these modes for each message and tells the model which one:

| Mode | When | What the answer looks like |
|---|---|---|
| explain | "What are mitochondria?" | 1–2 sentence answer, 3–4 bullet facts, an everyday comparison, one sentence on where it is in the NGSS, one offer of a next step |
| again | "I don't get it", "simpler", "huh?" | The same idea in new, simpler words with a different comparison, then "Does that make more sense?" As many times as asked |
| students | "How do I explain this to my 6th graders?" | Say it like this / Try this / Ask the class / Watch for |
| teaching | "My students are bored" | 2–3 concrete ideas, then one question back |
| plan-ask | "Help me plan an activity on cells" (grade unknown) | 2–3 short questions: grade or age, time, materials |
| plan-write | after they answer, or "just pick for me" | Goal, You'll need, Steps with times, Questions to ask, Quick check |

Follow-ups use the last six turns of the chat.

### Where the facts come from

1. **Science notes** (`standards-ai/science.json`): short, checked explanations of about 60
   common K–12 topics (cells and their parts, photosynthesis, forces, the water cycle,
   plate tectonics and more), each with key facts, an everyday comparison and common mix-ups.
   The matching notes go to the model with every question so the science is right. They are
   general science, never cited as the NGSS. To add or fix a topic, edit the file (`a` is the
   list of words that find it) and deploy again.
2. **The NGSS text** (`standards-ai/ngss.json`): all 208 performance expectations with their
   clarification statements, assessment boundaries, practices, core ideas and crosscutting
   concepts. For each question the server finds the matching standards and gives the model
   that text.
3. The model's own general science knowledge and common teaching ideas fill the gaps. It is
   told never to make up codes, quotes, studies or links.

### How the NGSS part is checked

Anything the answer says the NGSS says must carry that standard's code, like `[MS-LS1-2]`.
Before an answer goes out, every sentence with a code is checked against the standard it cites:

- quotes must appear word for word;
- assessment boundaries may be quoted, or put in plain words only if nearly every word comes
  from the boundary itself;
- its science words must actually be in that standard. If not, a sentence that claims to be
  the NGSS is cut, and a plain science sentence keeps its words but loses the code;
- a grade that doesn't match the standard ("middle school" on a 4th-grade standard, or
  "7th grade" where the NGSS says middle school) is corrected;
- a quote of NGSS text with no code gets the right code added.

The page hides the codes inside the answer, so it reads like normal conversation. Under the
answer, **Find it in the NGSS** opens the standard it used at the exact spot where the topic
appears (for mitochondria, the clarification statement of MS-LS1-2), with the word highlighted,
the whole standard one tap away, and a link to nextgenscience.org.

The prompt also tells it, when a teacher plans something on plant cells, that it may mention
the WRA STEM Kits plant cell model in one sentence. To change that, edit the last line of
`SYSTEM` in `src/index.js` and deploy again.

## Keeping the standards text current

The NGSS were published in 2013, and nextgenscience.org hosts the official text.
To refresh the copy (for example, if the site posts corrections):

```bash
bash src/ngss-pipeline/crawl_ngss.sh OUT_DIR
```

```bash
python3 src/ngss-pipeline/build_ngss.py OUT_DIR standards-ai/ngss.json YYYY-MM-DD
```

```bash
python3 src/ngss-pipeline/check_complete.py standards-ai/ngss.json
```

The last command must report `missing: none`. The site's search listing has left
out a few standards before (K-PS3-1, K-PS3-2, HS-ESS2-1, HS-ESS2-3); fetch any it
names directly from `https://www.nextgenscience.org/pe/<code>-...` and build again.
Then commit, push, and run `npx wrangler deploy` so the server has the same text.

## Upkeep

Cloudflare retires older models now and then. If answers stop for days at a time,
open the Workers AI model list in the dashboard, pick a current text model, put
its name in `wrangler.jsonc` under `MODEL`, and deploy again.
