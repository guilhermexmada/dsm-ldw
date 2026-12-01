# Resumo de Revisão: Aula 07 (LDW): Rotas Privadas e Gestão de Sessão

Foco na lógica e no motivo de cada recurso. Os trechos de código são os da aula, **enxugados** (sem classes do Tailwind e sem alguns *fallbacks*); os trechos omitidos aparecem como `// ...`. Comentários iniciados por `// →` foram acrescentados para explicar o porquê.

Esta aula é o **lado do frontend** da aula 04: lá a API emitia e validava o token; aqui o React **guarda o token, compartilha a sessão entre as telas e bloqueia a navegação** de quem não está logado.

---

## 1. Visão geral da arquitetura

| Peça | Responsabilidade |
|---|---|
| **React Router** | Trocar de tela sem recarregar a página (SPA) |
| **AuthContext + AuthProvider** | Guardar a sessão (user, token) em um estado **global** |
| **useAuth** | Dar acesso fácil e seguro a essa sessão em qualquer componente |
| **localStorage** | Manter a sessão depois de um F5 |
| **ProtectedRoute / PublicOnlyRoute** | Decidir quem pode ver cada grupo de rotas |
| **AppLayout + Outlet** | Estrutura comum (cabeçalho, botão Sair) das telas internas |

Fluxo completo:

```
Usuário anônimo acessa /dashboard
  → ProtectedRoute bloqueia → /login
  → POST /api/auth/login → recebe o token
  → AuthProvider atualiza o estado e o localStorage
  → redireciona para /dashboard
Logout → limpa estado e localStorage → /login
```

---

## 2. Roteamento em SPA com React Router

### MPA × SPA

| | MPA (tradicional) | SPA (React Router) |
|---|---|---|
| Ao clicar em um link | Nova requisição HTTP e **recarga da página inteira** | O router **intercepta** a mudança de URL |
| Quem monta a tela | O servidor devolve um HTML novo | O React monta o componente no navegador |
| Histórico | Gerenciado pelo navegador | Atualizado via *HTML5 History API*, sem reload |

**Por que importa:** sem recarga, o **estado em memória (incluindo a sessão) não se perde** ao navegar, e a troca de tela é instantânea.

### Componentes essenciais

| Componente / hook | Para que serve |
|---|---|
| `BrowserRouter` | Envolve o app e sincroniza as rotas com a barra de endereço |
| `Routes` / `Route` | Associam um `path` a um `element` |
| `Link` / `NavLink` | Navegam sem recarregar (`NavLink` sabe se está ativo) |
| `Outlet` | **Ponto onde as rotas filhas aparecem** dentro de um layout |
| `Navigate` | Redireciona de forma declarativa (no JSX) |
| `useNavigate` | Redireciona por código, **depois de uma ação** (ex.: login concluído) |

### `replace`: por que usar após login e logout

```tsx
navigate('/dashboard', { replace: true });
<Navigate to="/login" replace />
```

`replace` **substitui** a entrada atual do histórico em vez de empilhar uma nova. Assim, o botão **Voltar** não leva o usuário de volta à tela de login (depois de entrar) nem a uma tela protegida (depois de sair).

### Layout compartilhado com `Outlet`

Sem layout, cada tela interna repetiria cabeçalho e menu. O `AppLayout` define a moldura uma vez, e o `<Outlet />` é o "buraco" onde entra cada página:

```tsx
export function AppLayout() {
  return (
    <div>
      <header>{/* título, links Painel/Perfil, botão Sair */}</header>
      <main>
        <Outlet />   {/* → aqui entra /dashboard, /perfil... */}
      </main>
    </div>
  );
}

// No App.tsx: Route pai SEM path, só com o layout
<Route element={<AppLayout />}>
  <Route path="/dashboard" element={<Dashboard />} />
  <Route path="/perfil" element={<Perfil />} />
</Route>
```

---

## 3. Gestão de sessão global: Context API

### O problema: *prop drilling*

Os dados do usuário são usados em vários pontos (Navbar, menus, guards, formulários). Só com `useState`, eles precisariam ser **repassados por props através de componentes que não os usam**:

```
App (user, token) → Layout → Sidebar → UserProfileCard   ← só este usa
```

Com a Context API, o estado fica em um **provedor** e cada componente o consome diretamente pelo hook `useAuth()`.

### Por que Context API (e não Zustand ou Redux)?

| | Context API | Zustand | Redux Toolkit |
|---|---|---|---|
| Dependências | Nativa do React | Leve (externa) | Robusta (externa) |
| Ideal para | Sessão, tema, idioma | Carrinho, filtros em tempo real | Sistemas corporativos grandes |
| Frequência de mudança | **Baixa** | Alta | Alta |

**Justificativa da aula:** dados de autenticação **mudam raramente** (só no login e no logout), então a solução **nativa e mais simples** é suficiente. É também o padrão usado pelos SDKs de autenticação (Supabase, Firebase, Clerk, Auth0).

### As quatro peças

**1. O contrato (tipos):** define o que o contexto oferece.

```ts
// src/types/auth.ts
export interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;          // → essencial para evitar o "flicker" (seção 4)
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
}
```

**2. O contexto:** apenas o "canal" de comunicação.

```ts
// src/contexts/AuthContext.ts
export const AuthContext = createContext<AuthContextType | undefined>(undefined);
```

Fica em um arquivo `.ts` **separado** do provedor por causa da regra `react-refresh/only-export-components`: misturar os dois quebra o Fast Refresh (HMR) do Vite.

**3. O provedor:** guarda o estado, persiste e expõe `login` e `logout`.

```tsx
// src/contexts/AuthProvider.tsx (enxugado)
const STORAGE_TOKEN_KEY = '@app:token';
const STORAGE_USER_KEY = '@app:user';

export function AuthProvider({ children }: AuthProviderProps) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);  // → começa TRUE

  // → Roda uma vez ao abrir o app: tenta RESTAURAR a sessão salva
  useEffect(() => {
    function carregarSessaoArmazenada() {
      try {
        const tokenSalvo = localStorage.getItem(STORAGE_TOKEN_KEY);
        const usuarioSalvo = localStorage.getItem(STORAGE_USER_KEY);
        if (tokenSalvo) {
          setToken(tokenSalvo);
          // ... restaura o user salvo (ou decodifica o payload do JWT)
        }
      } catch (erro) {
        localStorage.removeItem(STORAGE_TOKEN_KEY);   // → dado corrompido: descarta
        localStorage.removeItem(STORAGE_USER_KEY);
      } finally {
        setIsLoading(false);   // → só agora a sessão está "decidida"
      }
    }
    carregarSessaoArmazenada();
  }, []);

  async function login(credentials: LoginCredentials): Promise<void> {
    const resposta = await fetch('http://localhost:3000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials)
    });
    if (!resposta.ok) {
      // ... extrai a mensagem de erro da API
      throw new Error(mensagemErro);   // → quem chamou (tela de Login) exibe o erro
    }
    const dados = await resposta.json();
    const tokenRecebido: string = dados.token || /* ... */;
    // ... obtém o usuário da resposta ou do payload do JWT

    setToken(tokenRecebido);             // → estado em memória: atualiza a tela
    setUser(usuarioRecebido);
    localStorage.setItem(STORAGE_TOKEN_KEY, tokenRecebido);                    // → persistência:
    localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(usuarioRecebido));   //   sobrevive ao F5
  }

  function logout(): void {
    setUser(null);
    setToken(null);
    localStorage.removeItem(STORAGE_TOKEN_KEY);
    localStorage.removeItem(STORAGE_USER_KEY);
  }

  const isAuthenticated = Boolean(token);   // → derivado: tem token = está logado

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
```

Pontos de lógica:
- **Dois lugares de armazenamento, dois objetivos:** o `useState` faz a interface reagir; o `localStorage` mantém a sessão depois de recarregar a página.
- **`isAuthenticated` não é armazenado**, é **calculado** a partir do token, então nunca fica fora de sincronia.
- O nome do usuário pode ser lido do **payload do JWT** porque ele é só Base64, ou seja, legível (conceito da aula 04).

**4. O hook `useAuth`:** atalho com proteção.

```ts
// src/hooks/useAuth.ts
export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth deve ser utilizado obrigatoriamente dentro de um <AuthProvider>');
  }
  return context;
}
```

Os componentes não importam o contexto diretamente. Se alguém usar `useAuth` fora do `AuthProvider`, recebe um **erro claro** em vez de um `undefined` silencioso.

### Ciclo de vida da sessão

1. App monta → `isLoading = true`, `user` e `token` = `null`.
2. `useEffect` lê o `localStorage`.
3. Encontrou token → preenche `user` e `token` (`isAuthenticated = true`). Não encontrou → continua deslogado.
4. `isLoading = false` → **só agora** as rotas podem decidir com segurança.

---

## 4. Rotas protegidas (*Guard Routes*)

### O que é
Uma barreira **na camada de roteamento**: antes de montar a tela, consulta `useAuth()`. Sem sessão válida, não renderiza e redireciona para `/login`. É o equivalente, no frontend, ao `authMiddleware` da aula 04.

### O problema do *flicker* e o papel do `isLoading`
Ao abrir o app (ou dar F5), o estado nasce **vazio** antes de o `useEffect` ler o `localStorage`. Se o guard olhasse só `isAuthenticated`, um usuário **legitimamente logado seria jogado para o login** por um instante. Por isso, **primeiro espera, depois decide**.

```
Acessa /dashboard → isLoading? ─sim→ spinner (aguarda)
                        └─não→ isAuthenticated? ─sim→ renderiza a rota
                                     └─não→ /login (guardando a origem)
```

### `ProtectedRoute`

```tsx
export function ProtectedRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  // 1. Sessão ainda sendo lida: NÃO decide nada, só mostra carregamento
  if (isLoading) {
    return <p>Verificando credenciais de acesso...</p>;  // (spinner na aula)
  }

  // 2. Não logado: vai para /login lembrando de onde veio
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 3. Logado: libera as rotas filhas
  return <Outlet />;
}
```

- **`state={{ from: location }}`:** depois do login, o usuário volta para a página que **tentou** acessar, e não sempre para o painel.
- **`replace`:** a rota bloqueada não fica no histórico.
- **`<Outlet />`:** o guard não sabe quais telas protege; ele só decide **se** as filhas aparecem. Por isso serve para qualquer grupo de rotas.

### `PublicOnlyRoute`: o caminho inverso

```tsx
export function PublicOnlyRoute() {
  const { isAuthenticated, isLoading } = useAuth();
  if (isLoading) return null;
  if (isAuthenticated) return <Navigate to="/dashboard" replace />;  // → logado não vê o login
  return <Outlet />;
}
```

| | `ProtectedRoute` | `PublicOnlyRoute` |
|---|---|---|
| Quem acessa | Só autenticados | Só **não** autenticados |
| Durante `isLoading` | Spinner | `null` |
| Se a condição falhar | `/login` com `state.from` | `/dashboard` |

### A tela de Login: usando o contexto e a origem

```tsx
const { login } = useAuth();
const navigate = useNavigate();
const location = useLocation();

// → para onde ir depois: a rota de origem ou, por padrão, o painel
const rotaDestino = (location.state as { from?: { pathname: string } })?.from?.pathname || '/dashboard';

async function handleSubmit(e: React.FormEvent) {
  e.preventDefault();
  // ... valida campos vazios
  try {
    setCarregando(true);
    await login({ email, password });          // → o AuthProvider faz o fetch e salva a sessão
    navigate(rotaDestino, { replace: true });  // → login sai do histórico
  } catch (err) {
    setErro(err instanceof Error ? err.message : 'Falha ao autenticar usuário.');
  } finally {
    setCarregando(false);
  }
}
```

A tela **não sabe nada de fetch nem de localStorage**: só chama `login()`. Essa é a vantagem de concentrar a lógica no provedor.

### Consumindo a sessão nas telas

```tsx
// AppLayout: nome do usuário e logout
const { user, logout } = useAuth();
<span>{user?.nome || user?.email}</span>
<button onClick={logout}>Sair</button>
```

Ao clicar em **Sair**, o `token` vira `null`, `isAuthenticated` vira `false` e o `ProtectedRoute` **redireciona sozinho** para `/login`, porque a mudança no contexto faz os consumidores renderizarem de novo.

### A árvore de rotas: a ordem dos envoltórios importa

```tsx
<AuthProvider>               {/* → 1º: a sessão existe para TODOS abaixo */}
  <BrowserRouter>
    <Routes>
      <Route element={<PublicOnlyRoute />}>
        <Route path="/login" element={<Login />} />
      </Route>

      <Route element={<ProtectedRoute />}>     {/* → porteiro */}
        <Route element={<AppLayout />}>        {/* → moldura */}
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/perfil" element={<Perfil />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  </BrowserRouter>
</AuthProvider>
```

- O `AuthProvider` fica **por fora** para que guards e páginas consigam usar `useAuth`.
- A rota `*` manda para `/dashboard`; se o usuário não estiver logado, o `ProtectedRoute` o leva ao `/login`. Um único fallback serve aos dois casos.

### Ponto importante (complementar à aula)
O guard controla a **experiência de navegação**, mas roda no navegador e pode ser contornado. Quem **realmente protege os dados** é a API, com o `authMiddleware` validando o token em cada requisição (aula 04). As duas camadas se complementam.

---

## 5. Checklist de validação (do laboratório)

1. Sem login, acessar `/dashboard` → vai para `/login`.
2. Login válido → vai para `/dashboard`.
3. **F5** → a sessão continua (com carregamento breve).
4. **Sair** → limpa o `localStorage` e o contexto → `/login`.
5. **Voltar** após o logout → o dashboard **não** aparece.

Cada item testa um conceito: guard, `login`, persistência + `isLoading`, `logout` e `replace`.

---

## 6. Pegadinhas para a prova objetiva

- Context API para autenticação → dados **mudam pouco** e a solução é **nativa** (sem dependências). Não é por ser a "única que mexe no localStorage", nem porque o Redux foi descontinuado.
- `isLoading` antes de `isAuthenticated` → evita **redirecionar indevidamente para `/login`** enquanto o `localStorage` é lido.
- `replace` → **substitui a entrada do histórico**, então o Voltar não retorna à rota anterior. Não tem relação com senha nem com recarregar HTML.
- `<Outlet />` → **onde as rotas filhas são renderizadas** dentro do layout pai.
- `Navigate` = redirecionamento **declarativo** (JSX); `useNavigate` = **programático** (após uma ação).
- *Prop drilling* = repassar props por componentes intermediários que não as usam.
- `useAuth` fora do `AuthProvider` → **lança erro**.
- `AuthContext` separado do `AuthProvider` → por causa do **Fast Refresh** do Vite.

---

## 7. Perguntas-modelo para a discursiva

1. **Explique o que é *prop drilling* e como a Context API resolve o problema.**
   Pontos-chave: dados repassados por intermediários que não os usam; provedor global; consumo direto via `useAuth`.

2. **Por que a Context API foi escolhida para a sessão, e não Zustand ou Redux?**
   Pontos-chave: baixa frequência de mudança (login/logout); nativa; simplicidade; padrão dos SDKs de autenticação.

3. **Descreva o ciclo de vida da sessão ao recarregar a página e o papel do `isLoading`.**
   Pontos-chave: estado nasce vazio; `useEffect` lê o `localStorage`; *flicker*; o guard espera antes de decidir.

4. **Como funciona um `ProtectedRoute` e por que ele usa `state={{ from: location }}` e `replace`?**
   Pontos-chave: consulta `useAuth`; spinner, redirecionamento ou `Outlet`; volta à rota de origem; histórico limpo.

5. **Qual a diferença entre o estado do React e o `localStorage` na gestão de sessão?**
   Pontos-chave: memória (reatividade da interface) × persistência (sobrevive ao F5); por isso o `login` grava nos dois e o `logout` limpa os dois.

6. **Proteger rotas no frontend é suficiente para garantir a segurança dos dados? Justifique.**
   Pontos-chave: o guard só controla a navegação no cliente; a API valida o token no middleware; as camadas são complementares.