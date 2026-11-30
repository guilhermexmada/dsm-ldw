# LDW - Aula 01

## Introdução ao Laboratório de Desenvolvimento Web

Neste semestre, subiremos o nível do nosso desenvolvimento web para lidar com arquiteturas reais, questões de segurança, gerenciamento de estado avançado e outras práticas que simulam o cotidiano de grandes empresas. 

Alguns tópicos principais:

- **Ecossistema TypeScript**: tipagem forte no back-end e no front-end
- **Monorepos (pnpm/npm workspaces)**: estrutura de repositório único
- **Back-end moderno**: construção de APIs robustas
- **Front-end escalável (React, Vite)**: interfaces dinâmicas focadas em usabilidade e performance

Extensões recomendadas para o VS Code:

- **ESLint**: analisa o código em tempo real com base em padrões de escrita de código
- **Prettier - Code formatter**: formata código de forma automática (espaçamento, quebras de linha, aspas, ...)
- **Tailwind CSS IntelliSense**: autocompletar, realce e prévia de cores para estilização
- **Console Ninja**: exibição da saída dos `console.log` e erros diretamente no editor de código
- **GitLens - Git supercharged**: facilita a visualização do histórico de alterações de cada linha diretamente no editor de código

### Gerenciador de pacotes

Utilizaremos o **pnpm** (Performant npm), uma alternativa ao npm tradicional que resolve problemas de velocidade e desperdício de espaço:

- Armazena todos os pacotes em uma pasta no seu computador. Ao invés de baixar o mesmo pacote várias vezes em cada projeto, ele cria atalhos/links apontando para a pasta dos pacotes.
- Por conta dos links de pacotes, o setup de projetos com pnpm é muito mais rápido que o npm ou yarn.
- Possui suporte nativo a monorepos, com gestão facilitada de múltiplos subprojetos com dependências compartilhadas sob uma mesma pasta.

```
# instalar pnpm

npm install -g pnpm

# verificação

pnpm --version
```

## Revisão JavaScript Moderno (ES6+)

Antes de saltar para TypeScript, vale revisar os recursos do JavaScript moderno.

### Desestruturação

Facilita a extração de dados específicos de um objeto JS.

Ao invés de repetir o padrão `objeto.chave` para exibir os detalhes do objeto individualmente, você cria variáveis com cada chave em uma única linha: `{ chave1, chave2, chave3 } = objeto;`

```
// objeto de exemplo
const usuario = {
    nome : "Xmada",
    idade : 20,
    curso : "DSM",
    endereco : {
        cidade : "Registro",
        estado: "SP",
    }
};

// forma antiga 
console.log("Antigo: ", usuario.nome);

// forma moderna
const { nome, curso, endereco: {cidade}} = usuario;
console.log(`Desestruturado: ${nome} - ${curso} - ${cidade}`);

// array de exemplo
const cores = ["#ff0000", "#00ff00", "#0000ff"];
const [vermelho, verde] = cores;

console.log(`Desestruturado: ${vermelho} - ${verde}`);
```

### Spread e Rest Operators

O spread facilita personalizar um objeto: ele copia todas as chaves internas de um objeto qualquer para dentro de um novo objeto.

Ele basicamente "espalha" as propriedades de um objeto, para que você não precise copiá-lo por completo.

```
// objeto de exemplo
const usuario = {
    nome: 'Franklin',
    idade: '23'
};

const novoUsuario = { ...usuario, cargo: 'engenheiro de software'};

console.log(novoUsuario);

/*
    saída esperada:
    {
        nome: 'Franklin',
        idade: '23',
        cargo: 'engenheiro de software'
    };
*/
```

Já o rest resume a iteração com muitos elementos: ele acumula vários argumentos de função num único array.

Ele basicamente "condensa" argumentos de função ou propriedades de objeto, para que você não precise escrever um por um.

```
// função de exemplo
function somar(...numeros){
    return numeros.reduce((acc, n) => acc + n, 0);
}

console.log(somar(1, 2, 3)) // saída esperada: 6

// array de exemplo
const [primeiro, ...outros] = [10, 20, 30] 

/* 
    variáveis esperadas: 
    primeiro = 10 
    outros = [20, 30]
*/
```

### Assincronismo

Existem 2 formas de realizar operações assíncronas no JS: `Promises` e `async/await`.

Uma `Promise` (promessa) é um objeto nativo do JavaScript que representa uma operação assíncrona. Ao instanciá-lo, existem 2 argumentos (que na verdade são funções) que você deve tratar:

- `resolve()` : operação concluída com sucesso
- `reject()` : operação falhou

Você normalmente usa essas funções em uma condicional.

```
const buscarDados = () => {
    return new Promise((resolve, reject) => {
        setTimeout(() => {
            const sucesso = true;
            if(sucesso){
                resolve({ status: 200, dados: ["a","b","c"]})
            } else {
                reject("Erro ao buscar dados")
            }
        }, 1000);
    })
}

(...)
```
O `async/await` é o padrão moderno mais comum. 

Você escreve `async` antes das funções que precisam ser assíncronas, e `await` antes de cada comando assíncrono (cujo resultado precisa ser aguardado)

Para tratar possíveis falhas, você envolve os comandos em um `try/catch`.

```
(...)

async function processarDados(){
    try {
        console.log("A. Iniciando busca de dados...")
        
        const resposta = await buscarDados()

        console.log("B. Dados obtidos com sucesso: ", resposta.dados)
    } catch (error) {
        console.log("Erro ao buscar dados no banco: ", error)
    }
}

console.log("A. Antes de disparar a função assíncrona ...")

processarDados()

console.log("B. Disparada!")
```

## Revisão React (Vite)

React será o framework padrão utilizado em aula, com a ferramenta de build Vite.

### Componentização

Significa dividir os elementos de interface em partes menores, isoladas e reutilizáveis - chamadas **componentes**.

Os componentes carregam responsabilidades específicas, o que organiza melhor o código e facilita manutenções.

Por exemplo, uma página pode ser dividida em `Header`, `Sidebar`, `Content` e `Footer`:

```
function Header() {
  return <h1>Meu Sistema</h1>;
}

function App() {
  return (
    <>
      <Header />
      <p>Bem-vindo ao sistema!</p>
    </>
  );
}
```

### Props (propriedades)

São informações transmitidas de um componente pai para um componente filho, permitindo reutilizar componentes com diferentes dados.

`props` são somente leitura - o componente filho nunca modifica.

```
// define o parâmetro
function Saudacao({ nome }) {
  return <h1>Olá, {nome}!</h1>;
}

// preenche o argumento
function App() {
  return <Saudacao nome="Guilherme" />;
}
```

Nesse exemplo, `App` é o componente pai e `Saudacao` o filho. A propriedade `nome` recebe o valor `Guilherme`.

### State (estado)

Consiste na memória interna de cada componente.

Basicamente, estados são um tipo especial de variável que fica dentro do componente. Serve para armazenar dados que podem mudar durante a execução da aplicação.

Se escreve assim: `const [nome, setNome] = useState(0);`

Funciona na lógica `getter` e `setter`, pois o `state` carrega 2 funções: uma guarda o valor, e outra retorna o valor.

```
import { useState } from "react"; // importação

function Contador() {
 // escreva fora do retorno do componente!
  const [contador, setContador] = useState(0);

  return (
    <>
      <p>Valor: {contador}</p>
      <button onClick={() => setContador(contador + 1)}>
        Incrementar
      </button>
    </>
  );
}
```

No exemplo acima, existe um componente com um estado "contador":

- `contador` exibe o valor atual do estado dentro de um parágrafo `<p></p>`
- `setContador()` atualiza o estado com um novo valor sempre que `<button></button>` é pressionado
- `useState(0)` inicializa esse estado com valor zero

O segredo é que, toda vez que um estado é atualizado, o React **re-renderiza** o componente na interface, ou seja, a tela do usuário reage instantaneamente.

Isso permite que `<p>Valor: {contador}</p>` exiba o número correto para o usuário sem precisar recarregar a página por completo. Eis a grande diferença entre estados e variáveis comuns.

### Hooks (useState e useEffect)

Hooks são funções especiais do React que permitem usar recursos como **estados** e **efeitos colaterais** dentro de componentes.

- `useState`: cria e controla estados internos do componente
- `useEffect`: executa efeitos sempre que um componente atualiza

O `useEffect` normalmente é usado para executar operações externas ao componente: fazer requisições para APIs, disparar eventos na interface ou sincronizar os dados do componente.

```
import { useState, useEffect } from "react";

function App() {
  const [mensagem, setMensagem] = useState("Carregando...");

  useEffect(() => {
    setMensagem("Aplicação carregada!");
  }, []);

  return <h1>{mensagem}</h1>;
}
```

Note, no exemplo acima, que o `useEffect` é uma *arrow function* com um array no final. 

O array vazio `[]` indica que o efeito será executado após a primeira renderização do componente.

## Por que TypeScript?

JavaScript é uma linguagem com tipagem **dinâmica** e **fraca**, ou seja, as variáveis mudam de tipo livremente e o interpretador faz conversões de tipo automaticamente. 

Essa flexibilidade pode causar problemas difíceis de depurar em sistemas corporativos.

TypeScript é um **superconjunto** (*superset*) do JS que implementa **tipagem estática** através de um compilador `tsc`, que verifica os tipos do código antes da execução, exibindo os erros diretamente no editor.

| Característica | JavaScript (Dinâmico) | TypeScript (Estático) |
| --- | --- | --- |
| **Descoberta de Erros** | Apenas em tempo de execução (ao rodar o app). | Em tempo de compilação (antes de rodar). |
| **Autocomplete (IntelliSense)** | Limitado/Adivinhação. | Preciso e garantido. |
| **Refatoração** | Manual e propensa a erros. | Automatizada e segura em todo o projeto. |
| **Documentação** | Depende de comentários manuais. | O próprio tipo funciona como contrato e documentação viva. |

### Tipos básicos e inferências

O compilador do TS possui **inferência de tipo**, ele deduz o tipo da variável pelo seu valor inicial. Porém, você ainda pode declarar o tipo de forma explícita quando precisar.

```
// tipagem implícita
let nome = "Matheus"
// nome = 400 (gera erro ao tentar mudar string para number!)

// tipagem explícita
let matriculado: boolean = true
let idade: number = 20
let habilidades: string[] = ["HTML", "CSS", "JS"]
let habilidades2: Array<string> = ["NODE", "VITE", "TS"]
let notas: Array<number> = [8.0, 7.5, 9.0]

// tipo 'any' (evite usar)
let dadoQualquer: any = "Texto"
dadoQualquer = 100
dadoQualquer = false
```

Você também pode tipar funções, seus parâmetros e seus retornos.

```
function calcularMedia(nota1: number, nota2: number): number {
    let media: number = (nota1 + nota2) / 2
    return media
}

console.log(calcularMedia(notas[0], notas[1]))
```

Por padrão, parâmetros são obrigatórios. Para tornar um parâmetro opcional, adicione uma interrogação `?` antes das tipagens.

```
function exibirPerfil(nome: string, idade?: number): string {
    if (idade !== undefined) {
        return `Nome: ${nome} | Idade: ${idade}`
    }
    return `Nome: ${nome}`
}

console.log(exibirPerfil("Julia"))
console.log(exibirPerfil("Mateus", 22))
```

### Interfaces e Types

TS permite modelar estruturas de dados mais complexas e tipagens personalizadas.

---

`type alias` define tipos personalizados, incluindo uniões, tuplas e interseções.

```
// union
type CategoriaUsuario = "premium" | "vip" | "regular"
let categoria: CategoriaUsuario = "premium"

type ChaveDeAcesso = string | number
let chave: ChaveDeAcesso = "ad32r320"
chave = 1932109

// intersection
type Pessoa = {
    nome: string;
}

type Funcionario = {
    cargo: string;
}

type Colaborador = Pessoa & Funcionario
const dev: Colaborador = {
    nome: 'Ana',
    cargo: 'Desenvolvedora'
}
```

Use o *union type* `|` para aceitar diferentes tipos (funciona como "ou") e o *intersection type* `&` para exigir a combinação de todos os tipos (funciona como "e")

---

`interface` descreve um contrato em forma de objeto - use para transformar um objeto qualquer em um tipo de dado.

Suporta herança por meio de `extends`

```
// contratos

interface Endereco {
    cidade: string;
    estado: string;
    cep?: string; // opcional
}

interface Aluno {
    readonly id: string; // somente leitura
    nome: string;
    endereco: Endereco; // reutilização
}

// objeto tipado

const aluno01: Aluno = {
    id: 'dsm-001',
    nome: 'Amanda',
    endereco: {
        cidade: "Registro",
        estado: "SP"
    }
}
```

A principal diferença entre `interface` e `tipe = {}` é que o primeiro pode ser estendido e mesclado e só funciona com objetos, já o segundo não pode ser redeclarado e aceita qualquer tipo.

## Compilador

Navegadores não compreender TS nativamente. Por isso, o código passa por uma **transpilação** (tradução para arquivos JS). Esse processo é configurado num arquivo chamado `tsconfig.json`

Seus parâmetros mais comuns são:

- `target` : versão final do ECAMScript (ex: ES2022)
- `module` : sistema de módulos utilizado (ex: ESNext)
- `strict` : ativa checagem rigorosa de tipos (ex: true)

## Monorepo

Estratégia de desenvolvimento que mantém múltiplos projetos em um único repositório Git.

Algumas vantagens:

- Código compartilhado entre back-end e front-end
- Dependências unificadas entre as aplicações
- Única fonte de verdade, versionamento centralizado

Nesse semestre as pastas base serão `/backend`, `/app` e `landing`

### Setup

```
# cria e entra na pasta
mkdir projeto-monorepo
cd projeto-monorepo

# inicializa package.json
pnpm init
```

Em seguida, crie o arquivo `pnpm-worskpace.yaml` na raiz para definir os pacotes do monorepo, e crie suas pastas correspondentes usando `mkdir backend app landing`:

```
# pnpm-workspace.yaml
packages:
    - 'backend'
    - 'app'
    - 'landing'
```

### Aplicação React com Vite

Inicialize a aplicação React dentro de `/app`

```
cd app
pnpm create vite . --template react-ts
pnpm install
```

Para executar o projeto a partir da raiz, execute `pnpm --filter app dev`

Para executar dentro da pasta do front-end, execute:

```
cd app
pnpm dev
```