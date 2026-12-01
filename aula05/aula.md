# LDW - Aula 05

## Front-end com React

Utilizaremos o Tailwind como framework de estilização e o Vite como ferramenta de desenvolvimento da SPA.

Ecossistemas front-end modernos comumente usam Vite como ferramenta de automação e empacotamento de código com foco em alta performance.

O fato do Vite usar módulos nativos do navegador (ES Modules) torna a inicialização do servidor local e o HMR (*Hot Module Replacement*) instantâneos.

Ou seja, ele fornece um servidor local para rodar o app web e uma atualização dinâmica da aplicação conforme o desenvolvimento avança, evitando recarregar páginas do zero.

No projeto monorepo, o front-end principal reside em `/app`

```
# inicializa projeto React + TS
cd app
pnpm create vite . --template react-ts
pnpm install
```

Ele seguirá a estrutura inicial abaixo:

```
app/
├── src/
│   ├── components/         # Componentes visuais reutilizaveis (Button, Input, Tabela)
│   ├── services/           # Comunicacao HTTP com a API do Backend
│   ├── types/              # Interfaces e tipos compartilhados
│   ├── App.css             # Estilos da aplicacao
│   ├── App.tsx             # Componente raiz da aplicacao
│   ├── main.tsx            # Ponto de entrada que monta o React no DOM
│   └── vite-env.d.ts       # Tipagens de ambiente do Vite
├── index.html              # Raiz HTML da aplicacao
├── package.json            # Dependencias e scripts do projeto
├── tsconfig.json           # Configuracoes do compilador TypeScript
└── vite.config.ts          # Configuracoes do Vite
```

### JSX e TSX

JSX (JavaScript XML) é uma extensão de sintaxe para escrever código parecido com HTML em JS. Porém, arquivos `.jsx` não fazem checagem estática - erros em nomes ou tipos de variáveis só quebram quando o navegador vai rodar o app.

O TSX (TypeScript XML) resolve isso adicionando a segurança da tipagem estática. Durante o desenvolvimento, o compilador do TS valida tags, props, nomes, manipuladores de evento e outros.

No entanto, esse compilador precisa diferenciar `.jsx` de operadores matemáticos genéricos do TS. Então, ele exige algumas regras:

- Para declarar Generic em uma arrow function, adicione vírgula após o tipo

  - `const pegarPrimeiro = <T,>(lista: T[]): T => lista[0];` 
- Para converter tipos explicitamente, utilize `as` ao invés de `<>`
  - `const elemento = document.getElementById("root") as HTMLElement;`
- `JSX.Element` representa um único elemento JSX instanciado no Virtual DOM
- `React.ReactNode` é um tipo amplo que aceita qualquer conteúdo renderizável pelo React

### Componentes customizados

Em React TS, é uma boa prática tipar as `props` dos componentes, pois garante um autocompletar preciso, documenta o componente de forma viva e evita renderizar dados faltantes.

```
interface ExemploProps {
  titulo: string;
  ativo?: boolean; // Propriedade opcional
}

export function Exemplo({ titulo, ativo = false }: ExemploProps) {
  return <h1>{titulo} ({ativo ? 'Ativo' : 'Inativo'})</h1>;
}
```

Segue exemplo do componente customizado Button:
```
// src/components/Button.tsx
import type { ReactNode } from 'react';

export interface ButtonProps {
  children: ReactNode;
  variant?: 'primary' | 'secondary' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  type?: 'button' | 'submit' | 'reset';
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  onClick,
  type = 'button'
}: ButtonProps) {
  const estilosBase = {
    border: 'none',
    borderRadius: '6px',
    cursor: disabled || isLoading ? 'not-allowed' : 'pointer',
    fontWeight: 600,
    opacity: disabled || isLoading ? 0.6 : 1,
    transition: 'background-color 0.2s',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px'
  };

  const estilosVariantes = {
    primary: { backgroundColor: '#2563eb', color: '#ffffff' },
    secondary: { backgroundColor: '#4b5563', color: '#ffffff' },
    danger: { backgroundColor: '#dc2626', color: '#ffffff' }
  };

  const estilosTamanhos = {
    sm: { padding: '6px 12px', fontSize: '0.85rem' },
    md: { padding: '10px 18px', fontSize: '1rem' },
    lg: { padding: '14px 24px', fontSize: '1.15rem' }
  };

  return (
    <button
      type={type}
      style={{
        ...estilosBase,
        ...estilosVariantes[variant],
        ...estilosTamanhos[size]
      }}
      disabled={disabled || isLoading}
      onClick={onClick}
    >
      {isLoading ? 'Carregando...' : children}
    </button>
  );
}
```

### Definindo contrados de dados

A pasta `src/types` guardará as tipagens das entidades da API. 

Esses contratos também são chamados de DTOs (*Data Transfer Object*)

Por exemplo, um contrato para usuários:

```
// src/types/user.ts

// Contrato do Usuario retornado pelo banco de dados
export interface User {
  id: number;
  nome: string;
  email: string;
  createdAt: string;
}

// Dados necessarios para cadastrar um novo usuario
export interface CreateUserDTO {
  nome: string;
  email: string;
  senha_hash: string;
}
```

### Services

`src/services/api.ts` constitui a camada de serviços do front-end, onde ficam centralizadas as chamadas HTTP, evitando repetir URLs e cabeçalhos em vários componentes.

- Armazene a URL base do servidor numa variável que será usada por todas as chamadas, como `const API_BASE_URL = 'http://localhost:3000/api';`
- Crie uma classe de Service com métodos assíncronos nomeados conforme as convenções HTTP
- Importe e aplique as DTOs/contratos, tipando os parâmetros dos métodos
- Utilize a ferramenta nativa `fetch` para enviar as requisições
- Aguarde as respostas com `await`, trate cenários de erro e converta-as com `.json()`

### Ciclo de vida do useEffect

Para disparar uma requisição assim que o navegador montar um componente, utilize o hook `useEffect` com o array de dependências vazio `[]`

Além disso, aplique outras boas práticas:

- **Feedback imediato**: não deixe o usuário sem resposta visual enquanto a requisição não termina
- **Prevenção de cliques duplos**: desabilite botões de envio durante o processamento de requisições, evitando duplicatas
- **Apresentação clara de erros**: exiba mensagens objetivas acompanhadas de uma ação de recuperação (ex: botão de recarregar)