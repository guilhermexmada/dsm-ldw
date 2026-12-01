# Resumo de Revisão: Aula 08 (LDW): Landing Page, SEO e Deploy

Foco na lógica e no motivo de cada recurso. Os trechos de código são os da aula, **enxugados** (sem classes longas do Tailwind e sem partes repetitivas); os trechos omitidos aparecem como `...`. Comentários iniciados por `→` foram acrescentados para explicar o porquê.

A aula responde a três perguntas sobre a página **pública** do projeto:
1. **Por que** ela não deve ser uma SPA e **como** desenhá-la para converter visitantes (IHC).
2. **Como** fazer buscadores e redes sociais entenderem a página (SEO) e **como medir** isso (Lighthouse).
3. **Onde e como** publicá-la automaticamente (GitHub Pages + GitHub Actions).

---

## 1. Por que uma landing page estática?

### O problema da SPA para páginas públicas
Uma SPA envia um HTML praticamente **vazio**; todo o conteúdo é criado pelo JavaScript no navegador:

```html
<body>
  <div id="root"></div>   <!-- → é ISSO que o robô recebe no primeiro acesso -->
  <script type="module" src="/src/main.tsx"></script>
</body>
```

Consequências:

| Quem acessa | O que acontece com uma SPA |
|---|---|
| **Robôs de busca** | Leem o HTML primeiro e só depois executam o JS. Se o script for lento ou falhar, **indexam uma página em branco**. |
| **WhatsApp, Telegram, LinkedIn, X** | **Não executam JavaScript**. Sem metadados no HTML bruto, o link compartilhado aparece sem imagem, título ou descrição. |
| **Usuário em rede móvel lenta** | Precisa baixar e executar o JS para ver algo → **FCP e LCP piores** (a página demora a "aparecer"). |

### A arquitetura recomendada: cada parte com a tecnologia certa

```
projeto-monorepo/
├── backend/   → API Express (regras de negócio, JWT, banco)
├── app/       → SPA React: área LOGADA, dinâmica (aula 07)
└── landing/   → HTML estático: página PÚBLICA, indexável e rápida
    └── index.html
```

- **`/app`** continua SPA porque é interativo e fica **atrás do login** (não precisa ser indexado).
- **`/landing`** é HTML pronto: o conteúdo e os metadados **já estão no primeiro pacote HTTP**.
- A ligação entre as duas é um simples link:

```html
<a href="/app">Acessar Sistema</a>   <!-- → não se duplica lógica de autenticação na landing -->
```

A aula monta a landing em um único `index.html` usando **Tailwind via CDN**, ou seja, sem etapa de build:

```html
<script src="https://cdn.tailwindcss.com"></script>
<script>
  tailwind.config = {
    theme: { extend: { colors: { brand: { 50: '#eef2ff', /* ... */ 600: '#4f46e5', /* ... */ } } } }
  };
</script>
```

---

## 2. IHC aplicada à landing page

**Objetivo principal: conversão.** O visitante deve entender rapidamente a proposta de valor e executar **uma ação clara** (ex.: acessar o sistema).

| Princípio | O que significa | Como aparece na página |
|---|---|---|
| **Hierarquia visual e escaneabilidade** | O usuário **escaneia** em padrão F ou Z, não lê linha a linha | `h1` com a promessa de valor; espaço em branco destacando os blocos de ação |
| **Affordance e feedback** | O elemento deve **parecer clicável** e reagir ao uso | CTA com cor sólida e contrastante, cantos arredondados; `hover:scale-105`, `hover:shadow-lg` |
| **Redução da carga cognitiva** | **Uma ação principal por vez** | Evitar vários botões competindo pela atenção |

Heurísticas aplicadas:

| Heurística | Na prática |
|---|---|
| Visibilidade do status do sistema | Badges de versão e disponibilidade |
| Correspondência com o mundo real | Linguagem direta sobre o problema do cliente, sem jargão no topo |
| Consistência e padrões | Logo no canto superior esquerdo, botão de login no superior direito |
| Prevenção de erros | Links de redirecionamento claros e seguros para a aplicação |

Exemplo de CTA com affordance e uma ação principal bem destacada:

```html
<!-- → primário: cor sólida/gradiente, forte peso visual, feedback ao passar e clicar -->
<a href="/app" class="... bg-linear-to-r from-brand-600 to-indigo-600 hover:brightness-110 active:scale-95">
  Começar Gratuitamente
</a>
<!-- → secundário: só borda, visualmente mais fraco para não competir com o primário -->
<a href="#demonstracao" class="... border border-slate-700">Explorar Painel</a>
```

**Estrutura da página (ordem com lógica de conversão):** cabeçalho fixo → *hero* (promessa + CTA) → mockup do app → recursos → depoimentos → CTA final → rodapé. Cada seção reforça o motivo para clicar no CTA.

Observação da aula: métricas e depoimentos do exemplo são **fictícios** e devem ser substituídos por dados reais antes de publicar.

---

## 3. SEO técnico

### Como o buscador processa a página
1. **Rastreamento (crawl):** descobre a URL e baixa o **HTML bruto**.
2. **Processamento (parse):** lê a estrutura semântica e os metadados.
3. **Renderização e indexação:** calcula relevância e Core Web Vitals e inclui no índice.

**Lógica:** quanto mais semântico e completo for o HTML **já no primeiro pacote**, mais precisa a indexação. É por isso que a landing é estática.

### Estrutura semântica
O robô (e o leitor de tela) entende **o papel** de cada bloco pela tag:

| Tag | Papel |
|---|---|
| `<header>` | Marca, logo e navegação |
| `<main>` | Conteúdo central e único da página |
| `<section>` | Bloco temático completo |
| `<article>` | Conteúdo autônomo (ex.: um depoimento) |
| `<footer>` | Termos, privacidade, copyright |

**Hierarquia de títulos:**
- **Um único `<h1>`** por página (no *hero*, com a proposta de valor).
- `<h2>` para cada seção; `<h3>` a `<h6>` para subníveis.
- **Nunca pular níveis** (`h1` → `h3`): é falha de acessibilidade e reduz a nota de SEO.

### Metadados essenciais: como a página aparece na busca

```html
<title>PlatformHub | Gestão Ágil e Automação de Projetos</title>    <!-- → aba e título do resultado -->
<meta name="description" content="Acelere o ciclo de entrega..." /> <!-- → texto abaixo do título -->
<meta name="robots" content="index, follow" />                      <!-- → pode indexar e seguir links -->
<link rel="canonical" href="https://seu-usuario.github.io/projeto-monorepo/" /> <!-- → endereço oficial -->
```

| Metadado | Por que existe | Regra |
|---|---|---|
| `<title>` | Identifica a página na busca e na aba | Até **60** caracteres: produto + palavra-chave |
| `description` | Gera o *snippet* (resumo) do resultado | **120 a 160** caracteres |
| `robots` | Autoriza a indexação | `index, follow` em páginas públicas |
| `canonical` | Diz qual é a URL "oficial" | Evita **penalização por conteúdo duplicado** |

### Open Graph e Twitter Cards: como a página aparece ao ser compartilhada

```html
<meta property="og:title" content="PlatformHub | Gestão Ágil..." />
<meta property="og:description" content="..." />
<meta property="og:image" content="https://.../imagem.jpg" />
<meta name="twitter:card" content="summary_large_image" />
```

**Lógica:** como os apps de mensagem não executam JS, essas tags **no HTML bruto** são a única forma de gerar o **cartão de prévia** (imagem, título e descrição). Imagem ideal: **1200 × 630 px** (proporção **1.91:1**), com menos de **300 KB**.

### JSON-LD (Schema.org): dados estruturados

```html
<script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "WebApplication",           // → "isto é uma aplicação web"
    "name": "PlatformHub",
    "applicationCategory": "BusinessApplication",
    "offers": { "@type": "Offer", "price": "0", "priceCurrency": "BRL" }
  }
</script>
```

**Lógica:** em vez de o buscador **deduzir** o que a página é, ela **declara** em um formato padronizado. Isso habilita os *rich snippets* (resultados enriquecidos). É o formato recomendado pelo Google.

### Favicon
Sem favicon, o navegador faz requisições que retornam **404 silenciosos**, o que o Lighthouse aponta como problema de boas práticas. A aula usa um SVG embutido (`data:image/svg+xml,...`), que dispensa um arquivo extra.

---

## 4. Auditoria com Google Lighthouse

Ferramenta do DevTools do Chrome que **mede** se as decisões acima funcionaram. Avalia quatro categorias:

| Categoria | O que verifica |
|---|---|
| **Performance** | Core Web Vitals: FCP, LCP, CLS |
| **Acessibilidade** | Contraste, `alt`, ARIA |
| **Melhores práticas** | HTTPS, imagens, semântica segura |
| **SEO** | Meta tags, hierarquia de títulos, legibilidade mobile |

**Precisa de servidor HTTP:** o Lighthouse não audita corretamente páginas abertas via `file://`.

```bash
cd landing
npx serve .        # → acessar http://localhost:3000 (raiz, SEM /landing)
```

Procedimento: janela anônima (sem extensões interferindo) → `F12` → aba **Lighthouse** → modo Navegação, dispositivo **Mobile** (mais rigoroso) → *Analyze page load*.

### Diagnósticos comuns e o motivo da correção

| Problema apontado | Correção | Por quê |
|---|---|---|
| Sem `<title>` ou `description` | Adicionar as tags | O buscador não tem o que mostrar |
| Imagens sem `alt` | `alt` descritivo | Leitores de tela não "veem" a imagem |
| Links só com ícone | `aria-label` ou texto visível | O link fica sem nome acessível |
| Títulos fora de ordem | Respeitar `h1 → h2 → h3` | Quebra a estrutura lida por robôs e leitores de tela |
| Contraste baixo | Texto escuro em fundo claro e vice-versa | Legibilidade |

```html
<!-- Exemplo de correção de link só com ícone -->
<a href="https://github.com/..." aria-label="Repositório no GitHub"><svg>...</svg></a>
```

---

## 5. Deploy no GitHub Pages com GitHub Actions

### Hospedagem estática × servidor dinâmico

| | Servidor dinâmico (`/backend`) | Hospedagem estática (`/landing`) |
|---|---|---|
| Execução | Processo Node.js rodando sempre | Só arquivos prontos (HTML, CSS, JS, imagens) |
| Lógica e dados | Regras de negócio, JWT, PostgreSQL | Nenhum processamento, nenhum banco |
| Infraestrutura | VPS, Docker, PaaS | **CDN global** |
| Custo e SSL | Depende do serviço contratado | **Custo zero, alta disponibilidade, SSL nativo** |

**Lógica:** se a página não precisa processar nada no servidor, não faz sentido pagar e manter um servidor. Arquivos estáticos em CDN são **mais rápidos, mais seguros (menos superfície de ataque) e mais baratos**.

### Pré-requisito
Em *Settings → Pages → Build and deployment*, mudar **Source** de "Deploy from a branch" para **GitHub Actions**. Sem isso, o workflow falha por falta de permissão.

### O workflow `.github/workflows/deploy-landing.yml`

```yaml
name: Deploy Landing Page no GitHub Pages

on:
  push:
    branches: [main]
    paths:                                   # → SÓ dispara se a landing mudar
      - 'landing/**'
      - '.github/workflows/deploy-landing.yml'
  workflow_dispatch:                         # → permite rodar manualmente na aba Actions

permissions:                                 # → mínimo necessário (princípio do menor privilégio)
  contents: read
  pages: write
  id-token: write                            # → token OIDC para autenticar o deploy

concurrency:
  group: 'pages'
  cancel-in-progress: true                   # → um push novo cancela o deploy antigo em andamento

jobs:
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4                 # 1. baixa o código
      - uses: actions/configure-pages@v4          # 2. prepara o Pages
      - uses: actions/upload-pages-artifact@v3    # 3. empacota SÓ a pasta landing
        with:
          path: './landing'
      - id: deployment
        uses: actions/deploy-pages@v4             # 4. publica na CDN e devolve a URL
```

Note que **não há etapa de build**: como o HTML já está pronto, o pipeline só empacota e publica.

### Por que filtrar por caminho em um monorepo?
No monorepo, **vários projetos dividem o mesmo repositório**. Sem filtro, qualquer push (até um ajuste no backend) republicaria a landing, e qualquer ajuste na landing rodaria testes e builds do backend. O filtro **evita execuções desnecessárias**, economiza tempo e minutos de CI.

Os outros workflows recebem o filtro inverso:

```yaml
# Opção 1: ignorar o que não interessa
on:
  push:
    paths-ignore: ['landing/**', 'docs/**', 'README.md']

# Opção 2: rodar só no que interessa
on:
  push:
    paths: ['backend/**', 'app/**', 'package.json', 'pnpm-lock.yaml']
```

### Validação depois do deploy
- Acompanhar o job na aba **Actions**; a URL pública aparece no final: `https://<usuario>.github.io/<repositorio>/`.
- Conferir se os botões apontam para `/app`.
- Testar a responsividade em **375 px, 768 px e 1280 px**, sem rolagem horizontal.
- Rodar o Lighthouse **na URL pública** (agora com HTTPS).

Aviso comum: o VS Code pode sublinhar `name: github-pages` como inválido. É um **falso positivo**: o ambiente só passa a existir depois do primeiro deploy, então basta fazer o push.

---

## 6. Pegadinhas para a prova objetiva

- Limitação da SPA para SEO → o **HTML inicial é uma casca vazia** e depende do JS para gerar conteúdo e metadados.
- **Affordance** → pistas visuais (forma, cor, relevo, *hover*) de que o botão é clicável e do que ele faz.
- Botão de acesso na landing → **link `<a href="/app">`**, sem duplicar a autenticação no HTML.
- **Um `<h1>` por página**, sem pular níveis.
- `canonical` → evita penalização por **conteúdo duplicado**.
- **Open Graph** → cartões de prévia ao compartilhar em redes sociais e apps de mensagem.
- Dados estruturados recomendados → **JSON-LD** em `<script type="application/ld+json">`.
- Acessibilidade máxima em ícones → **`alt`** em imagens e **`aria-label`** em links sem texto.
- Lighthouse exige **servidor HTTP** (não `file://`).
- Landing no GitHub Pages → **sem runtime nem banco**: CDN, custo zero e SSL nativo.
- `on.push.paths` → roda o workflow **só quando aqueles caminhos mudam**.
- Configuração prévia → *Settings → Pages* → Source = **GitHub Actions**.

---

## 7. Perguntas-modelo para a discursiva

1. **Por que a página pública do projeto foi separada da aplicação React (SPA)?**
   Pontos-chave: HTML vazio da SPA; robôs podem indexar página em branco; apps de mensagem não executam JS; desempenho em redes lentas; `/app` fica atrás do login e não precisa ser indexado.

2. **Explique affordance e redução da carga cognitiva aplicadas a uma landing page.**
   Pontos-chave: CTA que parece clicável e dá feedback; uma ação principal; hierarquia visual e escaneabilidade; objetivo de conversão.

3. **Diferencie os metadados de busca, os metadados sociais e o JSON-LD.**
   Pontos-chave: `title`/`description` → resultado da busca; Open Graph → cartão de compartilhamento; JSON-LD → declara o tipo da entidade para *rich snippets*.

4. **Qual o papel do Lighthouse e por que a página deve ser servida por HTTP para a auditoria?**
   Pontos-chave: mede performance, acessibilidade, boas práticas e SEO; aponta correções; `file://` não reproduz as condições reais.

5. **Por que hospedar a landing no GitHub Pages e não em um servidor Node.js?**
   Pontos-chave: sem processamento nem banco; CDN; custo zero; SSL; menos infraestrutura para manter.

6. **Explique o uso de `paths`, `permissions` e `concurrency` no workflow de deploy.**
   Pontos-chave: só dispara quando a landing muda (monorepo); permissões mínimas; evita deploys simultâneos.