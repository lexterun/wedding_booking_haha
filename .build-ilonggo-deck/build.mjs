import fs from 'node:fs/promises';
import path from 'node:path';
import { Presentation, PresentationFile } from 'file:///C:/Program%20Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1119-907-0_26.1119.907.0_x64__3k8sg7r9htsxt/dependencies/node/node_modules/@oai/artifact-tool/dist/artifact_tool.mjs';

const OUT = path.resolve('.output');
const BUILD = path.resolve('.build-ilonggo-deck');
await fs.mkdir(OUT, { recursive: true });
await fs.mkdir(BUILD, { recursive: true });

const ppt = Presentation.create({ slideSize: { width: 1280, height: 720 } });
const C = { ink: '#172C3A', muted: '#53636D', paper: '#F6F2E9', white: '#FFFFFF', rust: '#B65D3D', gold: '#D7A94B', green: '#55796D', pale: '#E6E0D3', blue: '#56798A' };
const sources = {
  people: 'National Commission for Culture and the Arts, “Peoples of the Philippines: Ilongot” https://ncca.gov.ph/about-culture-and-arts/culture-profile/glimpses-peoples-of-the-philippines/ilongot/',
  list: 'National Commission for Culture and the Arts, “Ethno-Linguistic Groups Listings” https://ncca.gov.ph/about-culture-and-arts/culture-profile/glimpses-peoples-of-the-philippines/ethno-linguistic-groups-listings/',
  hilig: 'National Commission for Culture and the Arts, “Hiligaynon Literature” https://ncca.gov.ph/about-ncca-3/subcommissions/subcommission-on-the-arts-sca/literary-arts/hiligaynon-literature/',
  iloc: 'National Commission for Culture and the Arts, “Peoples of the Philippines: Ilocano” https://ncca.gov.ph/about-culture-and-arts/culture-profile/glimpses-peoples-of-the-philippines/ilocano/',
  lit: 'National Commission for Culture and the Arts, “Kurditan Samtoy: The Literature of a Manly Race” https://ncca.gov.ph/about-ncca-3/subcommissions/subcommission-on-the-arts-sca/literary-arts/kurditan-samtoy-the-literature-of-a-manly-race/',
  community: 'National Commission for the Culture and the Arts, “Ilocano Lowland Cultural Community” https://ncca.gov.ph/about-ncca-3/subcommissions/subcommission-on-cultural-communities-and-traditional-arts-sccta/northern-cultural-communities/ilocano-lowland-cultural-community/',
  bugkalot: 'University of the Philippines Diliman Department of Linguistics, “Developing a Community-Led Documentation Project for Bugkalot” https://linguistics.upd.edu.ph/news/developing-a-community-based-documentation-project-for-bugkalot-phase-i/'
};

function shape(slide, x, y, w, h, fill = 'none', geometry = 'textbox') {
  return slide.shapes.add({ geometry, position: { left: x, top: y, width: w, height: h }, fill, line: { style: 'solid', fill: 'none', width: 0 } });
}
function text(slide, content, x, y, w, h, style = {}) {
  const s = shape(slide, x, y, w, h);
  s.text = content;
  s.text.style = { fontFamily: 'Aptos', fontSize: '20pt', color: C.ink, verticalAlignment: 'middle', wrap: true, ...style };
  return s;
}
function base(title, num, accent = C.rust) {
  const s = ppt.slides.add();
  s.background.fill = C.paper;
  shape(s, 0, 0, 18, 720, accent, 'rect');
  text(s, title, 70, 45, 1130, 62, { fontSize: '32pt', bold: true, color: C.ink });
  shape(s, 70, 122, 82, 5, accent, 'rect');
  text(s, String(num).padStart(2, '0'), 1160, 663, 55, 28, { fontSize: '12pt', color: C.muted, alignment: 'right' });
  return s;
}
function bodyBlock(slide, heading, body, x, y, w, h, accent, opts = {}) {
  text(slide, heading, x, y, w, 38, { fontSize: '18pt', bold: true, color: accent });
  text(slide, body, x, y + 45, w, h - 45, { fontSize: opts.fontSize ?? '20pt', color: C.ink, verticalAlignment: 'top', lineSpacing: 1.15 });
}

// 1 — cover
{
  const s = ppt.slides.add();
  s.background.fill = C.ink;
  shape(s, 0, 0, 18, 720, C.gold, 'rect');
  shape(s, 860, 0, 420, 720, '#203B4B', 'rect');
  text(s, 'PEOPLES &\nLANGUAGES', 82, 84, 710, 50, { fontSize: '15pt', bold: true, color: C.gold, verticalAlignment: 'top' });
  text(s, 'Ilonggo, Ilongot\nand Ilocano', 78, 190, 790, 210, { fontSize: '48pt', bold: true, color: C.white, verticalAlignment: 'middle' });
  text(s, 'Three communities of the Philippines', 84, 438, 700, 52, { fontSize: '23pt', color: '#DBE3E5' });
  text(s, 'A short introduction to language, place and cultural identity', 84, 520, 700, 70, { fontSize: '17pt', color: '#BBC9CE' });
  text(s, 'PHILIPPINES', 920, 300, 290, 52, { fontSize: '22pt', bold: true, color: C.gold, alignment: 'center' });
  text(s, 'Visayas  •  Northern Luzon', 905, 360, 320, 60, { fontSize: '16pt', color: C.white, alignment: 'center' });
  s.speakerNotes.text = [sources.list, sources.hilig, sources.people, sources.iloc];
}
// 2 — key distinction
{
  const s = base('Three names, three identities', 2, C.gold);
  text(s, 'These names are easy to mix up, but they do not mean the same thing.', 72, 153, 1090, 63, { fontSize: '23pt', color: C.muted });
  bodyBlock(s, 'Ilonggo', 'Commonly used for people from Iloilo and for Hiligaynon speakers. Hiligaynon is the language name.', 74, 254, 340, 240, C.rust, { fontSize: '19pt' });
  bodyBlock(s, 'Ilongot', 'A name used for the Bugkalot Indigenous people of northern Luzon. This is a different community from the Ilonggo.', 470, 254, 340, 240, C.green, { fontSize: '19pt' });
  bodyBlock(s, 'Ilocano', 'An ethnolinguistic people and language community strongly associated with the Ilocos region of northwestern Luzon.', 867, 254, 340, 240, C.blue, { fontSize: '19pt' });
  text(s, 'People, languages and regional labels can overlap—but they are not interchangeable.', 73, 555, 1110, 54, { fontSize: '20pt', bold: true, color: C.ink });
  s.speakerNotes.text = [sources.list, sources.people, sources.iloc];
}
// 3 — Ilonggo
{
  const s = base('Ilonggo and Hiligaynon', 3, C.rust);
  text(s, 'Western Visayas • especially Iloilo, Panay and nearby areas', 72, 150, 1090, 48, { fontSize: '20pt', color: C.muted });
  shape(s, 72, 229, 510, 350, '#E9DED2', 'rect');
  text(s, 'Hiligaynon', 110, 268, 430, 57, { fontSize: '31pt', bold: true, color: C.rust });
  text(s, 'A living regional language with a strong tradition of oral and written literature.', 110, 350, 420, 170, { fontSize: '23pt', color: C.ink, verticalAlignment: 'top' });
  bodyBlock(s, 'Stories and forms', 'Folk riddles and proverbs; lullabies and songs; poems called binalaybay; and well-known Panay epics such as Hinilawod.', 650, 244, 540, 205, C.rust, { fontSize: '20pt' });
  bodyBlock(s, 'A useful note', 'Kinaray-a and Aklanon are distinct languages in the same broader region. Not everyone in Western Visayas speaks Hiligaynon.', 650, 464, 540, 170, C.green, { fontSize: '19pt' });
  s.speakerNotes.text = [sources.hilig, sources.list];
}
// 4 — Ilongot/Bugkalot
{
  const s = base('Ilongot / Bugkalot', 4, C.green);
  text(s, 'An Indigenous people of the southern Sierra Madre–Caraballo highlands in northern Luzon', 72, 150, 1090, 70, { fontSize: '21pt', color: C.muted });
  bodyBlock(s, 'Place', 'Communities have historical ties to areas in and around today’s Nueva Vizcaya and Quirino, with related communities across a wider area.', 78, 272, 330, 280, C.green, { fontSize: '20pt' });
  bodyBlock(s, 'Language', 'Bugkalot (also called Eg̓ongot/Ilongot in some sources) is the community’s language. It is documented in Nueva Vizcaya, Quirino, Aurora and Nueva Ecija.', 473, 272, 330, 280, C.rust, { fontSize: '19pt' });
  bodyBlock(s, 'Respectful context', 'Names and identities can vary by community. Older descriptions may use outdated or biased language, so read them critically and include Bugkalot voices.', 868, 272, 330, 280, C.blue, { fontSize: '19pt' });
  text(s, 'Ilongot is not another spelling for Ilonggo.', 78, 596, 1060, 40, { fontSize: '22pt', bold: true, color: C.ink });
  s.speakerNotes.text = [sources.people, sources.list, sources.bugkalot];
}
// 5 — Ilocano
{
  const s = base('Ilocano', 5, C.blue);
  text(s, 'A major language community of northwestern Luzon', 72, 150, 1085, 50, { fontSize: '21pt', color: C.muted });
  bodyBlock(s, 'Language and place', 'Ilocano (also called Iloko) is associated with the Ilocos region. Ilocano speakers also live in many other parts of the Philippines.', 78, 258, 510, 245, C.blue, { fontSize: '21pt' });
  bodyBlock(s, 'Literature', 'Biag ni Lam-ang is a celebrated Ilocano epic. Dallot is a traditional sung or spoken exchange known for wit and poetic language.', 682, 258, 510, 245, C.rust, { fontSize: '21pt' });
  shape(s, 78, 552, 1110, 70, '#E2E8E7', 'rect');
  text(s, 'Regional identity is diverse: one language does not describe every person or tradition in Northern Luzon.', 98, 563, 1065, 50, { fontSize: '19pt', color: C.ink, alignment: 'center' });
  s.speakerNotes.text = [sources.iloc, sources.lit, sources.community];
}
// 6 — comparison
{
  const s = base('At a glance', 6, C.gold);
  const cols = [72, 352, 632, 912];
  const widths = [260, 260, 260, 280];
  const headers = ['Community', 'Language', 'Main regional association', 'Cultural example'];
  headers.forEach((h, i) => text(s, h, cols[i], 163, widths[i], 54, { fontSize: '16pt', bold: true, color: i === 0 ? C.rust : C.ink, verticalAlignment: 'bottom' }));
  shape(s, 72, 220, 1120, 3, C.ink, 'rect');
  const rows = [
    ['Ilonggo', 'Hiligaynon', 'Iloilo, Panay, Western Visayas', 'Hinilawod; binalaybay'],
    ['Ilongot / Bugkalot', 'Bugkalot', 'Nueva Vizcaya, Quirino and nearby northern Luzon areas', 'Community-specific Indigenous traditions'],
    ['Ilocano', 'Ilocano / Iloko', 'Ilocos and wider Northern Luzon', 'Biag ni Lam-ang; dallot']
  ];
  rows.forEach((row, r) => {
    const y = 240 + r * 112;
    if (r % 2 === 0) shape(s, 72, y, 1120, 102, '#ECE7DD', 'rect');
    row.forEach((v, i) => text(s, v, cols[i], y + 8, widths[i], 86, { fontSize: i === 0 ? '18pt' : '16pt', bold: i === 0, color: C.ink, verticalAlignment: 'middle' }));
  });
  text(s, 'These are broad introductions; language use and identity vary among individuals and communities.', 74, 600, 1090, 42, { fontSize: '17pt', color: C.muted });
  s.speakerNotes.text = [sources.list, sources.people, sources.hilig, sources.iloc, sources.lit];
}
// 7 — takeaway
{
  const s = base('What to remember', 7, C.rust);
  text(s, 'Names matter.', 75, 174, 650, 70, { fontSize: '40pt', bold: true, color: C.rust });
  text(s, 'Ilonggo, Ilongot and Ilocano refer to different communities and language identities.', 75, 270, 1040, 95, { fontSize: '27pt', color: C.ink });
  shape(s, 75, 404, 8, 152, C.gold, 'rect');
  text(s, 'Learn the community’s preferred name. Treat each culture as living and diverse, not as a single list of traits.', 110, 416, 1020, 125, { fontSize: '22pt', color: C.muted });
  text(s, 'Questions?', 76, 594, 350, 48, { fontSize: '21pt', bold: true, color: C.ink });
}
// 8 — references
{
  const s = base('Sources', 8, C.gold);
  const refs = [
    'NCCA — Hiligaynon Literature\nncca.gov.ph/about-ncca-3/subcommissions/subcommission-on-the-arts-sca/literary-arts/hiligaynon-literature/',
    'UP Diliman Department of Linguistics — Bugkalot language documentation\nlinguistics.upd.edu.ph/news/developing-a-community-based-documentation-project-for-bugkalot-phase-i/',
    'NCCA — Peoples of the Philippines: Ilongot\nncca.gov.ph/about-culture-and-arts/culture-profile/glimpses-peoples-of-the-philippines/ilongot/',
    'NCCA — Peoples of the Philippines: Ilocano\nncca.gov.ph/about-culture-and-arts/culture-profile/glimpses-peoples-of-the-philippines/ilocano/',
    'NCCA — Kurditan Samtoy: The Literature of a Manly Race\nncca.gov.ph/about-ncca-3/subcommissions/subcommission-on-the-arts-sca/literary-arts/kurditan-samtoy-the-literature-of-a-manly-race/'
  ];
  let y = 151;
  refs.forEach((ref, i) => {
    text(s, ref, 75, y, 1110, 76, { fontSize: '15pt', color: C.ink, verticalAlignment: 'top' });
    y += 97;
  });
  text(s, 'Sources checked for this introductory overview. Some NCCA profiles include older material; historical descriptions are presented cautiously.', 75, 640, 1050, 34, { fontSize: '12pt', color: C.muted });
  s.speakerNotes.text = Object.values(sources);
}

for (let i = 0; i < ppt.slides.items.length; i++) {
  const slide = ppt.slides.items[i];
  const png = await ppt.export({ slide, format: 'png', scale: 1 });
  await fs.writeFile(path.join(BUILD, `slide-${String(i + 1).padStart(2, '0')}.png`), new Uint8Array(await png.arrayBuffer()));
}
const draft = path.join(BUILD, 'draft.pptx');
await (await PresentationFile.exportPptx(ppt)).save(draft);
console.log(JSON.stringify({ draft, slides: ppt.slides.items.length, previews: BUILD }));
