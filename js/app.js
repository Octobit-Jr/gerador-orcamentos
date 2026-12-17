/* Eventos e inicialização */
function irPara(tab) {
  document.querySelectorAll('.st').forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  document.querySelectorAll('.tabp').forEach(p => p.hidden = p.id !== 'tab-' + tab);
  if (tab === 'cfg' && !S.projeto.cfgVisto) { S.projeto.cfgVisto = true; save(); }
  calc(); window.scrollTo({top: document.querySelector('.stepper').offsetTop - 12, behavior: 'smooth'});
}
document.addEventListener('input', e => {
  const t = e.target, p = S.projeto;
  const map = {projeto:'nome', cliente:'cliente', semanas:'semanas', meses:'meses', escopo:'escopo', validade:'validade', condicoes:'condicoes', descUnico:'descUnico', descMensal:'descMensal', pagamento:'pagamento'};
  if (map[t.id]) p[map[t.id]] = t.value;
  else if (t.id.startsWith('e_')) S.cfg.empresa[t.id.slice(2)] = t.value;
  else if (['vh','margem','imposto'].includes(t.id)) S.cfg[t.id] = t.value;
  else if (t.id === 'descTipo') p.desc.tipo = t.value;
  else if (t.id === 'descVal') p.desc.v = t.value;
  else if (t.dataset.k) {
    const arr = t.dataset.k === 'padrao' ? S.padrao : p[t.dataset.k];
    arr[+t.dataset.i][t.dataset.f] = t.value;
    if (t.dataset.f === 't') t.classList.toggle('t-m', t.value === 'm');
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
  if (t.dataset.etapas !== undefined) {                  // incluir etapas? sim / não
    S.projeto.etapas = t.dataset.etapas === '1'; save(); render(); return;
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
$('addC').onclick = () => { S.projeto.extras.push({n:'',v:0,t:'u'}); save(); render(); };
$('addF').onclick = () => { S.projeto.fases.push({n:'',s:'',d:'',e:''}); save(); render(); };
$('addP').onclick = () => { S.padrao.push({n:'',v:0,t:'u'}); save(); render(); };
$('novo').onclick = () => {
  if (!confirm('Começar um novo orçamento? Configurações e custos padrão são mantidos.')) return;
  S.projeto = novoProjeto(); save(); render();
};
$('copiar').onclick = async () => {
  const q = window._q, p = q.p;
  const L = [];
  L.push(`ORÇAMENTO – ${p.nome || 'Projeto'}${p.cliente ? ' · ' + p.cliente : ''}`);
  if (q.semanas) L.push(`Prazo do projeto: ${q.semanas} semana(s)`);
  if (q.meses) L.push(`Tempo de contrato: ${q.meses} mese(s)`);
  L.push('', 'Horas de trabalho:');
  p.horas.filter(x=>num(x.h)).forEach(x=>L.push(`• ${x.n||'Etapa'}: ${num(x.h)} h`));
  L.push(`Total: ${q.horas} h × ${brl(q.vh)} = ${brl(q.mao)}`);
  if (q.unicos.length) { L.push('', 'Custos únicos:'); q.unicos.forEach(x=>L.push(`• ${x.n}: ${brl(x.v)}`)); }
  if (q.mensais.length) { L.push('', 'Custos mensais:'); q.mensais.forEach(x=>L.push(`• ${x.n}: ${brl(x.v)}/mês`)); }
  L.push('');
  if (q.desconto) L.push(`Desconto: − ${brl(q.desconto)}`);
  L.push(`Pagamento único: ${brl(q.finalUnico)}`);
  if (q.finalMensal) L.push(`Mensalidade: ${brl(q.finalMensal)} × ${q.meses} meses`);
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
