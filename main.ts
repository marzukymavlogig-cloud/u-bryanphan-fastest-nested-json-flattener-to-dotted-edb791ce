// Fastest Nested JSON Flattener to Dotted CSV.
// JSON.parse (native) + a segment trie that interns each dotted column
// once, flat parallel cell arrays, and one dense joined write. Column
// names are joined exactly as written, so a dotted key and the same
// nested path share one column; null-prototype maps keep __proto__ and
// constructor ordinary. Header order is JavaScript's default sort
// (UTF-16 code units). A field is quoted exactly when it holds a comma,
// a double quote, LF or CR, with inner quotes doubled; every line,
// header included, ends with one LF.
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';

const NEEDS_QUOTE = /[",\n\r]/;

function esc(s) {
  return NEEDS_QUOTE.test(s) ? '"' + s.replaceAll('"', '""') + '"' : s;
}

// Trie node: c = children by raw key segment, i = column index once a
// leaf names it (-1 until then), n = full dotted name of this path.
const root = { c: Object.create(null), i: -1, n: '' };
const colByName = Object.create(null); // dotted name -> column index
const colNames = [];                   // column index -> dotted name
const cellCol = [];                    // flat cells: column index ...
const cellVal = [];                    // ... and its escaped CSV text
const rowStart = [];                   // cell offset where each row begins

function walk(obj, node) {
  for (const k in obj) {
    let child = node.c[k];
    if (child === undefined) {
      child = { c: Object.create(null), i: -1, n: node.n === '' ? k : node.n + '.' + k };
      node.c[k] = child;
    }
    const v = obj[k];
    if (v === null) {
      leaf(child, '');
    } else {
      const t = typeof v;
      if (t === 'object') {
        if (Array.isArray(v)) leaf(child, esc(JSON.stringify(v)));
        else walk(v, child); // plain object; empty {} names no column
      } else if (t === 'string') {
        leaf(child, esc(v));
      } else {
        leaf(child, '' + v); // number (JSON.stringify form) or boolean
      }
    }
  }
}

function leaf(node, text) {
  let i = node.i;
  if (i < 0) {
    i = colByName[node.n];
    if (i === undefined) {
      i = colNames.length;
      colByName[node.n] = i;
      colNames.push(node.n);
    }
    node.i = i;
  }
  cellCol.push(i);
  cellVal.push(text);
}

// ---- input: the only file in /input, else stdin (public sample) ----
let input;
let outPath = null;
let names = null;
try { names = readdirSync('/input'); } catch { names = null; }
if (names !== null && names.length > 0) {
  const name = names[0];
  input = readFileSync('/input/' + name, 'utf8');
  outPath = '/output/' + (name.endsWith('.in') ? name.slice(0, -3) + '.out' : name + '.out');
} else {
  input = readFileSync(0, 'utf8');
}

const rows = JSON.parse(input);
for (let r = 0; r < rows.length; r++) {
  rowStart.push(cellCol.length);
  walk(rows[r], root);
}
rowStart.push(cellCol.length);

// ---- header: default sort (UTF-16), remap discovery -> sorted slot ----
const sorted = colNames.slice().sort();
const slot = new Int32Array(colNames.length);
const header = new Array(sorted.length);
for (let s = 0; s < sorted.length; s++) {
  slot[colByName[sorted[s]]] = s;
  header[s] = esc(sorted[s]);
}

// ---- emit: dense rows (output itself has one comma per column gap) ----
const parts = new Array(rows.length + 1);
parts[0] = header.join(',');
const buf = new Array(sorted.length);
for (let r = 0; r < rows.length; r++) {
  buf.fill('');
  const end = rowStart[r + 1];
  for (let j = rowStart[r]; j < end; j++) buf[slot[cellCol[j]]] = cellVal[j];
  parts[r + 1] = buf.join(',');
}
const out = parts.join('\n') + '\n';

if (outPath === null) {
  process.stdout.write(out);
} else {
  try {
    writeFileSync(outPath, out);
  } catch {
    mkdirSync('/output', { recursive: true });
    writeFileSync(outPath, out);
  }
}
