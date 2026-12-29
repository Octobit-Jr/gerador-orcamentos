/* Cálculo do orçamento */
// Monta todos os números do orçamento. Será a fonte de dados do PDF no futuro.
function quote() {
  const p = S.projeto, c = S.cfg;
  const temDev = p.inclui !== 'infra', temInfra = p.inclui !== 'dev';
  const horas = temDev ? p.horas.reduce((a,x)=>a+num(x.h),0) : 0;
  const mao = horas * num(c.vh);
  const meses = Math.max(0, Math.round(num(p.meses)));
  const fases = (temDev ? p.fases || [] : []).filter(x => x.n || x.d || x.e).map(x => ({
    n: x.n || 'Fase', d: x.d || '', s: Math.max(0, num(x.s)),
    e: String(x.e || '').split('\n').map(z => z.replace(/^\s*[-*•]\s*/, '').trim()).filter(Boolean)
  }));
  let ini = 0; fases.forEach(f => { f.ini = ini; ini += f.s; });
  const semanasFases = ini;
  const semanas = Math.max(0, num(p.semanas)) || semanasFases;
  const itens = (temInfra ? S.padrao.filter((x,i)=>!p.off.includes(i)) : [])
    .map(x=>({n:x.n||'Custo', v:num(x.v)})).filter(x=>x.v);
  const cInfra = itens.reduce((a,x)=>a+x.v,0);   // infra: um só custo, mensal
  const extras = p.outros.map(x=>({n:x.n||'Extra', v:num(x.v)})).filter(x=>x.v);
  const cExtras = extras.reduce((a,x)=>a+x.v,0); // extras: pagamento único
  const sub = mao + cInfra*meses + cExtras;
  const mg = num(c.margem)/100, imp = Math.min(num(c.imposto),99)/100;
  const f = (1+mg)/(1-imp);
  const bruto = sub*f, lucro = sub*mg, impVal = bruto - sub - lucro;
  // preço cheio (com margem e impostos) de cada custo
  const devBruto = mao*f, infraMBruto = cInfra*f, infraBruto = infraMBruto*meses, extrasBruto = cExtras*f;
  // um desconto por custo e, depois, o geral
  const tirar = (base, d) => Math.min(base, d.tipo==='%' ? base*Math.min(num(d.v),100)/100 : num(d.v));
  const dDev = tirar(devBruto, p.desc.dev), dInfra = tirar(infraBruto, p.desc.infra), dExtras = tirar(extrasBruto, p.desc.extras);
  const liquido = bruto - dDev - dInfra - dExtras;
  const dGeral = tirar(liquido, p.desc.geral);
  const kg = liquido ? (liquido-dGeral)/liquido : 1;
  const finalDev = (devBruto-dDev)*kg, finalExtras = (extrasBruto-dExtras)*kg;
  const finalMensal = infraMBruto * (infraBruto ? (infraBruto-dInfra)/infraBruto : 1) * kg;
  const finalInfra = finalMensal*meses;
  const desconto = dDev + dInfra + dExtras + dGeral;
  const total = finalDev + finalInfra + finalExtras;
  return {p,fases,semanasFases,temDev,temInfra,horas,mao,meses,semanas,itens,cInfra,extras,cExtras,sub,lucro,impVal,bruto,
          devBruto,infraMBruto,infraBruto,extrasBruto,dDev,dInfra,dExtras,dGeral,liquido,desconto,
          finalDev,finalInfra,finalMensal,finalExtras,total,
          margem:num(c.margem), imposto:num(c.imposto), vh:num(c.vh)};
}

// resumo item a item: valor cheio, desconto e valor final de cada custo
function linhasResumo(q) {
  return [
    {r: 'Desenvolvimento', v: q.devBruto, d: q.dDev},
    {r: 'Infraestrutura', v: q.infraBruto, d: q.dInfra, obs: q.meses ? `contrato de ${q.meses} ${q.meses>1?'meses':'mês'}` : ''},
    {r: 'Custos extras', v: q.extrasBruto, d: q.dExtras}
  ].filter(x => x.v > 0).map(x => ({...x, f: x.v - x.d}));
}

function tabelaResumo(q, cls) {
  const menos = d => d ? '− ' + brl(d) : '—';
  return `<table class="${cls}"><thead><tr><th>Item</th><th class="r">Valor</th><th class="r">Desconto</th><th class="r">Com desconto</th></tr></thead><tbody>
    ${linhasResumo(q).map(x => `<tr><td>${x.r}${x.obs ? `<small>${x.obs}</small>` : ''}</td><td class="r">${brl(x.v)}</td><td class="r dc">${menos(x.d)}</td><td class="r">${brl(x.f)}</td></tr>`).join('')}
    ${q.dGeral ? `<tr><td>Desconto geral</td><td class="r">${brl(q.liquido)}</td><td class="r dc">${menos(q.dGeral)}</td><td class="r">${brl(q.total)}</td></tr>` : ''}
    <tr class="sum"><td>Total</td><td class="r">${brl(q.bruto)}</td><td class="r dc">${menos(q.desconto)}</td><td class="r">${brl(q.total)}</td></tr>
  </tbody></table>`;
}
