#!/usr/bin/env node
/**
 * Extract one version's release notes from CHANGELOG.md.
 *
 * Usage:
 *   node scripts/release-notes.js <version> --md <out.md> [--changelog <path>]
 *
 * Finds the heading "## [<version>]" (also "## [v<version>]", "## <version>", "## v<version>"),
 * optionally followed by " - <date or text>", and takes everything up to the next "## "
 * heading. Exits 1 if the entry is missing or empty.
 *
 * --md writes the entry's Markdown as-is (the GitHub Release body).
 *
 * No dependencies.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_CHANGELOG = path.join(__dirname, '..', 'CHANGELOG.md');
const USAGE =
  'Usage: node scripts/release-notes.js <version> --md <out.md> [--changelog <path>]';

function fail(message) {
  console.error(`Error: ${message}`);
  process.exit(1);
}

function parseArgs(argv) {
  const args = { version: undefined, md: undefined, changelog: DEFAULT_CHANGELOG };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--md' || arg === '--changelog') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) fail(`${arg} needs a value\n${USAGE}`);
      args[arg.slice(2)] = value;
      i++;
    } else if (arg.startsWith('--')) {
      fail(`Unknown option ${arg}\n${USAGE}`);
    } else if (args.version === undefined) {
      args.version = arg;
    } else {
      fail(`Unexpected argument ${arg}\n${USAGE}`);
    }
  }
  if (!args.version) fail(`Missing version\n${USAGE}`);
  if (!args.md) fail(`Missing --md\n${USAGE}`);
  return args;
}

function escapeRegExp(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractSection(changelog, version) {
  const text = changelog.replace(/\r\n/g, '\n');
  // Trailing text must start with a space or tab: "\s" would also match the newline and
  // swallow the entry's first line when the heading has nothing after the version.
  const v = escapeRegExp(version);
  const heading = new RegExp(`^## (?:\\[v?${v}\\]|v?${v})(?:[ \\t].*)?$`, 'm');
  const match = heading.exec(text);
  if (!match) return null;
  const rest = text.slice(match.index + match[0].length);
  const next = /^## /m.exec(rest);
  return (next ? rest.slice(0, next.index) : rest).trim();
}

function main() {
  const args = parseArgs(process.argv.slice(2));

  let changelog;
  try {
    changelog = fs.readFileSync(args.changelog, 'utf8');
  } catch (err) {
    fail(`Cannot read ${args.changelog}: ${err.message}`);
  }

  const section = extractSection(changelog, args.version);
  if (section === null) fail(`No "## [${args.version}]" entry in ${args.changelog}`);
  if (section === '') fail(`The "## [${args.version}]" entry in ${args.changelog} is empty`);

  fs.writeFileSync(args.md, `${section}\n`);
  console.log(`Wrote ${args.md}`);
}

main();
