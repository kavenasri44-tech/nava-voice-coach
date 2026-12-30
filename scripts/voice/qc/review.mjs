// Human review sheet: audible preview + every suspicious item with its timestamp.
function ts(sec) {
  if (sec == null || Number.isNaN(sec)) return '—';
  const m = Math.floor(sec / 60);
  const s = (sec - m * 60).toFixed(2).padStart(5, '0');
  return `${String(m).padStart(2, '0')}:${s}`;
}

export function buildReviewMarkdown({ title, previewPath, lines }) {
  const out = [`# بازبینی صدا — ${title}`, '', `پیش‌نمایش شنیداری: \`${previewPath ?? 'ندارد'}\``, '', 'هیچ فایلی بدون تأیید کاوه منتشر نمی‌شود.', ''];
  out.push('| خط | زمان | منبع | مورد | جزئیات |', '|---|---|---|---|---|');
  let n = 0;
  for (const l of lines) {
    for (const r of l.gate.review) {
      n++;
      const item = r.word ?? r.expected ?? r.text ?? r.check ?? r.type ?? '';
      const detail = [r.heard ? `شنیده شد: ${r.heard}` : '', r.detail ?? r.note ?? '', r.candidates ? `خوانش‌ها: ${r.candidates.join('، ')}` : '']
        .filter(Boolean)
        .join(' — ');
      out.push(`| ${l.id} | ${ts(r.start ?? r.at)} | ${r.source} | ${item} | ${detail} |`);
    }
  }
  if (!n) out.push('| — | — | — | موردی یافت نشد | باز هم باید شنیده شود |');
  out.push('', `تصمیم‌ها: ${lines.map((l) => `${l.id}=${l.gate.decision}`).join('، ')}`);
  return out.join('\n') + '\n';
}
