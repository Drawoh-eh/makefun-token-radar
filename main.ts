import { cpSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRadar, parseSnapshot, validateBoard } from './lib/model.ts';
import { buildDossier } from './vendor/makefun-board.ts';

function option(flag: string, environment: string, fallback: string): string {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    if (args[i].startsWith(`--${flag}=`)) {
      const value = args[i].slice(flag.length + 3);
      if (!value) throw new Error(`--${flag} requires a path`);
      return resolve(value);
    }
    if (args[i] === `--${flag}`) {
      if (!args[i + 1] || args[i + 1].startsWith('--')) throw new Error(`--${flag} requires a path`);
      return resolve(args[i + 1]);
    }
  }
  return resolve(process.env[environment] || fallback);
}

function publishRadar(): void {
  const input = option('input', 'MAKEFUN_INPUT_DIR', '/input');
  const snapshotPath = statSync(input).isDirectory() ? join(input, 'snapshot.json') : input;
  const outputDir = option('output', 'MAKEFUN_OUTPUT_DIR', '/output');
  const snapshot = parseSnapshot(readFileSync(snapshotPath, 'utf8'));
  const { board, radar } = buildRadar(snapshot);
  validateBoard(board, snapshot);
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, 'board.json'), JSON.stringify({ rows: board }) + '\n');
  const serialized = JSON.stringify(radar).replaceAll('<', '\\u003c').replaceAll('\u2028', '\\u2028').replaceAll('\u2029', '\\u2029');
  writeFileSync(join(outputDir, 'data.js'), `window.RADAR_DATA = ${serialized};\n`);
  const root = dirname(fileURLToPath(import.meta.url));
  for (const folder of ['dashboard', 'screenshots']) cpSync(join(root, folder), join(outputDir, folder), { recursive: true });
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, { text_max_bytes: 65536 }));
  process.stdout.write(`NIGHTWATCH · ${snapshot.as_of} · ${board.length} ranked protocols · ${radar.stats.watchlistCovered}/${radar.stats.watchlistTotal} watchlist covered\n`);
  for (const row of board.slice(0, 5)) process.stdout.write(`${row.rank}. ${row.name}: $${row.implied_value_usd.toLocaleString('en-US')}\n`);
  process.stdout.write(`Published board, data, dashboard, screenshots and dossier to ${outputDir}\n`);
}

try { publishRadar(); }
catch (error) {
  process.stderr.write(`Radar build failed: ${error instanceof Error ? error.message : String(error)}\n`);
  process.exitCode = 1;
}
