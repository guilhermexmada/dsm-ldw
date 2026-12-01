# LDW - Aula 04 (Autenticação JWT)

> Foco: **entender a lógica e o porquê** de cada recurso. Os trechos de código são os da aula (Opção A, JWT nativo, salvo indicação). Os comentários `// 💡` foram acrescentados para explicar o motivo de cada linha importante.
> Ao final há "pegadinhas" para a prova objetiva e perguntas-modelo para a discursiva.

---

## 1. O problema que estamos resolvendo

Uma API precisa responder a duas perguntas:

1. **Quem é você?** → **Autenticação** (provar identidade: email + senha).
2. **Você pode acessar isto?** → **Autorização** (liberar ou bloquear um recurso).

Nesta aula, a autenticação gera um **token** e a autorização é feita por um **middleware** que confere esse token antes de liberar as rotas privadas.

**Mapa dos arquivos e responsabilidades:**

| Arquivo | Responsabilidade |
|---|---|
| `config/auth.ts` | Guardar o segredo que assina os tokens |
| `UserController.create` | **Cadastro**: gera o hash da senha |
| `AuthController.login` | **Login**: confere a senha e emite o token |
| `middlewares/authMiddleware.ts` | **Porteiro**: valida o token antes das rotas privadas |
| `AuthController.profile` | Rota protegida: usa o usuário já validado |
| `routes/authRoutes.ts` | Define o que é público e o que é protegido |

---

## 2. Autenticação *stateless* (sem estado)

**Ideia central:** APIs REST são *stateless*. O servidor **não guarda** quem está logado (nem em memória nem em banco de sessões). Toda a informação de identidade **viaja dentro do token**, assinada pelo servidor.

**Fluxo completo:**

```
Cliente                                   Servidor
  │  POST /api/auth/login {email, senha}     │
  │ ───────────────────────────────────────► │ valida credenciais
  │ ◄─────────────────────────────────────── │ 200 { token: "eyJ..." }
  │                                          │
  │  GET /api/auth/profile                   │
  │  Authorization: Bearer eyJ...            │
  │ ───────────────────────────────────────► │ só confere a ASSINATURA
  │ ◄─────────────────────────────────────── │ 200 { id, email, nome }
```

**Por que isso é bom?**
- O servidor não precisa "lembrar" de ninguém → mais simples e **escala melhor** (qualquer instância do servidor valida o token sozinha).
- Combina com o princípio REST: cada requisição carrega tudo o que é necessário para ser atendida.

> 🎯 **Para a prova:** JWT é *stateless* porque **o servidor não mantém sessões**; os dados de identidade estão **dentro do token assinado**.

---

## 3. Anatomia do JWT

Um JWT é uma única string com **três partes separadas por ponto**:

```
eyJhbGciOiJIUzI1NiJ9 . eyJpZCI6MSwiZW1haWwiOiJhbHVub0BmYXRlYyJ9 . k3Jf9...xQ
       HEADER                       PAYLOAD                          SIGNATURE
```

Decodificando o Base64 das duas primeiras partes, qualquer pessoa lê:

```json
// HEADER: como o token foi assinado
{ "alg": "HS256", "typ": "JWT" }

// PAYLOAD: quem é o dono do token (dados públicos!)
{ "id": 1, "email": "aluno@fatec.sp.gov.br", "nome": "Aluno FATEC", "exp": 1767225600 }
```

| Parte | O que contém | Para que serve |
|---|---|---|
| **Header** | Tipo (`JWT`) e algoritmo (`HS256`) | Diz *como* o token foi assinado |
| **Payload** | Dados públicos do usuário | Identifica quem é o dono do token |
| **Signature** | Calculada a partir de header + payload + **chave secreta** | Garante que o conteúdo **não foi alterado** |

### ⚠️ Codificar ≠ criptografar ≠ assinar

- O payload é só **Base64**: **qualquer pessoa consegue ler** (cole um token em jwt.io e veja). **Nunca coloque senha nele.**
- A **assinatura** não esconde nada; ela **prova integridade**. Se alguém trocar `"id": 1` por `"id": 2`, a assinatura deixa de bater e o servidor responde **401**.

> O payload é **visível, mas à prova de adulteração**.

### A chave secreta: `config/auth.ts`

```ts
import dotenv from 'dotenv';
dotenv.config();  // 💡 carrega as variáveis do arquivo .env

export const JWT_SECRET = process.env.JWT_SECRET || 'chave_secreta_padrao';
// 💡 Só quem conhece o segredo gera assinaturas válidas.
// 💡 Fica no .env (fora do código público) porque, se vazar, qualquer um FORJA tokens.
// 💡 O valor padrão só serve para desenvolvimento; em produção ele é um risco.
```

### Por que o token expira?
Como o servidor não guarda sessões, ele não consegue "deslogar" um token já emitido. A **expiração (1h) limita o estrago** se o token for roubado. Em troca, o usuário precisa fazer login de novo depois.

---

## 4. Criptografia de senhas (hash com bcrypt): o cadastro

### Por que não salvar a senha como texto?
Se o banco vazar, todas as senhas ficariam expostas, inclusive as que o usuário repete em outros sites. Por isso guardamos apenas o **hash** (coluna `senha_hash`).

- **Hash é de mão única:** dá para gerar o hash a partir da senha, mas **não dá para voltar** do hash para a senha.
- **Salt:** um valor aleatório misturado à senha. Assim, **senhas iguais geram hashes diferentes**, o que impede ataques com tabelas de hashes prontas.
- **Custo (10):** deixa o bcrypt **propositalmente lento**, o que torna a força bruta cara.

```ts
// Mesma senha "123456" gerando o hash duas vezes:
await bcrypt.hash('123456', 10); // $2a$10$N9qo8uLOickgx2ZMRZoMye...
await bcrypt.hash('123456', 10); // $2a$10$7EqJtq98hPqEX7fNZaFWoO...  ← diferente (salt)
//                                  ↑   ↑
//                          algoritmo  custo (o salt fica guardado dentro do próprio hash)
```

### `UserController.create`: `POST /api/users`

```ts
public static async create(req: Request, res: Response): Promise<Response> {
  try {
    const { nome, email, password } = req.body;

    // 💡 Validação: não processa requisição incompleta → 400
    if (!nome || !email || !password) {
      return res.status(400).json({ erro: 'Nome, email e senha sao obrigatorios.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ erro: 'A senha deve conter no minimo 6 caracteres.' });
    }

    // 💡 Email identifica o usuário de forma única → duplicado = 409 Conflict
    // 💡 trim + toLowerCase: "Ana@X.com " e "ana@x.com" são o mesmo usuário
    const userExistente = await User.findOne({ where: { email: email.trim().toLowerCase() } });
    if (userExistente) {
      return res.status(409).json({ erro: 'Ja existe um usuario cadastrado com este e-mail.' });
    }

    // 💡 O CORAÇÃO DO CADASTRO: transforma a senha em hash (salt, custo 10)
    const senha_hash = await bcrypt.hash(password, 10);

    const novoUser = await User.create({
      nome: nome.trim(),
      email: email.trim().toLowerCase(),
      senha_hash               // 💡 salva o HASH; a senha original é descartada
    });

    // 💡 Devolve só dados públicos: o hash NUNCA sai do servidor
    return res.status(201).json({
      mensagem: 'Usuario cadastrado com sucesso!',
      usuario: { id: novoUser.id, nome: novoUser.nome, email: novoUser.email }
    });
  } catch (error: any) {
    return res.status(500).json({ erro: 'Erro ao cadastrar usuario.', detalhe: error.message });
  }
}
```

> ⚠️ Erro comum da aula: `Illegal arguments: string, undefined` no `bcrypt.compare`. Ele acontece quando o model declara `public senha_hash!: string;`, que sobrescreve o valor vindo do Sequelize. A correção é usar `declare senha_hash: string;`.

---

## 5. Login: conferir a senha e emitir o token

### `AuthController.login`: `POST /api/auth/login`

```ts
public static async login(req: Request, res: Response): Promise<Response> {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ erro: 'Email e senha sao obrigatorios.' });
    }

    const user = await User.findOne({ where: { email: email.trim().toLowerCase() } });
    if (!user || !user.senha_hash) {
      return res.status(401).json({ erro: 'Credenciais invalidas.' });
    }

    // 💡 compare: aplica o MESMO salt (guardado no hash) à senha digitada e compara.
    // 💡 Não dá para fazer hash() de novo e comparar strings: o salt seria outro!
    const senhaValida = await bcrypt.compare(password, user.senha_hash);
    if (!senhaValida) {
      return res.status(401).json({ erro: 'Credenciais invalidas.' });
      // 💡 MESMA mensagem para email inexistente e senha errada:
      //    assim o atacante não descobre quais emails estão cadastrados.
    }

    // 💡 Gera o token: payload (dados PÚBLICOS) + segredo + validade
    const token = jwt.sign(
      { id: user.id, email: user.email, nome: user.nome },  // payload: SEM senha!
      JWT_SECRET,                                          // assina com o segredo
      { expiresIn: '1h' }                                  // limita a vida útil
    );

    return res.status(200).json({ mensagem: 'Login realizado com sucesso!', token });
  } catch (error: any) {
    return res.status(500).json({ erro: error.message });
  }
}
```

**Lógica do login em 3 passos:** encontrar o usuário → provar que a senha bate (`compare`) → emitir a "credencial" assinada (`sign`).

---

## 6. Duas formas de implementar: JWT nativo × Supabase Auth

Na Opção B, o mesmo login vira uma chamada ao serviço:

```ts
// Opção B: o Supabase faz o hash, a comparação e a emissão do token
const { data, error } = await supabase.auth.signInWithPassword({ email, password });

if (error || !data.session) {
  return res.status(401).json({ erro: 'Credenciais invalidas.' });
}
return res.status(200).json({ mensagem: 'Login realizado com sucesso!', token: data.session.access_token });
```

| Aspecto | **Opção A: JWT nativo** | **Opção B: Supabase Auth** |
|---|---|---|
| Quem faz o trabalho | A própria API (`bcryptjs` + `jsonwebtoken`) | Serviço gerenciado na nuvem |
| Onde ficam as senhas | Banco local (`senha_hash`) | No Supabase |
| Cadastro / login | `bcrypt.hash` / `compare` + `jwt.sign` | `signUp` / `signInWithPassword` |
| Verificar token | `jwt.verify` **local** (confere a assinatura) | `getUser(token)` **pergunta ao Supabase** |
| Configuração | `JWT_SECRET` | `SUPABASE_URL`, `SUPABASE_ANON_KEY` |
| Funciona offline? | Sim | Não |

**Lógica da escolha:** na Opção A você tem **controle total** e também **responsabilidade total**. Na Opção B você **delega** a parte sensível a um especialista, escreve menos código e passa a depender da nuvem.

---

## 7. Proteção de rotas com middleware

### O que é e por que usar?
Um middleware é uma **função intermediária** que intercepta a requisição **antes do Controller**, como um **porteiro**.

- **Reaproveitamento:** a verificação fica em um só lugar, em vez de repetida em cada Controller.
- **Separação de responsabilidades:** o Controller cuida da regra de negócio e o middleware cuida da segurança.

```
Requisição ──► authMiddleware ──(token OK → next())──► Controller ──► 200
                     │
                     └──(sem token / inválido)──► 401 (Controller NEM roda)
```

### `authMiddleware` (Opção A)

```ts
import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { JWT_SECRET } from '../config/auth';

export function authMiddleware(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;   // "Bearer eyJhbGci..."

    // 💡 1. Existe token no formato padrão? Se não → barra na porta
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ erro: 'Token nao fornecido.' });
    }

    // 💡 2. "Bearer eyJ...".split(' ') → ["Bearer", "eyJ..."] → pega a posição [1]
    const token = authHeader.split(' ')[1];

    // 💡 3. Recalcula a assinatura com o segredo e compara.
    //    Se o payload foi alterado OU o token expirou → LANÇA ERRO → cai no catch
    const usuarioDecodificado = jwt.verify(token, JWT_SECRET);

    // 💡 4. "Carimba" a requisição com o usuário: o Controller vai ler daqui
    (req as any).user = usuarioDecodificado;

    // 💡 5. Libera a passagem para o próximo da fila (o Controller)
    return next();
  } catch (error: any) {
    return res.status(401).json({ erro: 'Token invalido ou expirado.' });
  }
}
```

Na **Opção B**, só o passo 3 muda: em vez de verificar localmente, o middleware (agora `async`) **pergunta ao Supabase**:

```ts
const { data, error } = await supabase.auth.getUser(token);
if (error || !data.user) {
  return res.status(401).json({ erro: 'Token invalido ou expirado.' });
}
(req as any).user = data.user;
```

### O papel do `next()`
`next()` **passa o controle adiante** (para o próximo middleware ou o Controller). Se o middleware **responder com 401 em vez de chamar `next()`**, o Controller **nunca é executado**.

### Por que `req.user`?
É a forma de **entregar ao Controller quem é o usuário** já verificado. Graças a isso, a rota de perfil fica muito simples:

```ts
// AuthController.profile: GET /api/auth/profile
public static async profile(req: Request, res: Response): Promise<Response> {
  const user = (req as any).user;  // 💡 já validado pelo middleware: nada de checar token aqui!

  if (!user) {
    return res.status(401).json({ erro: 'Usuario nao autenticado.' });
  }
  return res.status(200).json({ id: user.id, email: user.email, nome: user.nome });
}
```

> `(req as any)` é um "atalho" que desliga a checagem de tipos do TypeScript. A aula também sugere declarar `user?: any` em um `express.d.ts`, que remove o cast, mas continua sem tipagem real.

### Registrando as rotas: a ordem importa

```ts
const router = Router();

// Rota PÚBLICA: qualquer um acessa (afinal, é aqui que se OBTÉM o token)
router.post('/login', AuthController.login);

// Rota PROTEGIDA: o middleware vem ANTES do controller
router.get('/profile', authMiddleware, AuthController.profile);
//                     └── 1º porteiro ┘ └── 2º só roda se next() ┘
```

> 💡 Conceito complementar (não aparece na aula): **401 Unauthorized** = não autenticado (sem token ou token inválido). **403 Forbidden** = autenticado, mas **sem permissão** para aquele recurso.

---

## 8. Testando o fluxo (`requests.http` / Thunder Client)

```http
### 1. Criar usuário → 201 (senha vira hash no banco)
POST http://localhost:3000/api/users
Content-Type: application/json

{ "nome": "Aluno FATEC", "email": "aluno@fatec.sp.gov.br", "password": "123456" }

### 2. Login → 200 + token
# @name login
POST http://localhost:3000/api/auth/login
Content-Type: application/json

{ "email": "aluno@fatec.sp.gov.br", "password": "123456" }

### 💡 reaproveita o token da resposta do login (sem copiar e colar)
@token = {{login.response.body.token}}

### 3. Perfil COM token → 200
GET http://localhost:3000/api/auth/profile
Authorization: Bearer {{token}}

### 4. Perfil SEM token → 401 (prova que a rota está protegida)
GET http://localhost:3000/api/auth/profile
```

---

## 9. Códigos de status usados na aula

| Código | Quando aparece |
|---|---|
| **200 OK** | Login bem-sucedido / perfil retornado |
| **201 Created** | Usuário cadastrado |
| **400 Bad Request** | Campos faltando, senha curta |
| **401 Unauthorized** | Credenciais inválidas, token ausente ou inválido/expirado |
| **409 Conflict** | Email já cadastrado |
| **500 Internal Server Error** | Erro inesperado no servidor |

---

## 10. ✅ Pegadinhas para a prova objetiva

- JWT é *stateless* → o servidor **não guarda sessão**.
- A **assinatura garante integridade e autenticidade**; ela **não criptografa** nem comprime o token.
- O payload é **Base64**, legível por qualquer um → **nada de senha nele**.
- Cabeçalho padrão: **`Authorization: Bearer <token>`** (e não `X-Auth-Token`, `Authentication: Token` ou `Content-Type: application/jwt`).
- Token ausente ou inválido → **401** (e não 400, 404 ou 200).
- `next()` → **passa o controle** para o próximo middleware ou controller.
- `bcrypt.hash` no **cadastro**, `bcrypt.compare` no **login**, `jwt.sign` no **login**, `jwt.verify` no **middleware**.
- **Hash é de mão única**; o **salt** faz senhas iguais terem hashes diferentes.
- Email duplicado → **409**.

---

## 11. ✍️ Perguntas-modelo para a discursiva

1. **Explique por que a autenticação com JWT é chamada de *stateless* e qual vantagem isso traz.**
   *Pontos-chave:* servidor não guarda sessão; identidade viaja no token assinado; cada requisição é autossuficiente; facilita escalar.

2. **Qual a diferença entre codificar e assinar um JWT? Por que não se deve colocar a senha no payload?**
   *Pontos-chave:* Base64 é legível; a assinatura (`jwt.sign` com `JWT_SECRET`) só detecta alteração; o payload não é secreto.

3. **Por que senhas são armazenadas como hash e não em texto puro? Qual o papel do salt?**
   *Pontos-chave:* vazamento do banco; hash de mão única; salt impede hashes iguais e tabelas prontas; custo deixa a força bruta lenta; por isso o login usa `compare`.

4. **O que é um middleware de autenticação e qual a função do `next()`?**
   *Pontos-chave:* porteiro antes do Controller; extrai o token do header `Bearer`; `jwt.verify`; preenche `req.user`; `next()` libera; sem `next()` responde 401.

5. **Por que o login retorna a mesma mensagem para email inexistente e para senha errada?**
   *Pontos-chave:* não revelar quais emails estão cadastrados (segurança).

6. **Compare a implementação com JWT nativo e com Supabase Auth.**
   *Pontos-chave:* controle × delegação; local/offline × nuvem; `jwt.verify` local × `getUser` no provedor.