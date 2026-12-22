// Reparo de flashcards criados pela Busca rapida com frente == verso.
// - Linhas "Pergunta -> Resposta" (seta) sao separadas em frente/verso.
// - Pergunta sem seta seguida de linhas de resposta sao mescladas (verso vira lista).
// - Linhas vazias ("-") sao removidas.
// Uso: node .repair-flashcards.mjs [--apply]
import { readFileSync } from 'fs';
import { createClient } from '@supabase/supabase-js';

const APPLY = process.argv.includes('--apply');
const env = Object.fromEntries(
  readFileSync('.env', 'utf8').split(/\r?\n/).filter((l) => l.includes('='))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()]; }),
);
const db = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });

let rows = [];
for (let from = 0; ; from += 1000) {
  const { data, error } = await db.from('flashcards').select('id,front,back,collection').order('created_at', { ascending: true }).range(from, from + 999);
  if (error) throw new Error(error.message);
  rows.push(...data);
  if (data.length < 1000) break;
}
const strip = (s) => s.trim().replace(/^-\s*/, '').trim();
const updates = [], deletes = [], orphans = [];
let i = 0;
while (i < rows.length) {
  const card = rows[i];
  const text = strip(card.front);
  if (card.front.trim() !== card.back.trim()) { i++; continue; } // ja esta correto
  if (!text || text === '-') { deletes.push({ id: card.id, reason: 'vazia', text }); i++; continue; }
  const arrow = text.indexOf('→');
  if (arrow >= 0) {
    updates.push({ id: card.id, front: strip(text.slice(0, arrow)), back: strip(text.slice(arrow + 1)), kind: 'seta' });
    i++; continue;
  }
  if (text.endsWith('?')) {
    const parts = [];
    let j = i + 1;
    while (j < rows.length) {
      const next = strip(rows[j].front);
      if (!next || next === '-' || next.endsWith('?') || next.includes('→')) break;
      if (rows[j].front.trim() !== rows[j].back.trim()) break;
      parts.push(next); j++;
    }
    if (parts.length) {
      updates.push({ id: card.id, front: text, back: parts.map((p) => `• ${p}`).join('\n'), kind: `pergunta+${parts.length} respostas` });
      for (let k = i + 1; k < j; k++) deletes.push({ id: rows[k].id, reason: 'mesclada', text: strip(rows[k].front) });
      i = j; continue;
    }
  }
  orphans.push({ id: card.id, text });
  i++;
}
console.log(`total: ${rows.length} | atualizacoes: ${updates.length} | exclusoes: ${deletes.length} | orfaos mantidos: ${orphans.length}`);
for (const u of updates) console.log(`UPD [${u.kind}] ${u.front.slice(0, 70)}  =>  ${u.back.slice(0, 70).replace(/\n/g, ' / ')}`);
for (const d of deletes) console.log(`DEL [${d.reason}] ${d.text.slice(0, 70)}`);
for (const o of orphans) console.log(`ORFAO mantido: ${o.text.slice(0, 70)}`);

if (!APPLY) { console.log('(dry-run — use --apply para gravar)'); process.exit(0); }
for (const u of updates) {
  const { error } = await db.from('flashcards').update({ front: u.front, back: u.back }).eq('id', u.id);
  if (error) throw new Error('update ' + u.id + ': ' + error.message);
}
for (const d of deletes) {
  const { error } = await db.from('flashcards').delete().eq('id', d.id);
  if (error) throw new Error('delete ' + d.id + ': ' + error.message);
}
console.log(`APLICADO: ${updates.length} atualizados, ${deletes.length} excluidos`);
