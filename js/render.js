/* Desenho da tela */
const tipoSel = (x, k, i) => `<select class="a-t ${x.t==='m'?'t-m':''}" data-k="${k}" data-i="${i}" data-f="t">
  <option value="u" ${x.t!=='m'?'selected':''}>Único</option><option value="m" ${x.t==='m'?'selected':''}>Mensal</option></select>`;

function render() {
  const p = S.projeto;
  $('projeto').value = p.nome; $('cliente').value = p.cliente;
  $('escopo').value = p.escopo || '';
  ['email','telefone','site','cnpj','endereco'].forEach(k => $('e_'+k).value = S.cfg.empresa[k] || '');
  $('validade').value = p.validade; $('condicoes').value = p.condicoes || '';
  $('descUnico').value = p.descUnico || ''; $('descMensal').value = p.descMensal || ''; $('pagamento').value = p.pagamento || '';
  document.querySelectorAll('[data-etapas]').forEach(b => b.classList.toggle('on', (b.dataset.etapas === '1') === !!p.etapas));
  $('etapasBody').hidden = !p.etapas;
  $('etapasOff').hidden = !!p.etapas;
  $('semanas').value = p.semanas; $('meses').value = p.meses;
  $('vh').value = S.cfg.vh; $('margem').value = S.cfg.margem; $('imposto').value = S.cfg.imposto;
  $('descTipo').value = p.desc.tipo; $('descVal').value = p.desc.v;

  $('fases').innerHTML = p.fases.length ? p.fases.map((x,i)=>`
    <div class="fase">
      <div class="fase-h">
        <b class="fn">${i+1}</b>
        <input type="text" placeholder="Nome da fase (ex.: Descoberta)" value="${esc(x.n||'')}" data-k="fases" data-i="${i}" data-f="n">
        <input type="number" class="f-s" min="0" step="1" placeholder="Sem." title="Duração em semanas" value="${x.s===0||x.s?x.s:''}" data-k="fases" data-i="${i}" data-f="s">
        <span class="f-u">sem.</span>
        <button class="mv" data-mv="fases" data-i="${i}" data-dir="-1" title="Subir">↑</button>
        <button class="mv" data-mv="fases" data-i="${i}" data-dir="1" title="Descer">↓</button>
        <button class="del" data-del="fases" data-i="${i}" title="Remover fase">✕</button>
      </div>
      <textarea rows="2" placeholder="Descrição da fase" data-k="fases" data-i="${i}" data-f="d">${esc(x.d||'')}</textarea>
      <textarea rows="3" placeholder="Entregáveis (um por linha)" data-k="fases" data-i="${i}" data-f="e">${esc(x.e||'')}</textarea>
    </div>`).join('') : '<div class="hint">Nenhuma fase ainda. Clique em + ou use o botão Importar para a IA estruturar as fases.</div>';

  $('horas').innerHTML = p.horas.map((x,i)=>`
    <div class="row r-hours">
      <input class="a-n" type="text" placeholder="Etapa / tarefa" value="${esc(x.n)}" data-k="horas" data-i="${i}" data-f="n">
      <input class="a-h" type="number" min="0" step="0.25" placeholder="Horas" value="${x.h||''}" data-k="horas" data-i="${i}" data-f="h">
      <button class="del a-d" data-del="horas" data-i="${i}" title="Remover">✕</button>
    </div>`).join('');

  $('padrao').innerHTML = S.padrao.length ? S.padrao.map((x,i)=>`
    <div class="row r-std">
      <input class="a-c" type="checkbox" ${p.off.includes(i)?'':'checked'} data-chk="${i}">
      <input class="a-n" type="text" placeholder="Nome do custo" value="${esc(x.n)}" data-k="padrao" data-i="${i}" data-f="n">
      <input class="a-v" type="number" min="0" step="0.01" placeholder="Valor" value="${x.v||''}" data-k="padrao" data-i="${i}" data-f="v">
      ${tipoSel(x,'padrao',i)}
      <button class="del a-d" data-del="padrao" data-i="${i}" title="Excluir custo padrão">✕</button>
    </div>`).join('') : '<div class="hint">Nenhum custo padrão. Clique em + para definir.</div>';

  $('extras').innerHTML = p.extras.length ? p.extras.map((x,i)=>`
    <div class="row r-cost">
      <input class="a-n" type="text" placeholder="Nome do custo" value="${esc(x.n)}" data-k="extras" data-i="${i}" data-f="n">
      <input class="a-v" type="number" min="0" step="0.01" placeholder="Valor" value="${x.v||''}" data-k="extras" data-i="${i}" data-f="v">
      ${tipoSel(x,'extras',i)}
      <button class="del a-d" data-del="extras" data-i="${i}" title="Remover">✕</button>
    </div>`).join('') : '<div class="hint">Clique em + para adicionar um custo (nome, valor e se é único ou mensal).</div>';

  calc();
}

function calc() {
  const q = quote();
  $('totH').innerHTML = `${q.horas.toLocaleString('pt-BR')} h × ${brl(q.vh)} = <b>${brl(q.mao)}</b>`;
  $('totF').innerHTML = q.fases.length ? `Total das fases: <b>${q.semanasFases} semana${q.semanasFases===1?'':'s'}</b>${num(S.projeto.semanas) ? '' : ' (usado como prazo do projeto)'}` : '';
  $('meta').innerHTML = [
    q.semanas ? `${q.semanas} semana${q.semanas>1?'s':''} de projeto` : '',
    q.meses ? `Contrato de ${q.meses} ${q.meses>1?'meses':'mês'}` : ''
  ].filter(Boolean).map(t=>`<span class="pill">${t}</span>`).join('');

  const lines = [
    [`Mão de obra (${q.horas.toLocaleString('pt-BR')} h)`, brl(q.mao)],
    ['Custos únicos', brl(q.cUnico)],
    [`Custos mensais (${brl(q.cMensal)} × ${q.meses})`, brl(q.cMensal*q.meses)],
    ['Subtotal', brl(q.sub)],
    [`Margem de lucro (${q.margem}%)`, brl(q.lucro)],
    [`Impostos (${q.imposto}%)`, brl(q.impVal)]
  ];
  if (q.desconto) lines.push(['Desconto', '− '+brl(q.desconto)]);
  $('sum').innerHTML = lines.map(([a,b])=>`<div><span>${a}</span><span>${b}</span></div>`).join('');
  $('final').textContent = brl(q.total);
  $('split').innerHTML = `
    <div><span>Pagamento único</span><b>${brl(q.finalUnico)}</b><small>implantação / projeto</small></div>
    <div><span>Mensalidade</span><b>${brl(q.finalMensal)}</b><small>${q.meses ? `× ${q.meses} = ${brl(q.finalMensal*q.meses)}` : 'sem contrato definido'}</small></div>`;

  const info = [];
  if (q.semanas && q.horas) info.push(`≈ ${(q.horas/q.semanas).toLocaleString('pt-BR',{maximumFractionDigits:1})} h de trabalho por semana.`);
  if (q.horas) info.push(`Pagamento único equivale a ${brl(q.finalUnico/q.horas)} por hora.`);
  if (q.mensais.length && !q.meses) info.push('<span class="warn">Há custos mensais, mas o tempo de contrato está zerado.</span>');
  $('info').innerHTML = info.join('<br>');
  $('final1').textContent = brl(q.total);
  resumos(q); stepper(q);
  window._q = q;
}

/* Texto-resumo de cada seção (mostrado quando fechada) e estado das etapas */
function resumos(q) {
  const p = S.projeto, c = S.cfg, e = c.empresa;
  const set = (id, txt, ok) => { const el = $('s-' + id); el.textContent = txt; el.classList.toggle('ok', !!ok); };
  const dados = [p.nome, p.cliente].filter(Boolean).join(' — ');
  set('dados', dados ? `${dados}${q.semanas ? ' · ' + q.semanas + ' sem.' : ''}${q.meses ? ' · ' + q.meses + ' meses' : ''}` : 'Não preenchido', dados);
  set('taxas', `${brl(q.vh)}/h · margem ${q.margem}% · impostos ${q.imposto}%`, true);
  set('horas', q.horas ? `${q.horas.toLocaleString('pt-BR')} h · ${brl(q.mao)}` : 'Nenhuma hora', q.horas);
  const nCustos = q.unicos.length + q.mensais.length;
  set('custos', nCustos ? `${nCustos} item(ns) · único ${brl(q.cUnico)} · mensal ${brl(q.cMensal)}` : 'Nenhum custo', nCustos);
  set('desc', q.desconto ? `− ${brl(q.desconto)}` : 'Sem desconto', q.desconto);
  const palavras = (p.escopo || '').trim() ? p.escopo.trim().split(/\s+/).length : 0;
  set('escopo', palavras ? `${palavras} palavras` : 'Vazia', palavras);
  set('fases', q.fases.length ? `${q.fases.length} fase(s) · ${q.semanasFases} semana(s)` : 'Nenhuma fase', q.fases.length);
  set('emp', [e.email, e.site].filter(Boolean).join(' · ') || 'Não preenchido', e.email);
  const padrao = p.descUnico === DESC_UNICO_PADRAO && p.descMensal === DESC_MENSAL_PADRAO && p.pagamento === PAGAMENTO_PADRAO;
  set('txt', padrao ? 'Texto padrão' : 'Personalizado', true);
  set('cond', `Validade ${Math.round(num(p.validade))} dias${p.condicoes === CONDICOES_PADRAO ? ' · texto padrão' : ' · personalizado'}`, true);
}

function stepper(q) {
  const p = S.projeto;
  const ok = {
    orc: !!(p.nome && p.nome.trim() && q.horas > 0),
    etapas: !p.etapas || q.fases.length > 0,
    cfg: !!p.cfgVisto,
    gerar: !!p.pdfFeito
  };
  const txt = {orc: ['Pendente', 'Pronto'], etapas: ['Pendente', p.etapas ? 'Pronto' : 'Não incluída'], cfg: ['Para conferir', 'Conferido'], gerar: ['Aguardando', 'Gerado']};
  document.querySelectorAll('.st').forEach((b, i) => {
    const k = b.dataset.tab;
    b.classList.toggle('done', ok[k]);
    b.querySelector('.sc').textContent = ok[k] ? '✓' : String(i + 1);
    b.querySelector('small').textContent = txt[k][ok[k] ? 1 : 0];
  });
  const falta = [];
  if (!ok.orc) falta.push(['orc', 'Orçamento: preencha o nome do projeto e as horas']);
  if (!ok.etapas) falta.push(['etapas', 'Etapas: adicione as fases (ou escolha "Não, só o orçamento")']);
  if (!ok.cfg) falta.push(['cfg', 'Textos e condições: confira os textos do PDF']);
  $('pend').innerHTML = falta.length
    ? falta.map(([k, t]) => `<span data-goto="${k}">${t}</span>`).join('')
    : '<span class="okk">Tudo certo: pode gerar o PDF.</span>';
}
