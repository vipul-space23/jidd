const fs = require('node:fs');
const path = require('node:path');

function parseCsvLine(line) {
  const out = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur);
  return out;
}

const dir = path.join(__dirname, '..', 'assets', 'food-scanner');
const modelInfo = JSON.parse(fs.readFileSync(path.join(dir, 'model_info.json'), 'utf8'));
const numClasses = Number(modelInfo.classes) || 122;

const labelsRaw = fs
  .readFileSync(path.join(dir, 'labels.txt'), 'utf8')
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter((l) => l.length > 0 && !l.startsWith('#'));

// Use only the first `numClasses` (122) labels as specified by model_info.json.
const labels = labelsRaw.slice(0, numClasses);

const nutLines = fs
  .readFileSync(path.join(dir, 'nutrition.csv'), 'utf8')
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter((l) => l.length > 0 && !l.startsWith('#'));
const nutHeaders = parseCsvLine(nutLines[0]);
const nutrition = {};
for (let i = 1; i < nutLines.length; i++) {
  const cols = parseCsvLine(nutLines[i]);
  const row = {};
  nutHeaders.forEach((h, idx) => {
    row[h] = cols[idx] ?? '';
  });
  const label = row.label;
  if (!label) continue;
  nutrition[label] = {
    label,
    servingGrams: Number(row.servingGrams) || 100,
    calories: Number(row.calories) || 0,
    protein: Number(row.protein) || 0,
    carbs: Number(row.carbs) || 0,
    fat: Number(row.fat) || 0,
    serving: row.serving || '1 serving',
  };
}

const porLines = fs
  .readFileSync(path.join(dir, 'portions.csv'), 'utf8')
  .split(/\r?\n/)
  .map((l) => l.trim())
  .filter((l) => l.length > 0 && !l.startsWith('#'));
const porHeaders = parseCsvLine(porLines[0]);
const portions = {};
for (let i = 1; i < porLines.length; i++) {
  const cols = parseCsvLine(porLines[i]);
  const row = {};
  porHeaders.forEach((h, idx) => {
    row[h] = cols[idx] ?? '';
  });
  const label = row.label;
  if (!label) continue;
  if (!portions[label]) portions[label] = [];
  portions[label].push({
    description: row.description || '1 serving',
    grams: Number(row.grams) || 100,
  });
}

const out = {
  temperature: Number(modelInfo.temperature) || 1,
  numClasses,
  labels,
  nutrition,
  portions,
};

const outPath = path.join(__dirname, '..', 'src', 'data', 'foodScannerData.json');
fs.writeFileSync(outPath, JSON.stringify(out, null, 2) + '\n', 'utf8');

const missingNut = labels.filter((l) => !nutrition[l]);
console.log('temperature:', out.temperature);
console.log('raw labels:', labelsRaw.length, 'kept:', labels.length);
console.log('nutrition entries:', Object.keys(nutrition).length, 'missing for labels:', missingNut.length);
console.log('portion keys:', Object.keys(portions).length);
if (missingNut.length > 0) console.log('missing labels:', missingNut);
