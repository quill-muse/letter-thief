// Letter Thief — hand-in program for this make.fun word-game entry.
//
// What a run does, in order:
//   1. works out where the finished entry goes: $MAKEFUN_OUTPUT_DIR when it
//      is set (local runs), otherwise /output (the grader's container);
//   2. copies this repository's game/ folder and screenshots/ folder there;
//   3. asks the vendored dossier library (vendor/makefun-game.ts) to sum the
//      copied entry up as dossier.json, under the scorer's caps below.
// The game itself is plain static files under game/ — this program never
// touches it, it only carries it across and writes the summary.
//
// When the library refuses the entry, a run still has work to do: the grader
// does not show a run's output, so the refusal is reported here in full —
// every problem the audits at the bottom of this file can find, not just the
// first one the library stopped at — and the exit code becomes 1. Run it
// locally before submitting:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play the game itself with:  node serve.ts  (then http://localhost:8080).

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DossierError,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// The scorer's caps, restated here so a local run refuses whatever the
// scorer would refuse: only the text cap shapes the dossier's bytes, the
// rest are limits the entry has to fit inside.
const GATE_CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const repoDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Two small helpers the whole file shares. They sit up here, ahead of the
// run itself, because the run at the top level can reach the audits below
// before a later `const` would be initialised.

/** A count or a size the way the report shows it: 1,234,567. */
const show = (value: number): string => value.toLocaleString('en-US');

/** lstat for a path that may not be there: the stat, or null. */
function statOrNull(path: string) {
  try {
    return lstatSync(path);
  } catch {
    return null;
  }
}

// --- carry the entry across -------------------------------------------------

mkdirSync(outputDir, { recursive: true });
cpSync(join(repoDir, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
const repoShots = join(repoDir, 'screenshots');
if (existsSync(repoShots)) {
  cpSync(repoShots, join(outputDir, 'screenshots'), { recursive: true });
}

// --- summarise it, or explain at length why not -----------------------------

try {
  writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, GATE_CAPS));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(outputDir, err));
  process.exitCode = 1;
}

// --- the refusal audits -----------------------------------------------------
//
// buildDossier stops at the first thing it refuses; the two audits below
// re-walk the same ground — the game tree, then the screenshots — and collect
// every refusal of the same kinds, in the same terms, so a local run can fix
// them all in one pass. They read directory listings, file sizes and the
// first bytes of each screenshot, never a file's whole contents.

/** Every refusal the game tree of `outDir` earns under `caps`, in walk order. */
function gameTreeRefusals(outDir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const treeRoot = join(outDir, 'game');
  const rootStat = statOrNull(treeRoot);
  if (rootStat === null || !rootStat.isDirectory()) {
    problems.push('dossier: game/ is missing or not a directory (it is a directory of static files, its index.html at its root)');
    return problems;
  }

  const entryCap = caps.game_max_files ?? Infinity;
  const byteCap = caps.game_max_bytes ?? Infinity;
  const pathCap = caps.game_path_max_bytes ?? GAME_PATH_MAX_BYTES;

  const files: { rel: string; size: number }[] = [];
  const directories: string[] = [];
  const overLongPaths: string[] = [];
  // Entries per top-level folder, for naming the worst offenders when the
  // entry count is over its cap; root-level entries themselves are not
  // counted here, only what sits inside a top-level folder.
  const insideTopFolder = new Map<string, number>();
  let entryTotal = 0;

  const walk = (rel: string): void => {
    let names: string[];
    try {
      names = readdirSync(rel === '' ? treeRoot : join(treeRoot, rel));
    } catch {
      problems.push(`dossier: game/${rel === '' ? '' : `${rel}/`} cannot be read`);
      return;
    }
    for (const name of names) {
      const childRel = rel === '' ? name : `${rel}/${name}`;
      const pathBytes = Buffer.byteLength(childRel);
      if (pathBytes > pathCap) {
        overLongPaths.push(`dossier cap: game/${childRel} is a path of ${show(pathBytes)} bytes (max ${show(pathCap)})`);
      }
      entryTotal += 1;
      if (rel !== '') {
        const top = childRel.split('/')[0]!;
        insideTopFolder.set(top, (insideTopFolder.get(top) ?? 0) + 1);
      }
      const st = lstatSync(join(treeRoot, childRel));
      if (st.isDirectory()) {
        directories.push(childRel);
        walk(childRel);
      } else if (st.isFile()) {
        files.push({ rel: childRel, size: st.size });
      } else {
        problems.push(`dossier: game/${childRel} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
  };
  walk('');

  problems.push(...overLongPaths.slice(0, 5));
  if (overLongPaths.length > 5) {
    problems.push(`dossier cap: ... and ${show(overLongPaths.length - 5)} more paths under game/ over ${show(pathCap)} bytes`);
  }
  if (entryTotal > entryCap) {
    const worst = [...insideTopFolder]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([top, count]) => `game/${top}/ (${show(count)})`);
    problems.push(
      `dossier cap: game/ has ${show(entryTotal)} files and directories (max ${show(entryCap)})` +
        (worst.length > 0 ? `; the most in ${worst.join(', ')}` : ''),
    );
  }
  const treeBytes = files.reduce((sum, f) => sum + f.size, 0);
  if (treeBytes > byteCap) {
    const largest = [...files]
      .sort((a, b) => b.size - a.size)
      .slice(0, 3)
      .map((f) => `game/${f.rel} (${show(f.size)} bytes)`);
    problems.push(`dossier cap: game/'s files come to ${show(treeBytes)} bytes (max ${show(byteCap)}); the largest: ${largest.join(', ')}`);
  }

  const index = files.find((f) => f.rel === 'index.html');
  if (directories.includes('index.html')) {
    problems.push('dossier: game/index.html is a directory, not the page');
  } else if (index === undefined) {
    problems.push("dossier: game/index.html is missing (the page a browser opens, at game/'s root)");
  } else if (index.size > INDEX_HTML_MAX_BYTES) {
    problems.push(`dossier cap: game/index.html is ${show(index.size)} bytes (max ${show(INDEX_HTML_MAX_BYTES)})`);
  }
  return problems;
}

/** Every refusal the screenshots of `outDir` earn under `caps`, in name order. */
function screenshotRefusals(outDir: string, caps: DossierCaps): string[] {
  const problems: string[] = [];
  const shotsDir = join(outDir, 'screenshots');
  const dirStat = statOrNull(shotsDir);
  if (dirStat === null || !dirStat.isDirectory()) {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
    return problems;
  }

  let names: string[] = [];
  try {
    names = readdirSync(shotsDir, { withFileTypes: true })
      .filter((entry) => entry.isFile() && !entry.name.startsWith('.'))
      .map((entry) => entry.name)
      .sort();
  } catch {
    problems.push('dossier: screenshots/ cannot be read');
  }

  // The tighter of the caller's cap and the dossier format's own cap binds.
  const countCap = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const sizeCap = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);

  if (names.length === 0) {
    problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
  }
  if (names.length > countCap) {
    problems.push(`dossier cap: screenshots/ has ${show(names.length)} files (max ${show(countCap)}): ${names.join(', ')}`);
  }

  const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (const name of names) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const full = join(shotsDir, name);
    const size = lstatSync(full).size;
    if (size > sizeCap) {
      problems.push(`dossier cap: screenshots/${name} is ${show(size)} bytes (max ${show(sizeCap)})`);
    }
    const head = Buffer.alloc(8);
    const fd = openSync(full, 'r');
    try {
      readSync(fd, head, 0, 8, 0);
    } finally {
      closeSync(fd);
    }
    const looksPng = pngSignature.every((byte, i) => head[i] === byte);
    const looksJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
    if (!looksPng && !looksJpeg) {
      problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images: keep a file such as shots.json beside it)`);
    }
  }
  return problems;
}

/** The stderr text of a refused run: every refusal found, then the library's own first one. */
function refusalReport(outDir: string, err: DossierError): string {
  let problems: string[] = [];
  try {
    problems = [...gameTreeRefusals(outDir, GATE_CAPS), ...screenshotRefusals(outDir, GATE_CAPS)];
  } catch {
    // A file vanished mid-audit: fall through and let the library's words stand alone.
    problems = [];
  }
  if (problems.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  const reasonWord = problems.length === 1 ? '1 reason' : `${problems.length} reasons`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${reasonWord}):`,
    ...problems.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
