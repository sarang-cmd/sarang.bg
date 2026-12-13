// Build every derived artifact from data/images.json and the two image folders.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const p = (...a) => path.join(root, ...a);
const manifest = JSON.parse(fs.readFileSync(p('data/images.json'), 'utf8'));
const { repo, images } = manifest;
const IMG = /\.(jpe?g|png|webp|avif)$/i;
const encodePath = (rel) => rel.split('/').map(encodeURIComponent).join('/');
const raw = (rel) => `https://raw.githubusercontent.com/${repo.owner}/${repo.name}/${repo.branch}/${encodePath(rel)}`;
const pagesUrl = `https://${repo.owner}.github.io/${repo.name}/`;
const repoUrl = `https://github.com/${repo.owner}/${repo.name}`;

let sharp = null;
try {
  sharp = (await import('sharp')).default;
} catch {
  console.log('sharp not installed: thumbnails skipped, full images used.');
}

function index(dir) {
  const d = p(dir);
  const map = new Map();
  if (!fs.existsSync(d)) return map;
  for (const f of fs.readdirSync(d)) {
    if (IMG.test(f)) map.set(path.parse(f).name.toLowerCase(), f);
  }
  return map;
}

const origIdx = index('originals');
const altIdx = index('altered');
fs.mkdirSync(p('thumbs'), { recursive: true });

async function thumb(dir, file, id, kind) {
  const rel = `${dir}/${file}`;
  if (!sharp) return rel;
  const out = `thumbs/${id}-${kind}.webp`;
  const src = p(rel);
  const dst = p(out);
  if (!fs.existsSync(dst) || fs.statSync(dst).mtimeMs < fs.statSync(src).mtimeMs) {
    await sharp(src)
      .resize({ width: 960, height: 540, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(dst);
  }
  return out;
}

const entry = async (dir, file, id, kind) => file ? ({
  file,
  path: `${dir}/${file}`,
  raw: raw(`${dir}/${file}`),
  thumb: await thumb(dir, file, id, kind),
}) : null;
const digest = (file) => crypto.createHash('sha256').update(fs.readFileSync(p(file))).digest('hex');

const out = [];
const missing = [];
for (const im of images) {
  const key = im.id.toLowerCase();
  const originalFile = origIdx.get(key);
  const alteredFile = altIdx.get(key);
  const o = await entry('originals', originalFile, im.id, 'original');
  const a = await entry('altered', alteredFile, im.id, 'altered');
  if (!a) {
    missing.push(`${im.id}: no file named "${im.id}.*" in altered/`);
    continue;
  }
  if (!o) missing.push(`${im.id}: no original in originals/ (shown without one)`);
  const identical = Boolean(o && digest(o.path) === digest(a.path));
  out.push({
    ...im,
    original: o,
    altered: a,
    identical,
    editLabel: identical ? 'Unmodified copy' : 'AI-expanded',
    promptStatus: im.prompts?.length ? 'recorded' : identical ? 'unmodified' : 'not-recorded',
  });
}

const known = new Set(images.map((i) => i.id.toLowerCase()));
const strays = [...origIdx.keys(), ...altIdx.keys()].filter((k) => !known.has(k));
const expectedThumbs = new Set(out.flatMap((i) => [i.original?.thumb, i.altered.thumb]).filter((x) => x?.startsWith('thumbs/')));
for (const file of fs.readdirSync(p('thumbs'))) {
  if (file.endsWith('.webp') && !expectedThumbs.has(`thumbs/${file}`)) fs.rmSync(p('thumbs', file));
}

fs.mkdirSync(p('src/data'), { recursive: true });
fs.writeFileSync(p('src/data/images.generated.json'), JSON.stringify({ repo, pagesUrl, repoUrl, images: out }, null, 2));

// Vite serves these generated copies; the source folders remain the canonical assets.
for (const d of ['originals', 'altered', 'thumbs', 'links', 'prompts']) {
  fs.rmSync(p('public', d), { recursive: true, force: true });
  fs.cpSync(p(d), p('public', d), { recursive: true });
}

// One URL per line, ready to paste into a background manager or a GitHub Gist.
fs.mkdirSync(p('links'), { recursive: true });
fs.writeFileSync(p('links/altered.txt'), out.map((i) => i.altered.raw).join('\n') + '\n');
fs.writeFileSync(p('links/originals.txt'), out.filter((i) => i.original).map((i) => i.original.raw).join('\n') + '\n');
// Refresh the public copies after writing the lists.
fs.rmSync(p('public/links'), { recursive: true, force: true });
fs.cpSync(p('links'), p('public/links'), { recursive: true });

const prompts = [
  '# Prompts', '',
  'The image-specific prompts below were transcribed from the supplied ChatGPT prompt excerpt. They were sent to ChatGPT image editing in the order shown; wording and typos are preserved.', '',
  'The excerpt covers 8 of the 20 images. For the other images, no prompt is invented here. Seven supplied “altered” files are byte-for-byte copies of their originals and are marked as unmodified copies. The two cloned repositories contained no full chat transcript or unused chat-only image files, so only the 20 supplied image pairs are included.', '',
  'To make a widescreen version of any picture, use the [general wallpaper prompt](prompts/general-wallpaper-prompt.md). The earlier, simpler version is in [basic-outpaint-prompt.md](prompts/basic-outpaint-prompt.md).', '',
];
for (const im of out) {
  prompts.push(`## ${im.title}`, '', `File id: \`${im.id}\``, '', `Original filename: \`${im.originalFilename}\``, `Altered filename: \`${im.alteredFilename}\``, '');
  if (im.prompts?.length) im.prompts.forEach((t, n) => prompts.push(`${n + 1}. ${t}`));
  else prompts.push(`_${im.promptNote || 'No image-specific prompt was included in the supplied transcript excerpt.'}_`);
  if (im.prompts?.length && im.promptNote) prompts.push('', im.promptNote);
  if (im.identical) prompts.push('', '**File check:** the supplied altered file is byte-for-byte identical to the original.');
  prompts.push('');
}
fs.writeFileSync(p('PROMPTS.md'), prompts.join('\n'));

const credits = [
  '# Credits', '',
  'Source links and rights notes for the original, unmodified files. The altered files are AI edits or supplied copies of these sources; the project does not claim ownership of the originals.', '',
  'NASA media is generally not protected by copyright, but NASA does not endorse this project. See the [NASA media usage guidelines](https://www.nasa.gov/nasa-brand-center/images-and-media/). Unsplash and Unsplash+ items have their own license terms; follow the linked source page and the [Unsplash License](https://unsplash.com/license) or Unsplash+ terms as applicable.', '',
  '**Source research status:** 17 entries have verified source pages. The 3 entries marked “Source not fully identified” have a direct Unsplash+ file link, but their public photo page or contributor could not be confirmed. Please replace those notes if you have the missing credits.', '',
];
for (const im of out) {
  const c = im.credit;
  credits.push(`## ${im.title}`, '', `File id: \`${im.id}\``, `Original filename: \`${im.originalFilename}\``, '');
  credits.push(`Status: ${c.status === 'found' ? 'Source found' : 'Source not fully identified'}`);
  if (c.author) credits.push(`- Photographer / creator: ${c.author}${c.org && c.org !== c.author ? ` (${c.org})` : ''}`);
  if (c.uploader) credits.push(`- Unsplash uploader: ${c.uploader}`);
  if (c.catalogId) credits.push(`- Catalog / mission id: ${c.catalogId}`);
  if (c.date) credits.push(`- Date: ${c.date}`);
  if (c.license) credits.push(`- Rights: ${c.license}`);
  (c.sources || []).forEach((s) => credits.push(`- Source: [${s.label}](${s.url})`));
  if (c.note) credits.push(`- Note: ${c.note}`);
  credits.push('');
}
fs.writeFileSync(p('CREDITS.md'), credits.join('\n'));

// Keep the README preview small; the linked Pages gallery has full-size comparisons.
const readmePath = p('README.md');
if (fs.existsSync(readmePath)) {
  let readme = fs.readFileSync(readmePath, 'utf8');
  let grid;
  if (!out.length) {
    grid = '_No images yet. Add files to `originals/` and `altered/`, then run `npm run sync`._';
  } else {
    const cells = out.map((i) => `<td align="center" width="25%"><a href="${pagesUrl}#${i.id}"><img src="${i.altered.thumb}" width="220" alt="${i.title}"></a><br><sub>${i.shortTitle || i.title}</sub></td>`);
    const rows = [];
    for (let n = 0; n < cells.length; n += 4) rows.push(`<tr>${cells.slice(n, n + 4).join('')}</tr>`);
    grid = `<table>\n${rows.join('\n')}\n</table>`;
  }
  readme = readme.replace(/<!-- GRID:START -->[\s\S]*<!-- GRID:END -->/, `<!-- GRID:START -->\n${grid}\n<!-- GRID:END -->`);
  fs.writeFileSync(readmePath, readme);
}

console.log(`sync: ${out.length} of ${images.length} images ready (${out.filter((i) => !i.identical).length} AI-expanded, ${out.filter((i) => i.identical).length} unmodified copies).`);
missing.forEach((m) => console.log('  note:', m));
strays.forEach((s) => console.log(`  note: "${s}" is in a folder but not in data/images.json`));
