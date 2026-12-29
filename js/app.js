/* Eventos e inicialização */
function irPara(tab) {
  document.querySelectorAll('.st').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  document.querySelectorAll('.tabp').forEach(p => p.hidden = p.id !== 'tab-' + tab);
  calc(); window.scrollTo({top: document.querySelector('.stepper').offsetTop - 12, behavior: 'smooth'});
}
document.addEventListener('input', e => {
  const t = e.target, p = S.projeto;
  const map = {projeto:'nome', cliente:'cliente', semanas:'semanas', meses:'meses', escopo:'escopo', manutencao:'manutencao', validade:'validade', condicoes:'condicoes', descUnico:'descUnico', descMensal:'descMensal', pagamento:'pagamento'};
  if (map[t.id]) p[map[t.id]] = t.value;
  else if (t.id.startsWith('e_')) S.cfg.empresa[t.id.slice(2)] = t.value;
  else if (['vh','margem','imposto'].includes(t.id)) S.cfg[t.id] = t.value;
  else if (t.dataset.desc) p.desc[t.dataset.desc][t.dataset.f] = t.value;
  else if (t.dataset.k) {
    const arr = t.dataset.k === 'padrao' ? S.padrao : p[t.dataset.k];
    arr[+t.dataset.i][t.dataset.f] = t.value;
  } else return;
  save(); calc();
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.chk !== undefined) {
    const i = +t.dataset.chk, off = S.projeto.off;
    if (t.checked) S.projeto.off = off.filter(x=>x!==i); else if (!off.includes(i)) off.push(i);
    save(); calc();
  }
});
document.addEventListener('click', e => {
  const g = e.target.closest('[data-goto]'); if (g) { irPara(g.dataset.goto); return; }
  const t = e.target.closest('button'); if (!t) return;
  if (t.dataset.tab) { irPara(t.dataset.tab); return; }
  if (t.dataset.quero) {                                 // tela inicial: marca e desmarca
    const k = t.dataset.quero; if (!quero.delete(k)) quero.add(k); marcarQuero(); return;
  }
  if (t.dataset.mv) {
    const arr = S.projeto[t.dataset.mv], i = +t.dataset.i, j = i + +t.dataset.dir;
    if (j >= 0 && j < arr.length) { [arr[i], arr[j]] = [arr[j], arr[i]]; save(); render(); }
    return;
  }
  if (!t.dataset.del) return;
  const i = +t.dataset.i, k = t.dataset.del;
  if (k === 'padrao') {
    S.padrao.splice(i,1);
    S.projeto.off = S.projeto.off.filter(x=>x!==i).map(x=>x>i?x-1:x);
  } else S.projeto[k].splice(i,1);
  save(); render();
});
$('addH').onclick = () => { S.projeto.horas.push({n:'',h:0}); save(); render(); };
$('addO').onclick = () => { S.projeto.outros.push({n:'',v:0}); save(); render(); };
$('addF').onclick = () => { S.projeto.fases.push({n:'',s:'',d:'',e:''}); save(); render(); };
$('addP').onclick = () => { S.padrao.push({n:'',v:0}); save(); render(); };
$('seguir').onclick = () => {
  if (!quero.size) return;
  S.projeto.inclui = quero.size === 2 ? 'ambos' : [...quero][0];
  S.projeto.tipoEscolhido = true; save(); render();
  if (!S.projeto.nome) irPara('dados');
};
$('mudarTipo').onclick = () => {
  const i = S.projeto.inclui;
  quero.clear(); (i === 'ambos' ? ['dev','infra'] : [i]).forEach(k => quero.add(k));
  S.projeto.tipoEscolhido = false; save(); render();
};
$('novo').onclick = () => {
  if (!confirm('Começar um novo orçamento? Configurações e a lista de infraestrutura são mantidas.')) return;
  S.projeto = novoProjeto(); quero.clear(); save(); render();
};
$('copiar').onclick = async () => {
  const q = window._q, p = q.p;
  const L = [];
  L.push(`ORÇAMENTO – ${p.nome || 'Projeto'}${p.cliente ? ' · ' + p.cliente : ''}`);
  if (q.semanas) L.push(`Prazo do projeto: ${q.semanas} semana(s)`);
  if (q.meses) L.push(`Tempo de contrato: ${q.meses} mese(s)`);
  if (q.temDev) {
    L.push('', 'Desenvolvimento:');
    p.horas.filter(x=>num(x.h)).forEach(x=>L.push(`• ${x.n||'Etapa'}: ${num(x.h)} h`));
    L.push(`Total: ${q.horas} h × ${brl(q.vh)} = ${brl(q.mao)}`);
  }
  if (q.itens.length) { L.push('', 'Infraestrutura (por mês):'); q.itens.forEach(x=>L.push(`• ${x.n}: ${brl(x.v)}`)); L.push(`Total: ${brl(q.cInfra)}/mês`); }
  if (q.extras.length) { L.push('', 'Custos extras:'); q.extras.forEach(x=>L.push(`• ${x.n}: ${brl(x.v)}`)); }
  L.push('', 'Valores e descontos:');
  linhasResumo(q).forEach(x => L.push(`${x.r}: ${brl(x.v)}${x.d ? ` − ${brl(x.d)} de desconto = ${brl(x.f)}` : ''}`));
  if (q.dGeral) L.push(`Desconto geral: − ${brl(q.dGeral)}`);
  L.push('');
  if (q.temDev) L.push(`Desenvolvimento (pagamento único): ${brl(q.finalDev)}`);
  if (q.finalExtras) L.push(`Custos extras (pagamento único): ${brl(q.finalExtras)}`);
  if (q.finalMensal) L.push(`Infraestrutura: ${brl(q.finalMensal)}/mês × ${q.meses} meses`);
  L.push(`TOTAL DO CONTRATO: ${brl(q.total)}`);
  const t = L.join('\n');
  try { await navigator.clipboard.writeText(t); $('copiar').textContent = 'Copiado ✓'; }
  catch { prompt('Copie o resumo:', t); }
  setTimeout(()=>$('copiar').textContent='Copiar resumo', 1500);
};

render();

/* editar informações da OctoBit no PDF */
$('empBtn').onclick = () => {
  const p = $('empPanel'); p.hidden = !p.hidden;
  $('empBtn').textContent = p.hidden ? 'Editar informações da OctoBit no PDF' : 'Fechar informações da OctoBit';
  if (!p.hidden) p.scrollIntoView({behavior: 'smooth', block: 'nearest'});
};
