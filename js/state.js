/* Estado e persistência (localStorage) */
const KEY = 'precificador_v1';
const DESC_UNICO_PADRAO = `Refere-se ao planejamento, desenvolvimento, testes e entrega do projeto, executados em {semanas}. É um pagamento único, referente apenas à construção do projeto.`;
const DESC_MENSAL_PADRAO = `Cobre a manutenção e o suporte do projeto durante toda a vigência do contrato ({meses}), inclusive depois da entrega, que acontece em {semanas}. O valor mensal é diluído ao longo de todo o contrato e já está incluído no valor total desta proposta.`;
const PAGAMENTO_PADRAO = `Os pagamentos serão **alinhados entre as partes durante a vigência do contrato**, podendo ser realizados à vista ou parcelados, por boleto bancário, cartão de crédito ou PIX.

- **Projeto:** sugerimos 50% na assinatura do contrato e 50% na entrega, ou parcelamento a combinar.
- **Mensalidade:** cobrada todos os meses durante a vigência do contrato, a partir da entrega do projeto.`;
const CONDICOES_PADRAO = `### Observações
- Valores expressos em reais (R$) e válidos durante o prazo de validade desta proposta.
- O valor total do contrato já considera a mensalidade de todo o período de vigência.
- Alterações de escopo durante a execução serão avaliadas e orçadas à parte.`;

const novoProjeto = () => ({ nome:'', cliente:'', semanas:'', meses:12, etapas:true, escopo:'', fases:[], validade:15,
  descUnico:DESC_UNICO_PADRAO, descMensal:DESC_MENSAL_PADRAO, pagamento:PAGAMENTO_PADRAO, condicoes:CONDICOES_PADRAO,
  horas:[{n:'',h:0}], extras:[], off:[], cfgVisto:false, pdfFeito:false, desc:{tipo:'%', v:''} });

const defaults = {
  cfg: { vh: 100, margem: 20, imposto: 6,
          empresa: { email:'contato@octobitjr.com.br', telefone:'', site:'octobitjr.com',
                     endereco:'Avenida Bandeirantes, 3900 — Vila Monte Alegre, Ribeirão Preto/SP, CEP 14040-030', cnpj:'52.296.711/0001-59' } },
  padrao: [ {n:'Hospedagem / domínio', v:0, t:'m'}, {n:'Gestão do projeto', v:0, t:'u'} ],
  projeto: novoProjeto()
};
let S;
try { S = JSON.parse(localStorage.getItem(KEY)) || structuredClone(defaults); } catch { S = structuredClone(defaults); }
S.cfg = Object.assign({}, defaults.cfg, S.cfg || {});
S.cfg.empresa = Object.assign({}, defaults.cfg.empresa, S.cfg.empresa || {});
S.padrao ||= [];
S.projeto = Object.assign(novoProjeto(), S.projeto || {});
S.projeto.desc ||= {tipo:'%', v:''};
// migra o texto antigo de condições (que misturava pagamento) para o novo padrão
if ((S.projeto.condicoes || '').includes('Condições de pagamento')) S.projeto.condicoes = CONDICOES_PADRAO;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} };
