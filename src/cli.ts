#!/usr/bin/env -S node --experimental-strip-types
import { readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { parseJsonl, summarize } from './stats.ts';
import { renderCard } from './card.ts';

interface CliOptions {
  source: string;
  out: string;
  name: string;
  top: number;
}

function usage(): string {
  return [
    'Usage: dcard <file-or-url> --out CARD.md [--name NAME] [--top N]',
    '',
    'Options:',
    '  --out PATH   Markdown output path (required)',
    '  --name NAME  Card title (default: source basename)',
    '  --top N      Label rows to show (default: 10)',
    '  --help       Show this text',
  ].join('\n');
}

function parseArgs(argv: string[]): CliOptions | null {
  let source = '';
  let out = '';
  let name = '';
  let top = 10;
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') return null;
    if (arg === '--out') {
      out = argv[index + 1] ?? '';
      index += 1;
    } else if (arg === '--name') {
      name = argv[index + 1] ?? '';
      index += 1;
    } else if (arg === '--top') {
      const value = Number.parseInt(argv[index + 1] ?? '', 10);
      top = Number.isFinite(value) && value > 0 ? value : 10;
      index += 1;
    } else if (arg.startsWith('--')) {
      throw new Error(`unknown flag: ${arg}`);
    } else if (source.length === 0) {
      source = arg;
    } else {
      throw new Error(`unexpected argument: ${arg}`);
    }
  }
  if (source.length === 0) throw new Error('missing JSONL source');
  if (out.length === 0) throw new Error('missing --out path');
  const base = basename(source);
  const fallbackName = base.endsWith('.jsonl') ? base.slice(0, -6) : base;
  return { source, out, name: name || fallbackName || 'dataset', top };
}

async function readSource(source: string): Promise<string> {
  if (source.startsWith('http://') || source.startsWith('https://')) {
    const response = await fetch(source);
    if (!response.ok) throw new Error(`fetch failed: ${response.status} ${response.statusText}`);
    return await response.text();
  }
  return await readFile(source, 'utf8');
}

async function main(): Promise<void> {
  const options = parseArgs(process.argv.slice(2));
  if (options === null) {
    console.log(usage());
    return;
  }
  const text = await readSource(options.source);
  const parsed = parseJsonl(text);
  const stats = summarize(parsed.rows, parsed.badLines);
  const card = renderCard(stats, { name: options.name, source: options.source, top: options.top });
  await writeFile(options.out, card, 'utf8');
  console.log(`wrote ${options.out} (${stats.rows} rows, ${stats.labels.length} labels)`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`dcard: ${message}`);
  process.exitCode = 1;
});
