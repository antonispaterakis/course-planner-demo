import { unzipSync, strFromU8 } from 'fflate';

const RE_ROW = /<row[^>]*>([\s\S]*?)<\/row>/g;
const RE_CELL = /<c([^>]*)>([\s\S]*?)<\/c>|<c([^>]*)\/>/g;
const RE_T = /<t[^>]*>([\s\S]*?)<\/t>/g;
const RE_V = /<v[^>]*>([\s\S]*?)<\/v>/;

const unescapeXml = (s) =>
  s.replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/&amp;/g, '&');

const attr = (raw, name) => {
  const m = raw.match(new RegExp(`${name}\\s*=\\s*"([^"]*)"`));
  return m ? m[1] : null;
};

function textOf(inner) {
  let out = '';
  let m;
  RE_T.lastIndex = 0;
  while ((m = RE_T.exec(inner)) !== null) out += m[1];
  return unescapeXml(out);
}

function colIndex(ref) {
  if (!ref) return -1;
  const letters = ref.match(/^[A-Z]+/);
  if (!letters) return -1;
  let n = 0;
  for (const ch of letters[0]) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n - 1;
}

function parseSharedStrings(xml) {
  if (!xml) return [];
  const out = [];
  const items = xml.split(/<si[\s>]/).slice(1);
  items.forEach(chunk => out.push(textOf(chunk)));
  return out;
}

export function readXlsx(data) {
  const bytes = data instanceof Uint8Array ? data : new Uint8Array(data);
  const files = unzipSync(bytes);

  const pick = (name) => {
    const key = Object.keys(files).find(k => k.toLowerCase() === name);
    return key ? strFromU8(files[key]) : null;
  };

  const shared = parseSharedStrings(pick('xl/sharedstrings.xml'));

  const sheetKey = Object.keys(files)
    .filter(k => /^xl\/worksheets\/sheet\d+\.xml$/i.test(k))
    .sort()[0];
  if (!sheetKey) return [];

  const xml = strFromU8(files[sheetKey]);
  const rows = [];

  RE_ROW.lastIndex = 0;
  let rowMatch;
  while ((rowMatch = RE_ROW.exec(xml)) !== null) {
    const cells = [];
    const body = rowMatch[1];

    RE_CELL.lastIndex = 0;
    let cellMatch;
    while ((cellMatch = RE_CELL.exec(body)) !== null) {
      const raw = cellMatch[1] ?? cellMatch[3] ?? '';
      const inner = cellMatch[2] ?? '';
      const idx = colIndex(attr(raw, 'r'));
      const type = attr(raw, 't');

      let value = '';
      if (type === 'inlineStr') {
        value = textOf(inner);
      } else if (type === 's') {
        const v = inner.match(RE_V);
        value = v ? (shared[Number(v[1])] ?? '') : '';
      } else if (type === 'str') {
        const v = inner.match(RE_V);
        value = v ? unescapeXml(v[1]) : '';
      } else {
        const v = inner.match(RE_V);
        value = v ? unescapeXml(v[1]) : textOf(inner);
      }

      if (idx >= 0) {
        while (cells.length < idx) cells.push('');
        cells[idx] = value;
      } else {
        cells.push(value);
      }
    }

    rows.push(cells);
  }

  return rows;
}

export function readCsv(text) {
  const rows = [];
  let row = [], cell = '', inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') inQuotes = false;
      else cell += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',' || ch === ';' || ch === '\t') { row.push(cell); cell = ''; }
    else if (ch === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (ch !== '\r') cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
