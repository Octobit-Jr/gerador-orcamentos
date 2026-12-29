/* Desenho da tela */
const quero = new Set();   // marcados na tela inicial

function marcarQuero() {
  document.querySelectorAll('[data-quero]').forEach(b => {
    const on = quero.has(b.dataset.quero);
    b.classList.toggle('on', on); b.setAttribute('aria-pressed', on);
  });
  $('seguir').disabled = !quero.size;
}

function render() {
  const p = S.projeto;
  $('projeto').value = p.nome; $('cliente').value = p.cliente;
  $('escopo').value = p.escopo || '';
  // fases quando há desenvolvimento, manutenção quando há infraestrutura
  const temDev = p.inclui !== 'infra', temInfra = p.inclui !== 'dev';
  $('manutencao').value = p.manutencao || '';
  $('sd-manut').hidden = !temInfra;
  $('sd-fases').hidden = !temDev;
  $('sd-imp-etapas').hidden = !temDev;
  $('sl-etapas').textContent = !temDev ? 'Manutenção' : temInfra ? 'Fases e manutenção' : 'Etapas do projeto';
  ['email','telefone','site','cnpj','endereco'].forEach(k => $('e_'+k).value = S.cfg.empresa[k] || '');
  $('validade').value = p.validade; $('condicoes').value = p.condicoes || '';
  $('descUnico').value = p.descUnico || ''; $('descMensal').value = p.descMensal || ''; $('pagamento').value = p.pagamento || '';
  $('semanas').value = p.semanas; $('meses').value = p.meses;
  $('vh').value = S.cfg.vh; $('margem').value = S.cfg.margem; $('imposto').value = S.cfg.imposto;
  Object.entries(p.desc).forEach(([k, d]) => { $(`desc-${k}-tipo`).value = d.tipo; $(`desc-${k}-v`).value = d.v; });
  $('inicio').hidden = !!p.tipoEscolhido;
  $('app').hidden = !p.tipoEscolhido;
  document.querySelector('header').hidden = !p.tipoEscolhido;   // a tela inicial tem o próprio logo
  marcarQuero();
  $('mudarTipo').textContent = 'Tipo: ' + {ambos:'Desenvolvimento + Infraestrutura', dev:'Só desenvolvimento', infra:'Só infraestrutura'}[p.inclui] + ' · mudar';
  $('sd-horas').hidden = p.inclui === 'infra';
  $('sd-custos').hidden = p.inclui === 'dev';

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
      <input class="a-n" type="text" placeholder="Nome (ex.: hospedagem)" value="${esc(x.n)}" data-k="padrao" data-i="${i}" data-f="n">
      <input class="a-v" type="number" min="0" step="0.01" placeholder="R$ / mês" value="${x.v||''}" data-k="padrao" data-i="${i}" data-f="v">
      <button class="del a-d" data-del="padrao" data-i="${i}" title="Excluir item de infraestrutura">✕</button>
    </div>`).join('') : '<div class="hint">Nenhum item de infraestrutura. Clique em + para adicionar.</div>';

  $('outros').innerHTML = p.outros.length ? p.outros.map((x,i)=>`
    <div class="row r-cost">
      <input class="a-n" type="text" placeholder="Nome (só para seu controle)" value="${esc(x.n)}" data-k="outros" data-i="${i}" data-f="n">
      <input class="a-v" type="number" min="0" step="0.01" placeholder="R$" value="${x.v||''}" data-k="outros" data-i="${i}" data-f="v">
      <button class="del a-d" data-del="outros" data-i="${i}" title="Remover">✕</button>
    </div>`).join('') : '';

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

  const linha = (a, b) => `<div><span>${a}</span><span>${b}</span></div>`;
  const interno = [
    q.temDev ? [`Mão de obra (${q.horas.toLocaleString('pt-BR')} h)`, brl(q.mao)] : null,
    q.temInfra ? [`Infraestrutura (${brl(q.cInfra)} × ${q.meses})`, brl(q.cInfra*q.meses)] : null,
    q.cExtras ? ['Custos extras', brl(q.cExtras)] : null,
    [`Margem de lucro (${q.margem}%)`, brl(q.lucro)],
    [`Impostos (${q.imposto}%)`, brl(q.impVal)]
  ].filter(Boolean);
  $('sum').innerHTML = '<p class="sum-k">Composição interna (não vai para o PDF)</p>'
    + interno.map(([a, b]) => linha(a, b)).join('');
  $('tab-res').innerHTML = tabelaResumo(q, 'res');
  $('tab-res-orc').innerHTML = tabelaResumo(q, 'res');
  $('final').textContent = brl(q.total);
  $('split').innerHTML = `
    <div><span>Desenvolvimento</span><b>${brl(q.finalDev)}</b><small>pagamento único</small></div>
    ${q.finalExtras ? `<div><span>Custos extras</span><b>${brl(q.finalExtras)}</b><small>pagamento único</small></div>` : ''}
    <div><span>Infraestrutura</span><b>${brl(q.finalMensal)}</b><small>${q.meses ? `× ${q.meses} = ${brl(q.finalMensal*q.meses)}` : 'sem contrato definido'}</small></div>`;

  const info = [];
  if (q.semanas && q.horas) info.push(`≈ ${(q.horas/q.semanas).toLocaleString('pt-BR',{maximumFractionDigits:1})} h de trabalho por semana.`);
  if (q.horas) info.push(`Desenvolvimento equivale a ${brl(q.finalDev/q.horas)} por hora.`);
  if (q.itens.length && !q.meses) info.push('<span class="warn">Há custo de infraestrutura, mas o tempo de contrato está zerado.</span>');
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
  set('custos', q.itens.length ? `${q.itens.length} item(ns) · ${brl(q.cInfra)}/mês` : 'Nenhum custo', q.itens.length);
  set('outros', q.cExtras ? `${q.extras.length} item(ns) · ${brl(q.cExtras)}` : 'Nenhum', q.cExtras);
  [['dev', q.dDev], ['infra', q.dInfra], ['extras', q.dExtras], ['geral', q.dGeral]]
    .forEach(([k, d]) => set('desc-' + k, d ? `− ${brl(d)}` : 'Sem desconto', d));
  const palavras = (p.escopo || '').trim() ? p.escopo.trim().split(/\s+/).length : 0;
  set('escopo', palavras ? `${palavras} palavras` : 'Vazia', palavras);
  set('fases', q.fases.length ? `${q.fases.length} fase(s) · ${q.semanasFases} semana(s)` : 'Nenhuma fase', q.fases.length);
  const temManut = !!(p.manutencao || '').trim();
  set('manut', temManut ? (p.manutencao === MANUTENCAO_PADRAO ? 'Texto padrão' : 'Personalizado') : 'Vazio', temManut);
  set('emp', [e.email, e.site].filter(Boolean).join(' · ') || 'Não preenchido', e.email);
  const padrao = p.descUnico === DESC_UNICO_PADRAO && p.descMensal === DESC_MENSAL_PADRAO && p.pagamento === PAGAMENTO_PADRAO;
  set('txt', padrao ? 'Texto padrão' : 'Personalizado', true);
  set('cond', `Validade ${Math.round(num(p.validade))} dias${p.condicoes === CONDICOES_PADRAO ? ' · texto padrão' : ' · personalizado'}`, true);
}

// descrições obrigatórias que ainda não foram preenchidas
function faltaDescrever(q) {
  const L = [];
  if (q.temDev && !q.fases.length) L.push('Etapas: adicione as fases do projeto');
  if (q.temInfra && !(q.p.manutencao || '').trim()) L.push('Manutenção: descreva as características');
  return L;
}

const textosPadrao = p => p.descUnico === DESC_UNICO_PADRAO && p.descMensal === DESC_MENSAL_PADRAO
  && p.pagamento === PAGAMENTO_PADRAO && p.condicoes === CONDICOES_PADRAO;

function stepper(q) {
  const p = S.projeto;
  const ok = {
    dados: !!(p.nome && p.nome.trim()),
    orc: q.horas > 0 || q.itens.length > 0 || q.extras.length > 0,
    etapas: !faltaDescrever(q).length,
    cfg: true,   // já vem com texto padrão
    gerar: !!p.pdfFeito
  };
  const txt = {dados: ['Pendente', 'Pronto'], orc: ['Pendente', 'Pronto'], etapas: ['Pendente', 'Pronto'], cfg: ['', textosPadrao(p) ? 'Texto padrão' : 'Personalizado'], gerar: ['Aguardando', 'Gerado']};
  document.querySelectorAll('.st').forEach((b, i) => {
    const k = b.dataset.tab;
    b.classList.toggle('done', ok[k]);
    b.querySelector('.sc').textContent = ok[k] ? '✓' : String(i + 1);
    b.querySelector('small').textContent = txt[k][ok[k] ? 1 : 0];
  });
  const falta = [];
  if (!ok.dados) falta.push(['dados', 'Dados: preencha o nome do projeto']);
  if (!ok.orc) falta.push(['orc', 'Orçamento: preencha as horas ou os custos']);
  faltaDescrever(q).forEach(t => falta.push(['etapas', t]));
  $('pend').innerHTML = falta.length
    ? falta.map(([k, t]) => `<span data-goto="${k}">${t}</span>`).join('')
    : '<span class="okk">Tudo certo: pode gerar o PDF.</span>';
}
