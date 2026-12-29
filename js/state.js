/* Estado e persistência (localStorage) */
const KEY = 'precificador_v1';
const DESC_UNICO_PADRAO = `Refere-se ao planejamento, desenvolvimento, testes e entrega do projeto, executados em {semanas}. É um pagamento único, referente apenas à construção do projeto.`;
// textos padrão de versões anteriores: quem não editou recebe o texto novo
const DESC_MENSAL_ANTIGOS = [
  `Cobre a manutenção e o suporte do projeto durante toda a vigência do contrato ({meses}), inclusive depois da entrega, que acontece em {semanas}. O valor mensal é diluído ao longo de todo o contrato e já está incluído no valor total desta proposta.`,
  `Cobre a infraestrutura, a manutenção e o suporte do projeto durante toda a vigência do contrato ({meses}), inclusive depois da entrega, que acontece em {semanas}. O valor mensal é diluído ao longo de todo o contrato e já está incluído no valor total desta proposta.`
];
const DESC_MENSAL_PADRAO = `O contrato tem duração de {meses}. Durante todo esse período, o sistema permanece ativo, com a infraestrutura necessária para o seu funcionamento, e a OctoBit Jr. presta suporte e manutenção, inclusive depois da entrega, que acontece em {semanas}. O valor é mensal e já está incluído no valor total desta proposta.`;
// usados no PDF quando o orçamento é só de infra (não há desenvolvimento nem entrega)
const DESC_MENSAL_SO_INFRA = `O contrato tem duração de {meses}. Durante todo esse período, o sistema permanece ativo, com a infraestrutura necessária para o seu funcionamento, e a OctoBit Jr. presta suporte e manutenção. O valor é mensal e já está incluído no valor total desta proposta.`;
const PAGAMENTO_PADRAO = `Os pagamentos serão **alinhados entre as partes durante a vigência do contrato**, podendo ser realizados à vista ou parcelados, por boleto bancário, cartão de crédito ou PIX.

- **Projeto:** sugerimos 50% na assinatura do contrato e 50% na entrega, ou parcelamento a combinar.
- **Mensalidade:** cobrada todos os meses durante a vigência do contrato, a partir da entrega do projeto.`;
const CONDICOES_PADRAO = `### Observações
- Valores expressos em reais (R$) e válidos durante o prazo de validade desta proposta.
- O valor total do contrato já considera a mensalidade de todo o período de vigência.
- Alterações de escopo durante a execução serão avaliadas e orçadas à parte.`;

// um desconto para cada custo, mais o geral
// orçamento de manutenção (infraestrutura): entra no PDF
const MANUTENCAO_PADRAO = `### O que está incluso
- **Manutenção corretiva:** correção de falhas e erros no sistema em funcionamento.
- **Manutenção preventiva:** atualizações, verificações periódicas e cópias de segurança.
- **Infraestrutura:** acompanhamento da hospedagem, do domínio e dos serviços utilizados.
- **Suporte:** atendimento para dúvidas e solicitações relacionadas ao sistema.

### O que não está incluso
- Novas funcionalidades e mudanças de escopo, que são orçadas à parte.`;

const novoDesc = () => Object.fromEntries(['dev','infra','extras','geral'].map(k => [k, {tipo:'%', v:''}]));

const novoProjeto = () => ({ nome:'', cliente:'', semanas:'', meses:12, escopo:'', fases:[], manutencao:MANUTENCAO_PADRAO, validade:15,
  descUnico:DESC_UNICO_PADRAO, descMensal:DESC_MENSAL_PADRAO, pagamento:PAGAMENTO_PADRAO, condicoes:CONDICOES_PADRAO,
  inclui:'ambos', tipoEscolhido:false, horas:[{n:'',h:0}], outros:[], off:[], pdfFeito:false, desc:novoDesc() });

const defaults = {
  cfg: { vh: 100, margem: 20, imposto: 6,
          empresa: { email:'contato@octobitjr.com.br', telefone:'', site:'octobitjr.com',
                     endereco:'Avenida Bandeirantes, 3900 — Vila Monte Alegre, Ribeirão Preto/SP, CEP 14040-030', cnpj:'52.296.711/0001-59' } },
  padrao: [ {n:'Hospedagem / domínio', v:0} ],
  projeto: novoProjeto()
};
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || structuredClone(defaults); } catch { S = structuredClone(defaults); }
S.cfg = Object.assign({}, defaults.cfg, S.cfg || {});
S.cfg.empresa = Object.assign({}, defaults.cfg.empresa, S.cfg.empresa || {});
S.padrao ||= [];
S.projeto = Object.assign(novoProjeto(), S.projeto || {});
// migra a antiga infra "só deste orçamento" para a lista única de infra
(S.projeto.extras || []).forEach(x => { if (x.n || num(x.v)) S.padrao.push({n:x.n, v:x.v}); });
delete S.projeto.extras;
// migra o desconto único (tipo, valor, alvo) para um desconto por custo
const antigo = S.projeto.desc || {};
S.projeto.desc = Object.assign(novoDesc(), antigo.tipo ? {[antigo.alvo || 'geral']: {tipo: antigo.tipo, v: antigo.v}} : antigo);
if (DESC_MENSAL_ANTIGOS.includes(S.projeto.descMensal)) S.projeto.descMensal = DESC_MENSAL_PADRAO;
// migra o texto antigo de condições (que misturava pagamento) para o novo padrão
if ((S.projeto.condicoes || '').includes('Condições de pagamento')) S.projeto.condicoes = CONDICOES_PADRAO;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
