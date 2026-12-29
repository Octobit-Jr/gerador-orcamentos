# Orçamento de Projetos · OctoBit Jr.

Site estático (HTML + CSS + JS puro, sem build e sem dependências) para montar orçamentos de projetos:
custo de desenvolvimento (horas de trabalho) e de infraestrutura (mensal), juntos ou separados,
e de custos extras, desconto por item e geral, importação por tabela Markdown e PDF.

Os dados ficam salvos no `localStorage` do navegador de quem usa (não há servidor nem banco).

## Estrutura

```
index.html          página (estrutura)
css/print.css       layout do PDF
css/style.css       visual (tema OctoBit: preto, roxo #761bef, verde #bbf67e)
js/utils.js         helpers ($, brl, num, esc)
js/state.js         estado e persistência (localStorage)
js/calc.js          quote(): todas as contas do orçamento
js/markdown.js      conversor Markdown → HTML (descrição e condições no PDF)
js/render.js        desenha a tela e o resumo
js/importer.js      2 prompts para IA (orçamento / fases), modelos .md e leitura
js/pdf.js           PDF da proposta (7 páginas) via impressão do navegador
js/app.js           eventos e inicialização
assets/             logo e favicon
```

A ordem dos `<script>` no `index.html` importa (cada arquivo usa funções dos anteriores).

## Rodar localmente

Abra o `index.html` no navegador. Ou, para simular a hospedagem:

```
npx serve .
```

## Publicar

**GitHub Pages**
1. Suba esta pasta em um repositório (o `index.html` na raiz).
2. Settings → Pages → Source: *Deploy from a branch* → `main` / `(root)`.
3. O site fica em `https://<usuario>.github.io/<repositorio>/`.

**Vercel**
1. Importe o repositório em vercel.com/new.
2. Framework Preset: *Other*. Deixe Build Command e Output Directory em branco.
3. Deploy.

Os caminhos são relativos, então funciona tanto na raiz quanto em subpasta.

## PDF

"Gerar PDF" abre a impressão do navegador: escolha **Salvar como PDF** e deixe **Margens: padrão** e **Gráficos de segundo plano: ligado**. O rodapé com "Página X de Y" exige Chrome/Edge recentes.
