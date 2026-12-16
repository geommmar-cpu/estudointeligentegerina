// Backfill em lotes: 25 textos por chamada batchEmbedContents (fallback individual em erro).
// Uso: node .backfill-fast.mjs [--limit=N]
import { readFileSync } from 'fs';
import { createClient } from '@supabase/supabase-js';

const env = Object.fromEntries(
  readFileSync('.env', 'utf8').split(/\r?\n/).filter((l) => l.includes('='))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }),
);
const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const limitArg = process.argv.find((a) => a.startsWith('--limit='));
const LIMIT = limitArg ? Number(limitArg.slice('--limit='.length)) : Infinity;
const BATCH = 25;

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
async function embedBatch(texts) {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${EMB_MODEL}:batchEmbedContents`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({ requests: texts.map((text) => ({ model: `models/${EMB_MODEL}`, content: { parts: [{ text }] }, taskType: 'RETRIEVAL_DOCUMENT', outputDimensionality: 3072 })) }),
    });
    if (!res.ok) {
      const p = await res.json().catch(() => ({}));
      if ((res.status === 429 || res.status >= 500) && attempt < 5) { await sleep(Math.min(60, 2 ** (attempt + 1)) * 1000); continue; }
      throw new Error(`Embed ${res.status}: ${p.error?.message ?? 'erro'}`);
    }
    const r = await res.json();
    const vecs = (r.embeddings ?? []).map((e) => e.values);
    if (vecs.length !== texts.length || vecs.some((v) => !v || v.length !== 3072)) throw new Error('Vetores inválidos');
    return vecs;
  }
}
async function fetchAll(table, select) {
  const rows = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from(table).select(select).range(from, from + 999);
    if (error) throw new Error(error.message);
    rows.push(...data);
    if (data.length < 1000) break;
  }
  return rows;
}

const questions = await fetchAll('questions', 'id,user_id,subject,topic,subtopic,statement,alternatives');
const vectors = await fetchAll('question_vectors', 'question_id');
const withVector = new Set(vectors.map((v) => v.question_id));
const missing = questions.filter((q) => !withVector.has(q.id));
console.log(`questoes: ${questions.length} | com vetor: ${withVector.size} | sem vetor: ${missing.length}`);

const t0 = Date.now();
let done = 0;
const queue = missing.slice(0, LIMIT);

async function flush(items) {
  // items: [{q, text}]
  let vecs;
  try {
    vecs = await embedBatch(items.map((i) => i.text));
  } catch (e) {
    console.log(`lote falhou (${e.message}); fallback individual`);
    vecs = [];
    for (const it of items) vecs.push((await embedBatch([it.text]))[0]);
  }
  const rows = items.map((it, j) => ({ user_id: it.q.user_id, question_id: it.q.id, content: it.text, embedding: JSON.stringify(vecs[j]) }));
  const ins = await db.from('question_vectors').insert(rows);
  if (ins.error) throw new Error(ins.error.message);
}

let pending = [];
const pendingQs = new Set();
async function pushItem(q, text) {
  pending.push({ q, text });
  pendingQs.add(q.id);
  if (pending.length >= BATCH) {
    await flush(pending);
    done += pendingQs.size;
    pending = []; pendingQs.clear();
    const el = Math.round((Date.now() - t0) / 1000);
    console.log(`[backfill-fast] ${done}/${queue.length} (${el}s, ~${el && done ? Math.round(el / done * 10) / 10 : 0}s/q)`);
  }
}
try {
  for (const q of queue) {
    const alts = Array.isArray(q.alternatives) ? q.alternatives : [];
    const content = [q.subject, q.topic, q.subtopic, q.statement, ...alts.map((a) => a.text ?? '')].join('\n');
    const chunks = chunkDocument(content, 6000, 200);
    for (const c of chunks) await pushItem(q, c);
  }
  if (pending.length) {
    await flush(pending);
    done += pendingQs.size;
  }
} catch (e) {
  console.error(`FALHOU: ${e.message} (progresso: ${done} concluídas; rode de novo para retomar)`);
  process.exit(1);
}
console.log(`DONE backfill-fast=${done} restantes=${missing.length - done} (${Math.round((Date.now() - t0) / 1000)}s)`);
