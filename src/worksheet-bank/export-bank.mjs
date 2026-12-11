// Writes docs/question-bank.md: every question the worksheet generator can use, read straight
// from cell-kit-generator/index.html so the listing always matches the live generator.
// Run from the repository root:  node src/worksheet-bank/export-bank.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';

const page = readFileSync('cell-kit-generator/index.html', 'utf8');
const start = page.indexOf('const PARTS = ');
const end = page.indexOf('/* ===================== GENERATOR');
if (start < 0 || end < 0) throw new Error('Question bank not found in cell-kit-generator/index.html');
const box = {};
vm.runInNewContext(page.slice(start, end).replace(/^const /gm, 'var '), box);
const { PARTS, LABEL, MATCH, TEAM, MC, WRITE } = box;

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const title = (t) => (/[?!.]$/.test(t) ? t : t + '.');
const plain = (s) => s.replace(/<u>(.*?)<\/u>/g, '_$1_').replace(/<[^>]+>/g, '');
const mcCount = Object.values(MC).reduce((n, m) => n + m.qs.length, 0);
const total = LABEL.length + MATCH.length + TEAM.length + mcCount + WRITE.length;
const o = [];

o.push('# The worksheet question bank', '');
o.push(`Every question the [worksheet generator](https://wrastem.com/cell-kit-generator/) can put on a worksheet: **${total}** in all. ` +
  'Nothing is written on the spot by an AI. A worksheet is a different mix of these, chosen by its version number ' +
  '(see [how worksheets are made](worksheet-generator.md)).', '');
o.push('This file is made from the generator\'s own code by `node src/worksheet-bank/export-bank.mjs`, so it always matches the live generator.', '');

o.push(`## Section 1: Label the plant cell (${LABEL.length} versions)`, '');
o.push('Two drawings of the kit (A and B), rendered from its 3D model, each with arrows to the five parts. A version uses one drawing in one of three ways:', '');
o.push('| # | Drawing | What students do |', '|---|---|---|');
const how = { names: 'Write the name of each numbered part (word bank given)', letters: "Write each part's letter next to its name", jobs: 'Read each job and write the number of the part that does it' };
LABEL.forEach((l, i) => o.push(`| ${i + 1} | ${/_A_|A\b/.test(l.img) ? 'A' : 'B'} | ${how[l.type] || l.type} |`));
o.push('');

o.push(`## Section 2: Match each part (${MATCH.length} versions)`, '');
MATCH.forEach((m, i) => {
  o.push(`**${i + 1}. ${title(m.title)}** ${m.sub}`, '', '| Part | Answer |', '|---|---|');
  PARTS.forEach((p) => o.push(`| ${cap(p)} | ${m.pairs[p]} |`));
  o.push('');
});

o.push(`## Section 3: How the parts work together (${TEAM.length} versions)`, '');
TEAM.forEach((t, i) => {
  o.push(`**${i + 1}. ${title(t.title)}** ${t.sub}`, '');
  if (t.type === 'fill') t.items.forEach((it) => o.push(`- ${it[0]} ____ ${it[2]} _(answer: ${it[1]})_`));
  else if (t.type === 'tf') t.items.forEach((it) => o.push(`- ${it[0]} _(${it[1] ? 'True' : 'False'})_`));
  else if (t.type === 'order') t.items.forEach((it, j) => o.push(`${j + 1}. ${it}`));
  else if (t.type === 'odd') t.items.forEach((it) => o.push(`- ${it[0].join(', ')} _(odd one out: ${it[1]}. ${it[2]})_`));
  else if (t.type === 'yn') t.items.forEach((it) => o.push(`- ${it[0]} _(${it[2]})_`));
  else if (t.type === 'path') o.push('Correct order: ' + t.items.join(' → '));
  else if (t.type === 'fix') t.items.forEach((it) => o.push(`- ${plain(it[0])} _(right part: ${it[1]})_`));
  o.push('');
});

o.push(`## Section 5: Circle the best answer (${Object.keys(MC).length} types, ${mcCount} questions)`, '');
o.push('A version picks one type, then 3 of its questions. The choices are shuffled on the sheet; here the right answer is in **bold** and listed first.', '');
for (const k in MC) {
  const m = MC[k];
  o.push(`**${m.title}** (${m.qs.length} questions)`, '');
  m.qs.forEach((q) => o.push(`- ${q.s} **${q.a}** / ${q.w.join(' / ')}`));
  o.push('');
}

o.push(`## Sections 4 and 6: Think and write (${WRITE.length} questions)`, '');
o.push('A version picks two different questions. Each has a sentence starter for students and a sample answer for the key.', '');
WRITE.forEach((w, i) => o.push(`${i + 1}. **${w.q}**  `, `   Starter: _${w.st}_  `, `   Sample answer: ${w.key}`, ''));

writeFileSync('docs/question-bank.md', o.join('\n'));
console.log(`docs/question-bank.md: ${total} questions`);
