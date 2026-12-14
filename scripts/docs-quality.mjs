import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const checkOnly = process.argv.includes('--check');
const files = ['README.md', 'CREDITS.md', 'CONTRIBUTING.md', 'admin/README.md'];
const formatting = [];
const brokenLinks = [];

for (const file of files) {
  const absolute = path.join(root, file);
  if (!fs.existsSync(absolute)) continue;
  const original = fs.readFileSync(absolute, 'utf8');
  const fixed = original.replace(/[ \t]+$/gm, '').replace(/\n{3,}/g, '\n\n').replace(/([^\n])$/, '$1\n');
  if (fixed !== original) {
    formatting.push(file);
    if (!checkOnly) fs.writeFileSync(absolute, fixed);
  }
  const content = checkOnly ? original : fixed;
  for (const match of content.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
    const target = match[1].split('#')[0].trim();
    if (!target || /^(https?:|mailto:|data:)/i.test(target)) continue;
    if (!fs.existsSync(path.resolve(path.dirname(absolute), target))) brokenLinks.push(`${file}: ${target}`);
  }
}

if (formatting.length) console.log(`${checkOnly ? 'Formatting needed' : 'Formatting fixed'}: ${formatting.join(', ')}`);
if (brokenLinks.length) console.error(`Broken local links:\n${brokenLinks.join('\n')}`);
if (checkOnly && (formatting.length || brokenLinks.length)) process.exitCode = 1;
if (!formatting.length && !brokenLinks.length) console.log('Documentation checks passed.');
