/* PDF da proposta para o cliente (impressão do navegador → "Salvar como PDF")
   Páginas: capa · sobre o projeto · fases · cronograma · investimento · condições · contracapa */

const cssStr = s => String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ');

/* Regras de página (rodapé com contato e "Página X de Y" nas páginas internas; capas sem margem) */
function pageCss(e) {
  const l1 = ['OctoBit Jr.', e.cnpj ? 'CNPJ ' + e.cnpj : '', e.email, e.telefone, e.site].filter(Boolean).join('  ·  ');
  const l2 = e.endereco || '';
  const foot = [l1, l2].filter(Boolean).map(cssStr).join('\\A ');
  const box = 'font:7.5pt/1.5 Roboto,Arial,sans-serif; color:#666; border-top:1.5px solid #761bef; padding-top:2.5mm; vertical-align:top; white-space:pre-line;';
  return `
@page { size:A4; margin:16mm 16mm 24mm;
  @bottom-left  { content:"${foot}"; ${box} width:78%; }
  @bottom-right { content:"Página " counter(page) " de " counter(pages); ${box} width:22%; text-align:right; }
}
@page cover { margin:0; @bottom-left { content:none; border:none; } @bottom-right { content:none; border:none; } }`;
}

function buildPrint() {
  const q = quote(), p = q.p, e = S.cfg.empresa;
  const logo = document.querySelector('header img').src;
  const hoje = new Date().toLocaleDateString('pt-BR', {day:'numeric', month:'long', year:'numeric'});
  const validade = Math.round(num(p.validade));
  const sem = q.semanas;
  const prazo = sem ? `${sem} semana${sem > 1 ? 's' : ''}` : '';
  const contrato = q.meses ? `${q.meses} ${q.meses > 1 ? 'meses' : 'mês'}` : '';
  const nome = p.nome || 'Projeto';
  const semFase = f => f.s ? `${f.s} semana${f.s > 1 ? 's' : ''}` : '';
  let n = 0; const num2 = () => String(++n).padStart(2, '0');
  const head = (titulo, kicker) => `<div class="sh"><span class="sh-n">${num2()}</span><div><small>${kicker}</small><h2>${titulo}</h2></div></div>`;

  /* ---- capa ---- */
  const capa = `
  <section class="cover">
    <div class="cv-top"><img src="${logo}" alt="OctoBit Jr."></div>
    <div class="cv-mid">
      <div class="cv-k">Proposta comercial</div>
      <h1>${esc(nome)}</h1>
      <div class="cv-line"></div>
      ${p.cliente ? `<div class="cv-for">Preparada para<b>${esc(p.cliente)}</b></div>` : ''}
    </div>
    <div class="cv-bot">
      <div><span>Emissão</span>${hoje}</div>
      ${validade ? `<div><span>Validade</span>${validade} dias</div>` : ''}
      ${prazo ? `<div><span>Prazo</span>${prazo}</div>` : ''}
    </div>
  </section>`;

  /* ---- sobre o projeto ---- */
  const cards = [['Cliente', p.cliente], ['Projeto', nome], ['Prazo de execução', prazo], ['Vigência do contrato', contrato]].filter(x => x[1]);
  const sobre = `
  <section class="sec">
    ${head('Sobre o projeto', 'Visão geral')}
    <div class="cards">${cards.map(([k, v]) => `<div class="ci"><span>${k}</span><b>${esc(v)}</b></div>`).join('')}</div>
    ${p.escopo && p.escopo.trim() ? `<div class="md">${mdToHtml(p.escopo)}</div>` : ''}
  </section>`;

  /* ---- fases ---- */
  const fases = q.fases.length ? `
  <section class="sec">
    ${head('Fases do projeto', 'Como vamos executar')}
    ${q.fases.map((f, i) => `
      <div class="fz">
        <div class="fz-n">${i + 1}</div>
        <div class="fz-b">
          <div class="fz-t"><h3>${esc(f.n)}</h3>${f.s ? `<span class="pill">${semFase(f)}</span>` : ''}</div>
          ${f.d ? `<p>${esc(f.d)}</p>` : ''}
          ${f.e.length ? `<div class="fz-k">Entregáveis</div><ul>${f.e.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
        </div>
      </div>`).join('')}
  </section>` : '';

  /* ---- manutenção (sempre que há infraestrutura) ---- */
  const manut = q.temInfra && (p.manutencao || '').trim() ? `
  <section class="sec">
    ${head('Manutenção', 'Características do serviço')}
    <div class="md">${mdToHtml(p.manutencao)}</div>
  </section>` : '';

  /* ---- cronograma ---- */
  let crono = '';
  if (q.fases.some(f => f.s)) {
    const tot = Math.max(q.semanasFases, q.semanas) || 1, passo = Math.ceil(tot / 16);
    crono = `
  <section class="sec">
    ${head('Cronograma', 'Linha do tempo')}
    <div class="gt" style="--w:${tot}">
      <div class="gt-row gt-head"><div class="gt-l">Semana</div><div class="gt-g">${Array.from({length: tot}, (_, k) => `<span>${k % passo === 0 ? k + 1 : ''}</span>`).join('')}</div></div>
      ${q.fases.map((f, i) => `<div class="gt-row"><div class="gt-l"><b>${i + 1}</b>${esc(f.n)}</div><div class="gt-g gt-bars">${f.s ? `<i style="grid-column:${f.ini + 1} / span ${f.s}"></i>` : ''}</div></div>`).join('')}
    </div>
    <table class="tb">
      <thead><tr><th>Fase</th><th>Início</th><th>Término</th><th class="r">Duração</th></tr></thead>
      <tbody>
        ${q.fases.map((f, i) => `<tr><td><b>${i + 1}.</b> ${esc(f.n)}</td><td>${f.s ? 'Semana ' + (f.ini + 1) : '—'}</td><td>${f.s ? 'Semana ' + (f.ini + f.s) : '—'}</td><td class="r">${semFase(f) || '—'}</td></tr>`).join('')}
        <tr class="sum"><td colspan="3">Prazo total</td><td class="r">${q.semanasFases} semana${q.semanasFases > 1 ? 's' : ''}</td></tr>
      </tbody>
    </table>
  </section>`;
  }

  /* ---- investimento ---- */
  const fill = t => String(t || '').replace(/\{semanas\}/g, prazo || 'o prazo combinado').replace(/\{meses\}/g, contrato || 'todo o período do contrato');
  const md1 = t => t && t.trim() ? mdToHtml(fill(t)) : '';
  // presença de cada parte pelo preço cheio, para um desconto de 100% não sumir com o bloco
  const temDev = q.devBruto > 0, temMensal = q.infraMBruto > 0, temExtras = q.extrasBruto > 0;
  const soInfra = temMensal && !temDev;
  const txtMensal = soInfra && p.descMensal === DESC_MENSAL_PADRAO ? DESC_MENSAL_SO_INFRA : p.descMensal;
  // textos padrão: mostra só o que se aplica a este orçamento (textos editados saem como estão)
  let pagamento = p.pagamento || '', condicoes = p.condicoes || '';
  if (pagamento === PAGAMENTO_PADRAO) {
    if (!temDev && !temExtras) pagamento = pagamento.replace(/\n- \*\*Projeto:\*\*.*/, '');
    if (!temDev) pagamento = pagamento.replace('a partir da entrega do projeto', 'a partir da assinatura do contrato');
    if (!temMensal) pagamento = pagamento.replace(/\n- \*\*Mensalidade:\*\*.*/, '');
  }
  if (condicoes === CONDICOES_PADRAO && !temMensal) condicoes = condicoes.replace(/\n- O valor total do contrato já considera a mensalidade.*/, '');
  // abaixo do valor de um item com desconto (próprio ou geral): valor cheio e desconto
  const abaixo = (cheio, final, rotulo = 'Valor sem desconto') => cheio - final > 0.005
    ? `<small>${rotulo}: ${brl(cheio)}</small><small class="dc">Desconto: − ${brl(cheio - final)}</small>` : '';
  const nota = [temMensal && q.meses ? `Em um contrato de ${contrato}, a mensalidade corresponde a todo o período de vigência e já compõe o valor total do contrato.` : '',
                validade ? `Proposta válida por ${validade} dias a partir de ${hoje}.` : ''].filter(Boolean).join(' ');
  const inv = `
  <section class="sec">
    ${head('Investimento', 'Valores da proposta')}

    ${temDev ? `
    <div class="vb">
      <div class="vb-l"><span class="chip">Pagamento único</span><h3>Desenvolvimento</h3>${md1(p.descUnico)}</div>
      <div class="vb-r"><b>${brl(q.finalDev)}</b>${abaixo(q.devBruto, q.finalDev)}</div>
    </div>` : ''}
    ${temMensal ? `
    <div class="vb">
      <div class="vb-l"><span class="chip chip-g">${q.meses ? `${q.meses} mensalidades` : 'Recorrente'}</span><h3>Infraestrutura</h3>${md1(txtMensal)}</div>
      <div class="vb-r"><b>${brl(q.finalMensal)}</b><small>por mês</small>${q.meses ? `<small>${q.meses} × ${brl(q.finalMensal)} = <strong>${brl(q.finalMensal * q.meses)}</strong></small>` : ''}${abaixo(q.infraBruto, q.finalInfra, 'No contrato, sem desconto')}</div>
    </div>` : ''}

    ${temExtras ? `
    <div class="vb">
      <div class="vb-l"><span class="chip">Pagamento único</span><h3>Custos extras</h3></div>
      <div class="vb-r"><b>${brl(q.finalExtras)}</b>${abaixo(q.extrasBruto, q.finalExtras)}</div>
    </div>` : ''}

    <div class="rs">
      <h3 class="sub">Resumo do investimento</h3>
      ${tabelaResumo(q, 'tb')}
      <div class="grand"><span>Valor total do contrato</span><b>${brl(q.total)}</b></div>
      ${nota ? `<p class="note">${nota}</p>` : ''}
    </div>

    ${pagamento.trim() ? `<div class="pay"><h3 class="sub">Formas de pagamento</h3><div class="md">${mdToHtml(fill(pagamento))}</div></div>` : ''}
  </section>`;

  /* ---- condições, próximos passos e aceite ---- */
  const passos = ['Aprovação da proposta', 'Assinatura do contrato', 'Reunião de kick-off', 'Início da execução'];
  const cond = `
  <section class="sec">
    ${head('Condições e próximos passos', 'Para avançarmos')}
    ${condicoes.trim() ? `<div class="md">${mdToHtml(condicoes)}</div>` : ''}
    <h3 class="sub">Próximos passos</h3>
    <div class="steps">${passos.map((s, i) => `<div><b>${i + 1}</b><span>${s}</span></div>`).join('')}</div>
    <h3 class="sub">Aceite da proposta</h3>
    <div class="sign">
      <div><i></i><b>${esc(p.cliente || 'Contratante')}</b><small>Contratante · data ___/___/______</small></div>
      <div><i></i><b>OctoBit Jr.</b><small>Contratada${e.cnpj ? ' · CNPJ ' + esc(e.cnpj) : ''}</small></div>
    </div>
  </section>`;

  /* ---- contracapa ---- */
  const info = [['E-mail', e.email], ['Telefone', e.telefone], ['Site', e.site], ['Endereço', e.endereco], ['CNPJ', e.cnpj]].filter(x => x[1]);
  const fim = `
  <section class="back">
    <div class="cv-top"><img src="${logo}" alt="OctoBit Jr."></div>
    <div class="cv-mid">
      <div class="cv-k">Vamos construir juntos</div>
      <h1>Obrigado!</h1>
      <div class="cv-line"></div>
      <p class="bk-t">Ficaremos felizes em tirar qualquer dúvida e em transformar este projeto em realidade.</p>
    </div>
    <div class="bk-c">${info.map(([k, v]) => `<div><span>${k}</span>${esc(v)}</div>`).join('')}</div>
  </section>`;

  let st = document.getElementById('pstyle');
  if (!st) { st = document.createElement('style'); st.id = 'pstyle'; document.head.appendChild(st); }
  st.textContent = pageCss(e);
  $('print').innerHTML = capa + sobre + fases + manut + crono + inv + cond + fim;
}

$('pdf').onclick = () => {
  const falta = faltaDescrever(quote());
  if (falta.length) { alert('Antes de gerar o PDF:\n\n' + falta.join('\n')); irPara('etapas'); return; }
  buildPrint();
  const t = document.title;
  document.title = `Proposta - ${S.projeto.nome || 'Projeto'}${S.projeto.cliente ? ' - ' + S.projeto.cliente : ''}`;
  window.addEventListener('afterprint', () => { document.title = t; }, {once: true});
  S.projeto.pdfFeito = true; save(); calc();
  window.print();
};
