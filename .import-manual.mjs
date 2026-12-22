// Importacao manual (sem Gemini de geracao): parser deterministico do texto extraido localmente.
// Uso: node .import-manual.mjs <importId> <txtPath> [--commit]
import { readFileSync } from 'fs';
import { createClient } from '@supabase/supabase-js';

const IMPORT_ID = process.argv[2];
const TXT = process.argv[3];
const COMMIT = process.argv.includes('--commit');
const NO_EMBED = process.argv.includes('--no-embed');
const rejectArg = process.argv.find((a) => a.startsWith('--reject='));
const rejectSet = new Set(rejectArg ? rejectArg.slice('--reject='.length).split(',').map((s) => s.trim()).filter(Boolean) : []);
const overrideArg = process.argv.find((a) => a.startsWith('--override='));
const overrides = overrideArg ? JSON.parse(readFileSync(overrideArg.slice('--override='.length), 'utf8')) : {};
if (!IMPORT_ID || !TXT) { console.error('uso: node .import-manual.mjs <importId> <txtPath> [--commit]'); process.exit(1); }

const env = Object.fromEntries(
  readFileSync('.env', 'utf8').split(/\r?\n/).filter((l) => l.includes('='))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }),
);
const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- parse ----------
const raw = readFileSync(TXT, 'utf8');
const lines = raw.split(/\r?\n/);
const gabIdx = lines.map((l, i) => (/^Gabarito\s*$/.test(l.trim()) ? i : -1)).filter((i) => i >= 0);
console.log('secoes Gabarito:', gabIdx.length);
let bodyLines = lines;
const gabTextParts = [];
if (gabIdx.length) {
  bodyLines = lines.slice(0, gabIdx[0]);
  for (let g = 0; g < gabIdx.length; g++) {
    const start = gabIdx[g] + 1;
    const end = g + 1 < gabIdx.length ? gabIdx[g + 1] : lines.length;
    gabTextParts.push(lines.slice(start, end).join('\n'));
  }
}
const gabText = gabTextParts.join('\n');
const gabMap = new Map();
for (const m of gabText.matchAll(/(\d+)\s*\)\s*(Certo|Errado|Anulad[ao]|Anulada|Anulado|[A-E])\b/g)) {
  const num = m[1].replace(/^0+(?=\d)/, '');
  const val = m[2];
  const annulled = /^Anulad/i.test(val);
  gabMap.set(num, { number: num, answer: annulled ? null : val, annulled });
}
const answerKeys = [...gabMap.values()];
const gabNumsSorted = [...gabMap.keys()].map(Number).sort((a, b) => a - b);
console.log('gabarito entradas:', answerKeys.length, gabNumsSorted.length ? `(intervalo ${gabNumsSorted[0]}-${gabNumsSorted[gabNumsSorted.length - 1]})` : '');

const PAGE_RE = /^<<<PAGE (\d+)>>>$/;
const REF_RE = /^www\.tecconcursos\.com\.br\/questoes\/(\d+)\s*$/;
const ALT_RE = /^([A-Ea-e])\)(?:\s+(.*))?$/;
const BARE_NUM_RE = /^\d+\)\s*$/;

function parseMeta(line) {
  let year = null;
  let rest = line.trim();
  const ym = rest.match(/^(.*?)\s*\/\s*((?:19|20)\d\d)\s*$/);
  if (ym) { rest = ym[1].trim(); year = Number(ym[2]); }
  let board = '', remainder = rest;
  const bi = rest.indexOf(' - ');
  if (bi >= 0) { board = rest.slice(0, bi).trim(); remainder = rest.slice(bi + 3).trim(); }
  else board = rest.split(/\s+/)[0] || '';
  const segs = remainder.split('/').map((s) => s.trim()).filter(Boolean);
  const position = segs[0] || '';
  const organization = segs.length > 1 ? segs[1] : '';
  return { board, year, organization, position };
}
function parseClass(line) {
  const segs = line.trim().split(' - ').map((s) => s.trim());
  return { subject: segs[0] || '', topic: segs[1] || '', subtopic: segs.slice(2).join(' - ') };
}

const blocks = [];
let page = 1, cur = null, mode = 'pre';
function pushAlt(label, text) { cur.alternatives.push({ label, text: text.trim() }); }
function appendText(arr, text) { const t = text.trim(); if (t) arr.push(t); }

for (let li = 0; li < bodyLines.length; li++) {
  const rawLine = bodyLines[li];
  const line = rawLine.replace(/\s+$/g, '');
  const trimmed = line.trim();
  const pm = trimmed.match(PAGE_RE);
  if (pm) { page = Number(pm[1]); continue; }
  if (!trimmed) continue;
  if (BARE_NUM_RE.test(trimmed)) continue;
  const rm = trimmed.match(REF_RE);
  if (rm) {
    cur = { refId: rm[1], page, metaLine: null, classLine: null, statementLines: [], alternatives: [], binary: false };
    blocks.push(cur); mode = 'meta'; continue;
  }
  if (!cur) continue; // cabecalho inicial do caderno
  if (mode === 'meta') {
    // Metadados podem quebrar em duas linhas na extração (sem o ano no fim da 1a).
    let buffer = trimmed;
    while (!/\/((?:19|20)\d\d)\s*$/.test(buffer)) {
      let ni = li + 1;
      while (ni < bodyLines.length && !bodyLines[ni].trim()) ni++;
      if (ni >= bodyLines.length) break;
      const nextLine = bodyLines[ni].trim();
      if (nextLine.includes(' - ') || REF_RE.test(nextLine) || PAGE_RE.test(nextLine) || BARE_NUM_RE.test(nextLine)) break;
      buffer += ' ' + nextLine; li = ni;
    }
    cur.metaLine = buffer; mode = 'class'; continue;
  }
  if (mode === 'class') { cur.classLine = trimmed; mode = 'statement'; continue; }
  if (mode === 'statement') {
    if (trimmed === 'Certo' || trimmed === 'Errado') { cur.binary = true; mode = 'alternatives'; pushAlt('', trimmed); continue; }
    const am = trimmed.match(ALT_RE);
    if (am) { mode = 'alternatives'; pushAlt(am[1].toLowerCase(), am[2] ?? ''); continue; }
    appendText(cur.statementLines, trimmed); continue;
  }
  // alternatives
  if (trimmed === 'Certo' || trimmed === 'Errado') { pushAlt('', trimmed); continue; }
  const am = trimmed.match(ALT_RE);
  if (am) { pushAlt(am[1].toLowerCase(), am[2] ?? ''); continue; }
  const last = cur.alternatives[cur.alternatives.length - 1];
  if (last) last.text = last.text.trim() ? `${last.text}\n${line}` : trimmed;
  else appendText(cur.statementLines, trimmed);
}

// ---------- assemble drafts ----------
const normalize = (v) => v.trim().replace(/\)$/, '').replace(/^0+(?=\d)/, '');
const drafts = blocks.map((b, idx) => {
  // Numero impresso do gabarito (pode ser global entre arquivos da serie, ex.: 201-400).
  const number = gabNumsSorted.length === blocks.length ? String(gabNumsSorted[idx]) : String(idx + 1);
  const meta = b.metaLine ? parseMeta(b.metaLine) : { board: '', year: null, organization: '', position: '' };
  const cls = b.classLine ? parseClass(b.classLine) : { subject: '', topic: '', subtopic: '' };
  const alternatives = b.alternatives.map((a) => {
    if (!a.label.trim() && /^(Certo|Errado)$/i.test(a.text.trim())) return { ...a, label: a.text.trim() };
    return a;
  });
  let d = {
    statement: b.statementLines.join(' ').replace(/\s+/g, ' ').trim(),
    alternatives,
    answer: null, comment: null,
    subject: cls.subject, topic: cls.topic, subtopic: cls.subtopic,
    board: meta.board, year: meta.year, organization: meta.organization, position: meta.position,
    difficulty: '', number, page: b.page,
  };
  const key = gabMap.get(normalize(number));
  if (key) {
    if (key.annulled) d = { ...d, answer: null, comment: `Questão anulada no gabarito original.` };
    else if (key.answer) {
      const alt = alternatives.find((a) => a.label.trim().toUpperCase() === key.answer.trim().toUpperCase());
      if (alt) d = { ...d, answer: alt.label };
    }
  }
  return d;
});

for (const d of drafts) {
  const o = overrides[d.number];
  if (o) Object.assign(d, o, { number: d.number, page: d.page });
}
// Remove caracteres de controle (ex.: NUL de PDF) que o PostgreSQL rejeita em jsonb/texto.
for (const d of drafts) {
  const clean = (s) => (typeof s === 'string' ? Array.from(s).filter((ch) => { const c = ch.charCodeAt(0); return c === 9 || c === 10 || (c >= 32 && c !== 127); }).join('') : s);
  d.statement = clean(d.statement);
  d.comment = clean(d.comment);
  d.alternatives = d.alternatives.map((a) => ({ ...a, text: clean(a.text) }));
}

// ---------- validation report ----------
const problems = [];
if (gabMap.size !== blocks.length) problems.push(`contagem diverge: gabarito=${gabMap.size} questões=${blocks.length}`);
const validDraft = (d) => !!d.statement.trim() && d.alternatives.length >= 2 && new Set(d.alternatives.map((a) => a.label)).size === d.alternatives.length && (d.answer === null || d.alternatives.some((a) => a.label === d.answer));
let binary = 0, mc = 0;
const visualFlags = [];
drafts.forEach((d, i) => {
  const isBin = d.alternatives.some((a) => /^(Certo|Errado)$/i.test(a.label));
  if (isBin) binary++; else mc++;
  if (rejectSet.has(d.number)) return;
  const key = gabMap.get(d.number);
  if (!key) problems.push(`Q${d.number}: sem entrada no gabarito`);
  else if (!key.annulled && key.answer) {
    const keyIsBin = /^(Certo|Errado)$/i.test(key.answer);
    if (keyIsBin !== isBin) problems.push(`Q${d.number}: tipo diverge do gabarito (gabarito=${key.answer}, parse=${isBin ? 'Certo/Errado' : 'múltipla escolha'})`);
    if (!keyIsBin && !d.alternatives.some((a) => a.label.toUpperCase() === key.answer.toUpperCase())) problems.push(`Q${d.number}: alternativa do gabarito (${key.answer}) ausente no parse`);
  }
  if (!validDraft(d)) problems.push(`Q${d.number}: draft inválido (enunciado ${d.statement.length} chars, ${d.alternatives.length} alternativas)`);
  if (d.alternatives.some((a) => !a.text.trim())) problems.push(`Q${d.number}: alternativa vazia no parse`);
  if (d.subject.includes('/')) problems.push(`Q${d.number}: matéria inválida "${d.subject}" (provável quebra de metadados)`);
  if (!blocks[i].metaLine) problems.push(`Q${d.number}: sem linha de metadados`);
  if (!blocks[i].classLine) problems.push(`Q${d.number}: sem linha de classificação`);
  if (/figura|imagem|tabela|quadro|gr[aá]fico|texto abaixo/i.test(d.statement)) visualFlags.push(d.number);
});
console.log(`questões: ${drafts.length} (Certo/Errado=${binary}, múltipla=${mc}) | gabarito=${answerKeys.length}`);
console.log(`problemas: ${problems.length}`);
for (const p of problems.slice(0, 40)) console.log(' !', p);
if (problems.length > 40) console.log(` ! ... e mais ${problems.length - 40}`);
console.log('possível conteúdo visual (revisar):', visualFlags.length ? visualFlags.join(', ') : 'nenhum');
if (rejectSet.size) console.log('rejeitadas manualmente:', [...rejectSet].join(', '));
for (const n of [1, 2, drafts.length]) {
  const d = drafts[n - 1];
  if (d) console.log(`--- amostra Q${n} ---`, JSON.stringify({ number: d.number, page: d.page, board: d.board, year: d.year, org: d.organization, pos: d.position, subject: d.subject, topic: d.topic, subtopic: d.subtopic, answer: d.answer, statement: d.statement.slice(0, 160), alts: d.alternatives.map((a) => a.label + ':' + a.text.slice(0, 50)) }));
}
const hardFail = problems.some((p) => /sem entrada no gabarito|ausente no parse|draft inválido|alternativa vazia|contagem diverge|tipo diverge|matéria inválida/.test(p));
console.log('resultado da validação:', hardFail ? 'REPROVADO para commit' : 'OK para commit');

if (!COMMIT) { console.log('(dry-run — use --commit para gravar)'); process.exit(hardFail ? 2 : 0); }
if (hardFail) { console.error('Commit abortado: corrija os problemas acima.'); process.exit(2); }

// ---------- commit (embeddings via Gemini, como no servidor) ----------
const fingerprint = async (statement, alternatives) => {
  const content = JSON.stringify([statement.replace(/\s+/g, ' ').trim(), alternatives.map((a) => [a.label, a.text.replace(/\s+/g, ' ').trim()])]);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(content)))].map((b) => b.toString(16).padStart(2, '0')).join('');
};
const tokenizer = { encode: (s) => Array.from(new TextEncoder().encode(s)) };
function chunkDocument(text, maxTokens, overlap = 0) {
  const points = Array.from(text); const chunks = []; let start = 0;
  while (start < points.length) {
    let low = start + 1, high = points.length, end = start;
    while (low <= high) { const m = Math.floor((low + high) / 2); if (tokenizer.encode(points.slice(start, m).join('')).length <= maxTokens) { end = m; low = m + 1; } else high = m - 1; }
    if (end === start) throw new Error('Chunk budget');
    chunks.push(points.slice(start, end).join(''));
    if (end === points.length) break;
    let next = end;
    while (next > start + 1 && tokenizer.encode(points.slice(next - 1, end).join('')).length <= overlap) next--;
    start = next;
  }
  return chunks;
}
const EMB_MODEL = env.GEMINI_EMBEDDING_MODEL?.trim() || 'gemini-embedding-001';
async function embedTexts(texts) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${EMB_MODEL}:batchEmbedContents`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({ requests: texts.map((text) => ({ model: `models/${EMB_MODEL}`, content: { parts: [{ text }] }, taskType: 'RETRIEVAL_DOCUMENT', outputDimensionality: 3072 })) }),
    });
    if (!res.ok) {
      const p = await res.json().catch(() => ({}));
      if ((res.status === 429 || res.status >= 500) && attempt < 4) { await sleep(Math.min(60, 2 ** (attempt + 1)) * 1000); continue; }
      throw new Error(`Embed ${res.status}: ${p.error?.message ?? 'erro'}`);
    }
    const r = await res.json();
    const vecs = (r.embeddings ?? []).map((e) => e.values);
    if (vecs.length !== texts.length || vecs.some((v) => !v || v.length !== 3072)) throw new Error('Vetores inválidos');
    return vecs;
  }
}

const { data: row, error: rowErr } = await db.from('pdf_imports').select('*').eq('id', IMPORT_ID).single();
if (rowErr || !row) throw new Error('Import não encontrado: ' + rowErr?.message);
if (row.status === 'complete') { console.log('Já complete — nada a fazer.'); process.exit(0); }
const userId = row.user_id;
const pages = row.pages || blocks[blocks.length - 1]?.page || 0;
let rejected = 0;
await db.from('pdf_imports').update({ status: 'indexing', pages, drafts, answer_keys: answerKeys, processed_pages: pages, error: null }).eq('id', row.id);

// Retomada: reconta o que ja esta gravado para esta importacao (evita duplicar contadores).
const existingCount = await db.from('questions').select('id', { count: 'exact', head: true }).eq('import_id', IMPORT_ID);
let imported = existingCount.count ?? 0, duplicates = 0;
if (NO_EMBED) console.log('[commit] modo --no-embed: gravando sem vetores (backfill posterior)');
try {
  for (let i = 0; i < drafts.length; i++) {
    const d = drafts[i];
    if (rejectSet.has(d.number)) { rejected++; console.log(`[commit] Q${d.number} rejeitada manualmente`); continue; }
    if (!validDraft(d)) { rejected++; continue; }
    const hash = await fingerprint(d.statement, d.alternatives);
    let questionId;
    let wasExisting = false;
    const existing = await db.from('questions').select('id,import_id').eq('fingerprint', hash).maybeSingle();
    if (existing.data) {
      if (existing.data.import_id !== IMPORT_ID) { duplicates++; continue; }
      questionId = existing.data.id;
      wasExisting = true;
      const cnt = await db.from('question_vectors').select('id', { count: 'exact', head: true }).eq('question_id', questionId);
      if (cnt.count) continue; // ja importada e com vetor (contada na recontagem)
    } else {
      const { answer, comment, ...q } = d;
      const ins = await db.from('questions').insert({
        ...q, alternatives: q.alternatives, page: Math.max(1, Math.round(q.page)),
        year: q.year ? Math.round(q.year) : null, import_id: IMPORT_ID, fingerprint: hash, user_id: userId, has_answer: answer !== null,
      }).select('id').single();
      if (ins.error) throw new Error('insert question: ' + ins.error.message);
      questionId = ins.data.id;
    }
    const keyIns = await db.from('question_keys').upsert({ question_id: questionId, user_id: userId, answer: d.answer, comment: d.comment }, { onConflict: 'question_id' });
    if (keyIns.error) throw new Error('insert key: ' + keyIns.error.message);
    if (!NO_EMBED) {
      const content = [d.subject, d.topic, d.subtopic, d.statement, ...d.alternatives.map((a) => a.text)].join('\n');
      const chunks = chunkDocument(content, 6000, 200);
      const vectors = await embedTexts(chunks);
      const vst = await db.from('question_vectors').insert(chunks.map((chunk, j) => ({ user_id: userId, question_id: questionId, content: chunk, embedding: JSON.stringify(vectors[j]) })));
      if (vst.error) throw new Error('insert vector: ' + vst.error.message);
    }
    if (!wasExisting) imported++;
    await db.from('pdf_imports').update({ imported, duplicates, rejected }).eq('id', row.id);
    if (i % 10 === 0 || i === drafts.length - 1) console.log(`[commit] ${i + 1}/${drafts.length} importadas=${imported} dup=${duplicates} rej=${rejected}`);
  }
} catch (e) {
  await db.from('pdf_imports').update({ status: 'failed', error: String(e?.message ?? e).slice(0, 500) }).eq('id', row.id);
  console.error('COMMIT FALHOU:', e?.message ?? e);
  process.exit(1);
}
await db.from('pdf_imports').update({ status: 'complete', imported, duplicates, rejected, error: null, drafts: [] }).eq('id', row.id);
console.log(`DONE imported=${imported} duplicates=${duplicates} rejected=${rejected}`);
