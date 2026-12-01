# LDW - Aula 03

## Rotas e Controllers

Uma API Restful (*Representational State Transfer*) é um modelo de arquitetura amplamente usado em sistemas web, a qual segue alguns princípios:

- **Cliente-Servidor**: separação clara entre quem consome a interface (front) e quem processa dados e regras de negócio (back)
- **Sem estado (stateless)**: cada requisição contém todas as informações necessárias para ser processada. O servidor não mantém sessões em memória para requisições subsequentes.
- **Orientação a recursos**: todas as entidades do sistema são tratadas como recursos identificados por URLs limpas e substativas

### Verbos e Códigos HTTP

| Método HTTP | Operação CRUD             | Finalidade                                              | Exemplo de Rota                        |
| ----------- | ------------------------- | ------------------------------------------------------- | -------------------------------------- |
| `GET`       | **Read (Leitura)**        | Buscar um recurso ou listar coleções                    | `GET /api/users` ou `GET /api/users/1` |
| `POST`      | **Create (Criação)**      | Criar um novo recurso no sistema                        | `POST /api/users`                      |
| `PUT`       | **Update (Substituição)** | Atualizar todos os dados de um recurso existente        | `PUT /api/users/1`                     |
| `PATCH`     | **Update (Modificação)**  | Atualizar parcialmente campos específicos de um recurso | `PATCH /api/users/1`                   |
| `DELETE`    | **Delete (Exclusão)**     | Remover um recurso existente                            | `DELETE /api/users/1`                  |


- `200 OK`: A requisição foi processada com sucesso e os dados são retornados no corpo da resposta.
- `201 Created`: Um novo recurso foi criado com sucesso no banco de dados.
- `204 No Content`: A ação foi realizada com sucesso, mas não há conteúdo a ser retornado no corpo (comum em operações DELETE).
- `400 Bad Request`: A requisição contém parâmetros inválidos, dados faltantes ou incorretos enviados pelo cliente.
- `404 Not Found`: O recurso solicitado (ou o ID especificado na URL) não existe no banco de dados.
- `500 Internal Server Error`: Ocorreu uma exceção inesperada ou erro interno durante o processamento no servidor.

### Modularização das rotas

Conforme o projeto cresce, manter todas as rotas em `server.ts` fica insustentável.

O Express fornece a classe `Router` para dividir as rotas da aplicação em módulos identificados pelo recurso envolvido.

As rotas ficarão em `src/routes` e, ao invés de usarem a instância `app`, cada arquivo de rota instancia `const router = Router()` para definir `router.get()`, `router.post()`, `router.put`, `router.delete()`, etc.

Também é importante exportar cada rota e centralizá-las em `src/routes/index.ts`, que fica responsável por agrupar as rotas de diferentes recursos, geralmente adicionando os prefixos corretos: 

```
const router = Router()

router.use('/users', userRoutes)

export {router as appRoutes}
```

Essas rotas agrupadas são importadas em `server.ts` sob um novo prefixo `app.use('/api', appRoutes)`

### Arquitetura MVC e Controllers

O **MVC** (Model-View-Controller) é um padrão de arquitetura de software que divide a aplicação em 3 camadas de responsabilidade:

- `models` : cuida da persistência dos dados, gerenciando as regras das tabelas e as consultas no banco de dados
- `views` : no contexto de API Rest, são o envio de respostas ao cliente formatadas corretamente em `JSON` e `HTTP`
- `controllers` : "meio de campo" que trafega os dados entre as models e as views

Por padrão, implementaremos 5 métodos em `userControllers.ts`:

- `index` : listagem de usuários
- `show` : busca de um único usuário por `id`
- `create` : cadastro de novo usuário
- `update` : atualização dos dados de um usuário existente
- `delete` : remoção de um usuário

`controllers` devem ser escritos em forma de classes e importados nas rotas da aplicação para mapear qual método cuida de cada endpoint>

```
router.get('/', UserController.index);
router.get('/:id', UserController.show);
router.post('/', UserController.create);
router.put('/:id', UserController.update);
router.delete('/:id', UserController.delete);
```

Algumas vantagens da arquitetura em camadas:

- **Separação de responsabilidades**: rotas direcionam requisições, controladores executam lógica e modelos conversam com o banco
- **Testabilidade**: cada método de controlador pode ser testado isoladamente
- **Manutenibilidade**: alterações isoladas podem ser aplicadas de forma isolada no código

### Validação de entradas

Uma API Rest pública sem validação segura fica sujeita a falhas no banco de dados, comportamentos inesperados, invasões ou respostas confusas para o cliente.

Veremos alguns tipos de validações essenciais:

--- 

Validar parâmetros de rota (`req.params`) - por exemplo, em `/api/users/:id`, o parâmetro `id` sempre chegará como `string`. Por isso, você deve convertê-lo e validar se é um número inteiro válido.

```
const { id } = req.params;
const userId = parseInt(id as string, 10);

if (isNaN(userId) || userId <= 0) {
  return res.status(400).json({ erro: 'O parametro ID deve ser um numero inteiro positivo.' });
}
```

---

Validar o corpo da requisição (`req.body`) - em métodos `POST`, é preciso conferir se todos os campos obrigatórios foram preenchidos e se eles não contém apenas espaços em branco.

```
const { nome, email, senha_hash } = req.body;

if (!nome || typeof nome !== 'string' || nome.trim() === '') {
  return res.status(400).json({ erro: 'O campo nome e obrigatorio e deve ser um texto valido.' });
}

if (!email || typeof email !== 'string' || email.trim() === '') {
  return res.status(400).json({ erro: 'O campo email e obrigatorio.' });
}

if (!senha_hash || typeof senha_hash !== 'string' || senha_hash.length < 6) {
  return res.status(400).json({ erro: 'O campo senha_hash e obrigatorio e deve ter no minimo 6 caracteres.' });
}
```

---

Validar o formato de e-mails através, por exemplo, de um `regex`

```
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

if (!emailRegex.test(email.trim())) {
  return res.status(400).json({ erro: 'O formato do e-mail informado e invalido.' });
}
```

---

Tratar conflitos únicos, como a tentativa de cadastrar um e-mail já registrado.

```
const usuarioExistente = await User.findOne({ where: { email: email.trim() } });

if (usuarioExistente) {
  return res.status(409).json({ erro: 'Ja existe um usuario cadastrado com este e-mail.' });
}
```

### Testando API com Thunder Client, Swagger UI e Docker Compose

( ... )

### Ajustes no ambiente Docker

( ... )