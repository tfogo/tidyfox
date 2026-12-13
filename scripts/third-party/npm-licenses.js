#!/usr/bin/env node
/**
 * Format license-checker-rseidelsohn JSON output as the npm section of THIRD_PARTY_LICENSES.md.
 *
 * Usage:
 *   node scripts/third-party/npm-licenses.js <label>=<license-checker.json> [<label>=<file> ...] > npm.md
 *
 * Each input is the output of `license-checker-rseidelsohn --production --json` for one
 * package (e.g. app=root, website=website/). Packages used by several inputs are listed once.
 * License texts are read from the files named LICENSE*, LICENCE*, COPYING* or NOTICE* in each
 * package directory. Called by scripts/generate-third-party-licenses.sh. No dependencies.
 */

import fs from 'fs';
import path from 'path';

const LICENSE_FILE = /^(licen[cs]e|copying|notice)/i;

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

function licenseTexts(info) {
  let files = [];
  if (info.path && fs.existsSync(info.path)) {
    files = fs
      .readdirSync(info.path)
      .filter((name) => LICENSE_FILE.test(name))
      .sort()
      .map((name) => path.join(info.path, name))
      .filter((file) => fs.statSync(file).isFile());
  }
  if (files.length === 0 && info.licenseFile && LICENSE_FILE.test(path.basename(info.licenseFile))) {
    files = [info.licenseFile];
  }
  return files.map((file) => ({
    name: path.basename(file),
    text: fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n').trim(),
  }));
}

function splitNameVersion(id) {
  const at = id.lastIndexOf('@');
  return at > 0 ? [id.slice(0, at), id.slice(at + 1)] : [id, ''];
}

function main() {
  const inputs = process.argv.slice(2);
  if (inputs.length === 0) {
    fail('Usage: node scripts/third-party/npm-licenses.js <label>=<license-checker.json> [...]');
  }

  const packages = new Map();
  for (const input of inputs) {
    const eq = input.indexOf('=');
    if (eq <= 0) fail(`Expected <label>=<file>, got ${input}`);
    const label = input.slice(0, eq);
    const data = JSON.parse(fs.readFileSync(input.slice(eq + 1), 'utf8'));
    for (const [id, info] of Object.entries(data)) {
      const existing = packages.get(id);
      if (existing) {
        if (!existing.usedBy.includes(label)) existing.usedBy.push(label);
      } else {
        packages.set(id, { info, usedBy: [label] });
      }
    }
  }

  const out = [
    '## npm packages',
    '',
    `The app's user interface (\`app\`) and the tidyfox.app website (\`website\`) include these npm packages (production dependencies only).`,
    '',
  ];

  const ids = [...packages.keys()].sort((a, b) => a.localeCompare(b));
  for (const id of ids) {
    const { info, usedBy } = packages.get(id);
    const [name, version] = splitNameVersion(id);
    const licenses = Array.isArray(info.licenses) ? info.licenses.join(', ') : info.licenses || 'UNKNOWN';
    out.push(`### ${name} ${version}`.trim(), '');
    out.push(`- License: ${licenses}`);
    out.push(`- Used by: ${usedBy.join(', ')}`);
    out.push(`- Source: ${info.repository || `https://www.npmjs.com/package/${name}`}`);
    out.push('');

    const texts = licenseTexts(info);
    if (texts.length === 0) {
      out.push('This package does not include a license file; see its source repository.', '');
    }
    for (const { name: file, text } of texts) {
      if (texts.length > 1) out.push(`${file}:`, '');
      out.push('````text', text, '````', '');
    }
  }

  process.stdout.write(`${out.join('\n')}\n`);
}

main();
