/* Conversor Markdown → HTML (suficiente para escopo de projeto) */
function mdToHtml(md) {
  const inline = t => esc(t)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/(^|[^*\w])\*(?!\s)([^*]+?)\*(?!\w)/g, '$1<i>$2</i>')
    .replace(/(^|[^\w])_(?!\s)([^_]+?)_(?!\w)/g, '$1<i>$2</i>')
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2">$1</a>');

  const lines = String(md || '').replace(/\r/g, '').split('\n');
  let html = '', i = 0;

  const listHtml = items => {
    let out = '', stack = [];
    for (const l of items) {
      while (stack.length && l.ind < stack[stack.length-1].ind) out += `</li></${stack.pop().tag}>`;
      const top = stack[stack.length-1];
      if (!top || l.ind > top.ind) { const tag = l.ord ? 'ol' : 'ul'; out += `<${tag}><li>`; stack.push({ind:l.ind, tag}); }
      else out += '</li><li>';
      out += inline(l.text);
    }
    while (stack.length) out += `</li></${stack.pop().tag}>`;
    return out;
  };
  const cells = l => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map(c => c.trim());

  while (i < lines.length) {
    const l = lines[i];
    if (!l.trim()) { i++; continue; }

    if (/^```/.test(l)) {                                   // bloco de código
      const buf = []; i++;
      while (i < lines.length && !/^```/.test(lines[i])) buf.push(lines[i++]);
      i++; html += `<pre>${esc(buf.join('\n'))}</pre>`; continue;
    }
    let m = l.match(/^(#{1,6})\s+(.*)$/);                  // títulos
    if (m) { html += `<h${Math.min(m[1].length + 2, 6)} class="md-h">${inline(m[2])}</h${Math.min(m[1].length + 2, 6)}>`; i++; continue; }
    if (/^\s*([-*_])\s*\1\s*\1[\s\-*_]*$/.test(l)) { html += '<hr>'; i++; continue; }
    if (/^\s*>/.test(l)) {                                  // citação
      const buf = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ''));
      html += `<blockquote>${inline(buf.join(' '))}</blockquote>`; continue;
    }
    if (/^\s*\|/.test(l) && i + 1 < lines.length && /^\s*\|?[\s:|-]+\|[\s:|-]*$/.test(lines[i+1]) && /-/.test(lines[i+1])) { // tabela
      const head = cells(l); i += 2; const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(cells(lines[i++]));
      html += `<table class="md-t"><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>` +
              rows.map(r => `<tr>${head.map((_, k) => `<td>${inline(r[k] || '')}</td>`).join('')}</tr>`).join('') + '</tbody></table>';
      continue;
    }
    if (/^\s*([-*+]|\d+[.)])\s+/.test(l)) {                 // listas
      const items = [];
      while (i < lines.length && /^\s*([-*+]|\d+[.)])\s+/.test(lines[i])) {
        const mm = lines[i].match(/^(\s*)([-*+]|\d+[.)])\s+(.*)$/);
        items.push({ind: mm[1].replace(/\t/g, '  ').length, ord: /\d/.test(mm[2]), text: mm[3]}); i++;
      }
      html += listHtml(items); continue;
    }
    const buf = [];                                         // parágrafo
    while (i < lines.length && lines[i].trim() && !/^(#{1,6}\s|```|\s*>|\s*([-*+]|\d+[.)])\s+|\s*\|)/.test(lines[i])) buf.push(lines[i++].trim());
    if (!buf.length) { buf.push(lines[i++].trim()); }
    html += `<p>${inline(buf.join(' '))}</p>`;
  }
  return html;
}
