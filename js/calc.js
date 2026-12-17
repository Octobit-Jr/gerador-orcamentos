/* Cálculo do orçamento */
// Monta todos os números do orçamento. Será a fonte de dados do PDF no futuro.
function quote() {
  const p = S.projeto, c = S.cfg;
  const horas = p.horas.reduce((a,x)=>a+num(x.h),0);
  const mao = horas * num(c.vh);
  const meses = Math.max(0, Math.round(num(p.meses)));
  const fases = (p.fases || []).filter(x => x.n || x.d || x.e).map(x => ({
    n: x.n || 'Fase', d: x.d || '', s: Math.max(0, num(x.s)),
    e: String(x.e || '').split('\n').map(z => z.replace(/^\s*[-*•]\s*/, '').trim()).filter(Boolean)
  }));
  let ini = 0; fases.forEach(f => { f.ini = ini; ini += f.s; });
  const semanasFases = ini;
  const semanas = Math.max(0, num(p.semanas)) || semanasFases;
  const itens = [...S.padrao.filter((x,i)=>!p.off.includes(i)), ...p.extras]
    .map(x=>({n:x.n||'Custo', v:num(x.v), m:x.t==='m'})).filter(x=>x.v);
  const unicos = itens.filter(x=>!x.m), mensais = itens.filter(x=>x.m);
  const cUnico = unicos.reduce((a,x)=>a+x.v,0);
  const cMensal = mensais.reduce((a,x)=>a+x.v,0);
  const unico = mao + cUnico;
  const sub = unico + cMensal*meses;
  const mg = num(c.margem)/100, imp = Math.min(num(c.imposto),99)/100;
  const f = (1+mg)/(1-imp);
  const bruto = sub*f, lucro = sub*mg, impVal = bruto - sub - lucro;
  const d = p.desc, dv = num(d.v);
  const desconto = Math.min(bruto, d.tipo==='%' ? bruto*Math.min(dv,100)/100 : dv);
  const k = bruto ? (bruto-desconto)/bruto : 1;
  const finalUnico = unico*f*k, finalMensal = cMensal*f*k;
  const total = finalUnico + finalMensal*meses;
  return {p,fases,semanasFases,horas,mao,meses,semanas,unicos,mensais,cUnico,cMensal,unico,sub,lucro,impVal,bruto,desconto,finalUnico,finalMensal,total,
          margem:num(c.margem), imposto:num(c.imposto), vh:num(c.vh)};
}
