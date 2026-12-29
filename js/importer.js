/* ---------- Importar (Markdown): dois modelos e dois prompts ---------- */

/* Modelo 1: valores do orçamento */
const TEMPLATE_ORC = `## Dados do orçamento
| Campo | Valor |
|---|---|
| Projeto | |
| Cliente | |
| Prazo (semanas) | |
| Contrato (meses) | |
| Desconto no desenvolvimento | |
| Desconto na infraestrutura | |
| Desconto nos extras | |
| Desconto geral | |

## Horas de trabalho
| Etapa | Horas |
|---|---|
| | |
| | |
| | |

## Infraestrutura
| Custo | Valor por mês (R$) |
|---|---|
| | |
| | |
| | |

## Custos extras
| Extra | Valor (R$) |
|---|---|
| | |
`;

/* Modelo 2: descrição e fases */
const TEMPLATE_FASES = `## Descrição do projeto

### Visão geral
[texto sobre o projeto]

### Objetivos
- [objetivo]
- [objetivo]

## Fases do projeto

### Fase 1 – [Nome da fase]
- **Duração (semanas):** [número]
- **Descrição:** [texto curto]
- **Entregáveis:**
  - [entregável]
  - [entregável]

### Fase 2 – [Nome da fase]
- **Duração (semanas):** [número]
- **Descrição:** [texto curto]
- **Entregáveis:**
  - [entregável]
  - [entregável]
`;

function promptOrcamento() {
  const pad = S.padrao.map(x => x.n).filter(Boolean);
  return `Você é um assistente de orçamentos de projetos de tecnologia. Vou te passar a descrição de um projeto e você deve preencher o modelo abaixo.

REGRAS
- Responda SOMENTE com o modelo preenchido em Markdown (as quatro tabelas), sem explicações e sem bloco de código.
- Mantenha exatamente os títulos e as colunas das tabelas. Adicione quantas linhas forem necessárias.
- Prazo (semanas) e Contrato (meses): números inteiros. Se a informação não existir, deixe em branco.
- Horas: apenas o número, uma linha por etapa ou entregável. Se não estiver explícito, faça uma estimativa realista.
- Infraestrutura: só custos recorrentes (ferramentas, licenças, hospedagem, assinaturas), com o valor POR MÊS em reais, apenas o número (ex.: 150 ou 150,50).
- Descontos: use "10%" para percentual ou só o número para reais, cada um na sua linha. Deixe em branco se não houver.
- Custos extras: pagos uma única vez, que não são desenvolvimento nem infraestrutura. Deixe a tabela vazia se não houver.
- NÃO inclua valor da hora, margem de lucro nem impostos: o sistema calcula.${pad.length ? `\n- Estes itens de infraestrutura já estão cadastrados no sistema, NÃO os repita: ${pad.join(', ')}.` : ''}

MODELO
${TEMPLATE_ORC}
DESCRIÇÃO DO PROJETO
[COLE AQUI O ESCOPO / BRIEFING / TRANSCRIÇÃO DA REUNIÃO]
`;
}

function promptFases() {
  const sem = num(S.projeto.semanas);
  return `Você é um especialista em gestão de projetos de tecnologia. Vou te passar a descrição de um projeto e você deve estruturá-lo em descrição e fases, preenchendo o modelo abaixo. O texto será usado em uma proposta comercial enviada ao CLIENTE.

REGRAS
- Responda SOMENTE com o modelo preenchido em Markdown, sem explicações e sem bloco de código.
- Mantenha os títulos "## Descrição do projeto" e "## Fases do projeto". Dentro da descrição use títulos de nível ### ou menor (nunca # ou ##).
- Descrição do projeto: linguagem clara e profissional, voltada ao cliente (visão geral, objetivos, público, premissas). Pode usar parágrafos, listas e negrito.
- Fases: uma por "### Fase N – Nome", em ordem de execução. Cada fase tem Duração (semanas, número inteiro), Descrição (1 a 3 frases) e Entregáveis (lista com "-").
- Use de 3 a 7 fases, com entregáveis concretos e verificáveis.${sem ? `\n- O prazo total do projeto é de ${sem} semanas: a soma das durações das fases deve ser exatamente essa.` : ''}
- NÃO inclua valores, preços nem horas de trabalho.

MODELO
${TEMPLATE_FASES}
DESCRIÇÃO DO PROJETO
[COLE AQUI O ESCOPO / BRIEFING / TRANSCRIÇÃO DA REUNIÃO]
`;
}

/* ---------- leitura ---------- */
const norm = v => String(v || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const clean = v => String(v || '').replace(/[*`_]/g, '').trim();

function parseNum(v) {
  let s = String(v || '').replace(/[^\d,.\-]/g, ''); if (!s) return '';
  if (s.includes(',') && s.includes('.')) s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (s.includes(',')) s = s.replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = parseFloat(s); return isNaN(n) ? '' : n;
}

/* Tira do texto uma seção "## Nome ..." (até o próximo # ou ##) e devolve [corpo|null, textoRestante] */
function takeSection(text, names) {
  const rx = new RegExp(`^##[ \\t]*(?:${names})[^\\n]*\\n([\\s\\S]*?)(?=^#{1,2}[ \\t]|(?![\\s\\S]))`, 'im');
  let body = null;
  text = text.replace(rx, (_, b) => { body = b.trim(); return ''; });
  return [body, text];
}

function parseFases(body) {
  const fases = []; let cur = null, mode = '';
  for (const raw of body.split('\n')) {
    const l = raw.replace(/\r/, '');
    const h = l.match(/^###\s+(.*)$/);
    if (h) {
      cur = {n: clean(h[1]).replace(/^fase\s*\d+\s*[-–—:.]?\s*/i, ''), s: '', d: '', e: []};
      fases.push(cur); mode = ''; continue;
    }
    if (!cur) continue;
    const t = clean(l); let f;
    if ((f = /^[-*]?\s*dura[cç][aã]o[^:]*:\s*(.*)$/i.exec(t))) { cur.s = parseNum(f[1]); mode = ''; }
    else if ((f = /^[-*]?\s*descri[cç][aã]o[^:]*:\s*(.*)$/i.exec(t))) { cur.d = f[1]; mode = 'd'; }
    else if ((f = /^[-*]?\s*entreg[aá]veis[^:]*:\s*(.*)$/i.exec(t))) { mode = 'e'; if (f[1]) cur.e.push(f[1]); }
    else if (mode === 'e' && /^\s*[-*+]\s+/.test(l)) { const it = clean(l.replace(/^\s*[-*+]\s+/, '')); if (it) cur.e.push(it); }
    else if (mode === 'd' && t) cur.d += ' ' + t;
  }
  return fases.filter(f => f.n || f.d || f.e.length)
              .map(f => ({n: f.n, s: f.s, d: f.d, e: f.e.join('\n')}));
}

function parseMd(text) {
  const out = {dados: {}, horas: null, extras: null, outros: null, desc: null, escopo: null, fases: null};

  let fb, db;
  [fb, text] = takeSection(text, 'fases');
  [db, text] = takeSection(text, 'descri[cç][aã]o|escopo|sobre');
  if (fb !== null) { const f = parseFases(fb); if (f.length) out.fases = f; }
  if (db) out.escopo = db;

  const tables = []; let cur = null;
  for (const raw of text.split(/\r?\n/)) {
    const l = raw.trim();
    if (l.startsWith('|')) { (cur ||= []).push(l); if (cur.length === 1) tables.push(cur); } else cur = null;
  }
  for (const t of tables) {
    const rows = t.map(l => l.replace(/^\|/, '').replace(/\|$/, '').split('|').map(clean))
                  .filter(r => !r.every(c => /^:?-{2,}:?$/.test(c)));
    if (!rows.length) continue;
    const head = rows[0].map(norm), body = rows.slice(1);
    if (head[0].startsWith('campo')) {
      for (const [k, v] of body) {
        const key = norm(k); if (!v) continue;
        if (key.includes('desconto')) {
          const n = parseNum(v), t = key + ' ' + norm(v);
          const alvo = /infra/.test(t) ? 'infra' : /desenv/.test(t) ? 'dev' : /extra/.test(t) ? 'extras' : 'geral';
          if (n !== '') (out.desc ||= {})[alvo] = {tipo: v.includes('%') ? '%' : 'R$', v: n};
        }
        else if (key.includes('projeto') || key === 'nome') out.dados.nome = v;
        else if (key.includes('cliente')) out.dados.cliente = v;
        else if (key.includes('prazo')) out.dados.semanas = parseNum(v);
        else if (key.includes('contrato')) out.dados.meses = parseNum(v);
      }
    } else if (head.some(h => h.includes('hora'))) {
      const ih = head.findIndex(h => h.includes('hora')), list = [];
      for (const r of body) { const n = r[0] || '', h = parseNum(r[ih]); if (n || h) list.push({n, h: h || 0}); }
      if (list.length) out.horas = list;
    } else if (head[0].startsWith('extra')) {
      const list = [];
      for (const r of body) { const n = r[0] || '', v = parseNum(r[1]) || 0; if (n || v) list.push({n, v}); }
      if (list.length) out.outros = list;
    } else if (head[0].includes('custo') || head.some(h => h === 'tipo')) {
      const iv = Math.max(1, head.findIndex(h => h.includes('valor'))), list = [];
      for (const r of body) { const n = r[0] || ''; if (n) list.push({n, v: parseNum(r[iv]) || 0}); }
      if (list.length) out.extras = list;
    }
  }
  return out;
}

/* Aplica só o que veio no texto (não apaga o resto do orçamento) */
function aplicarImport(text) {
  const r = parseMd(text), p = S.projeto;
  const temDados = Object.keys(r.dados).length > 0 || r.desc;
  if (!temDados && !r.horas && !r.extras && !r.outros && !r.escopo && !r.fases)
    throw new Error('Não encontrei nada para importar. Use um dos modelos: tabelas "Campo | Valor", "Etapa | Horas", "Custo | Valor por mês" ou as seções "## Descrição do projeto" e "## Fases do projeto".');

  const subst = [];
  if (r.horas && p.horas.some(x => x.n || num(x.h))) subst.push('horas de trabalho');
  if (r.outros && p.outros.length) subst.push('custos extras');
  if (r.escopo && p.escopo && p.escopo.trim()) subst.push('descrição do projeto');
  if (r.fases && p.fases.length) subst.push('fases');
  if (subst.length && !confirm(`Isso vai substituir: ${subst.join(', ')}. Continuar?`)) return null;

  const feito = [];
  if (Object.keys(r.dados).length) { Object.assign(p, r.dados); feito.push('dados do orçamento'); }
  if (r.desc) { Object.assign(p.desc, r.desc); feito.push('desconto'); }
  if (r.outros) { p.outros = r.outros; feito.push(`${r.outros.length} custo(s) extra(s)`); }
  if (r.horas) { p.horas = r.horas; feito.push(`${r.horas.length} etapa(s) de horas`); }
  if (r.extras) {
    // mesmo nome atualiza o valor e marca o item; nome novo entra no fim da lista
    r.extras.forEach(x => {
      const j = S.padrao.findIndex(y => norm(y.n) === norm(x.n));
      if (j < 0) S.padrao.push(x); else { S.padrao[j].v = x.v; p.off = p.off.filter(k => k !== j); }
    });
    feito.push(`${r.extras.length} item(ns) de infraestrutura`);
  }
  if (r.escopo) { p.escopo = r.escopo; feito.push('descrição do projeto'); }
  if (r.fases) { p.fases = r.fases; feito.push(`${r.fases.length} fase(s)`); }
  // se veio a parte que estava de fora do orçamento, volta a incluir os dois
  if ((r.horas && p.inclui === 'infra') || (r.extras && p.inclui === 'dev')) p.inclui = 'ambos';
  save(); render();
  return `Importado: ${feito.join(', ')}.`;
}

/* ---------- painel de importação (um em cada aba) ---------- */
function painelImport(host, cfg) {
  host.innerHTML = `
    <details class="imp">
      <summary>${cfg.titulo} <small>prompt para a IA + Markdown</small></summary>
      <div class="imp-b">
        <div>
          <label>1. Copie o prompt, envie para a IA e substitua <b>[COLE AQUI…]</b> pela descrição do projeto</label>
          <div class="brow">
            <button class="prim" data-a="cp">Copiar prompt</button>
            <button data-a="dl">Baixar modelo .md</button>
          </div>
        </div>
        <div>
          <label>2. Traga o resultado preenchido (arquivo ou texto colado)</label>
          <div class="brow"><input type="file" data-a="arq" accept=".md,.txt,.markdown,text/markdown,text/plain"></div>
        </div>
        <textarea data-a="txt" placeholder="${cfg.exemplo}"></textarea>
        <div class="brow" style="justify-content:space-between">
          <div class="msg" data-a="msg" style="margin:0"></div>
          <button class="prim" data-a="ok">Importar</button>
        </div>
      </div>
    </details>`;
  const q = a => host.querySelector(`[data-a="${a}"]`);
  const msg = (t, c) => { q('msg').textContent = t; q('msg').className = 'msg ' + (c || ''); };

  q('cp').onclick = async () => {
    try { await navigator.clipboard.writeText(cfg.prompt()); q('cp').textContent = 'Copiado ✓'; }
    catch { q('txt').value = cfg.prompt(); msg('Não consegui copiar automaticamente: o prompt foi colocado na caixa abaixo. Copie e depois apague.', 'err'); }
    setTimeout(() => q('cp').textContent = 'Copiar prompt', 1500);
  };
  q('dl').onclick = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([cfg.template], {type: 'text/markdown'}));
    a.download = cfg.arquivo; a.click(); URL.revokeObjectURL(a.href);
  };
  q('arq').onchange = async e => { const f = e.target.files[0]; if (f) { q('txt').value = await f.text(); msg(`Arquivo "${f.name}" carregado. Clique em Importar.`, 'ok'); } };
  q('ok').onclick = () => {
    const t = q('txt').value.trim();
    if (!t) return msg('Envie um arquivo ou cole o texto preenchido.', 'err');
    try {
      const m = aplicarImport(t);
      if (m === null) return;
      q('txt').value = ''; q('arq').value = ''; msg(m, 'ok');
      setTimeout(() => { host.querySelector('details').open = false; }, 1200);
    } catch (e) { msg(e.message, 'err'); }
  };
}

painelImport($('imp-etapas'), {
  titulo: 'Importar etapas com IA', prompt: promptFases, template: TEMPLATE_FASES, arquivo: 'modelo-etapas.md',
  exemplo: '## Descrição do projeto&#10;…&#10;## Fases do projeto&#10;### Fase 1 – Descoberta&#10;- **Duração (semanas):** 2&#10;…'
});
painelImport($('imp-orc'), {
  titulo: 'Importar orçamento com IA', prompt: promptOrcamento, template: TEMPLATE_ORC, arquivo: 'modelo-orcamento.md',
  exemplo: '| Campo | Valor |&#10;|---|---|&#10;| Projeto | Site institucional |&#10;…'
});
