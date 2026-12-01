# LDW - Aula 02

## Backend Express

O backend será escrito em TypeScript sobre o framework Express e ambiente Node.

A pasta base será `/backend` com a estrutura inicial abaixo:

```
backend/
├── src/
│   ├── config/
│   ├── models/
│   └── server.ts
├── .env
├── package.json
└── tsconfig.json
```

- `src` guarda os principais módulos do código-fonte
- `.env` são as variáveis de ambiente, com credenciais privadas do projeto
- `package.json` configura os pacotes, dependências, scripts e metadados do projeto
- `tsconfig.json` configura o compilador `tsc` que valida arquivos `.ts` em `.js`

```
# entra na pasta
cd backend

# inicializa 
pnpm init

# instala dependências de produção
pnpm add express cors dotenv

# instala dependências de desenvolvimento e tipos
pnpm add -D typescript @types/node @types/express @types/cors tsx
```

`tsx` é um executor moderno que roda arquivos `.ts` diretamente no Node.js durante o desenvolvimento, recarregando o servidor automaticamente cada vez que você mexe no código.

### Servidor Express

A inicialização do Express com uma rota de verificação será em `src/server.ts`

- `app.use(cors());` : middleware que filtra das origens das requisições
- `app.use(express.json());` : middleware que interpreta corpo das requisições em JSON 
- `app.get('/api/health', (req: Request, res: Response) => {})` : rota de healthcheck que testa se a API funciona
- `app.listen(PORT, () => {})` : inicialização do servidor importando a porta das variáveis de ambiente


### Scripts

- `pnpm dev` roda a API em modo de desenvolvimento
- `pnpm build` gera o código JS validado
- `pnpm start` roda a API usando o build em JS 

```
"scripts": {
    "dev": "tsx watch src/server.ts",
    "build": "tsc",
    "start": "node dist/server.js"
  }
```

### ORM Sequelize com Supabase

ORM (*Object-Relational Mapping*) é uma biblioteca que traduz código orientado a objetos para linguagem de banco de dados relacional `TS` -> `SQL`

Isso permite usar métodos TS ao invés de queries SQL manuais. O ORM cuida de gerar SQL correto, prevenir falhas de segurança e retornar dados estruturados em objetos.

Em aula, será utilizado o banco de dados PostgreSQL 15 e o ORM Sequelize. O banco pode ser executado de 2 modos: localmente com Docker ou em nuvem com Supabase.

```
# instala ORM e driver do PostgreSQL
pnpm add sequelize pg pg-hstore
```

---

Para executar um contêiner leve do PostgreSQL 15 com um único comando de terminal, use:

```
docker run -d --name pg-dev -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=postgres -p 5432:5432 postgres:15-alpine
```

Se preferir, você pode gerar o container através de um arquivo `docker-compose.yml` e `docker compose up -d`

---

Para hospedar uma instância do PostgreSQL 15 em nuvem, existe um passo a passo simples:

1. Acesse o painel do Supabase e abra o seu projeto.
2. Navegue até Project Settings > Database.
3. Na seção Connection Parameters, copie os dados:
4. Host: Endereço do host (ex: db.xxxx.supabase.co ou o host do Connection Pooler).
5. Database name: postgres.
6. Port: 5432 ou 6543.
7. User: postgres (ou postgres.seu-id-projeto caso use o Pooler).
8. Password: A senha definida na criação do projeto.

---

### Variáveis de ambiente

A porta do servidor e as credenciais do banco de dados devem ser armazenadas em forma de variáveis de ambiente num `.env` na raiz do monorepo.

```
# postgresql local via docker

PORT=3000

DB_HOST=localhost
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=postgres
DB_DIALECT=postgres
DB_SSL=false
```

```
# postgresql em nuvem via supabase

PORT=3000

DB_HOST=db.seu-projeto.supabase.co
DB_PORT=5432
DB_NAME=postgres
DB_USER=postgres
DB_PASSWORD=sua_senha_aqui
DB_DIALECT=postgres
DB_SSL=true
```

### Conexão

O arquivo de conexão ficará em `src/config/database.ts`, sendo reponsável pela conexão ao Supabase ou execução via Docker, a depender da variável `DB_SSL`

Algumas opções internas personalizáveis de conexão do Sequelize:

- `host` 
- `port`
- `dialect: 'postgres'`
- `logging: false` (ativa ou não os logs das queries no terminal)
- `dialectOptions: ssl: {...}` (use ternário para requerer SSL a depender de `DB_SSL`)

Depois de definidas, exporte e instancie a conexão com `new Sequelize()` e os parâmetros restantes: 

```
export const sequelize = new Sequelize(
    DB_NAME,
    DB_USER,
    DB_PASSWORD,
    {
        host,
        port,
        dialect,
        logging,
        dialectOptions
    }
);
```

Para testar a conexão, atualize `server.ts` com uma função `main()` chamada no final do arquivo. Nessa função, envolva o `app.listen()` e `await sequelize.authenticate()` num `try/catch`.

O `sequelize.authenticate()` tenta conectar-se ao banco de dados usando a configuração que você importou de `database.ts`

### Modelagem de dados

Seguindo o padrão MVC, vamos usar `src/models` para definir as tabelas do banco de dados, mapeando suas respectivas colunas/atributos em forma de propriedades TS.

O padrão é o seguinte:

- `export class Usuario extends Model {}` : representa tabela em uma classe estendida da classe sequelize Model
  - `declare atributo: tipo;` : usa a palavra-chave 'declare' para cada atributo
- `Usuario.init()` : método que define as restrições dos atributos:
  - `type` : usa sequelize `DataTypes`
  - `autoIncrement`
  - `primaryKey`
  - `unique`
  - `allowNull`
  - `{ sequelize, tableName, timestamps }` : objeto final que carrega conexão, nome da tabela e campos de data-hora, dentre outros

### Migrations

Uma *migration* é um sistema de versionamento (como o Git) oferecido pelo ORM para a modelagem do banco de dados.

Elas permitem manipular tabelas de modo automatizado e rastreável, seja em ambiente de desenvolvimento ou produção.

Para instalar a ferramenta de linha de comando (CLI): `pnpm add -D sequelize-cli`

A CLI do Sequelize precisa de configurações e credenciais:

- `.sequelizerc` na raiz do `/backend` indica os caminhos absolutos de configurações, models e migrations

  ```
  const path = require('path');

  module.exports = {
    'config': path.resolve('src', 'config', 'config.cjs'),
    'models-path': path.resolve('src', 'models'),
    'migrations-path': path.resolve('src', 'migrations')
  };
  ```
- `src/config/config.cjs` fornece o `.env` ao CLI, incluindo a condicional do SSL semelhante ao `databate.ts`
  ```
  require('dotenv').config();

  const isSSL = process.env.DB_SSL === 'true';

  module.exports = {
    development: {
      username: process.env.DB_USER || 'postgres',
      password: process.env.DB_PASSWORD || 'postgres',
      database: process.env.DB_NAME || 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: parseInt(process.env.DB_PORT || '5432', 10),
      dialect: 'postgres',
      dialectOptions: isSSL
        ? {
            ssl: {
              require: true,
              rejectUnauthorized: false
            }
          }
        : {}
    }
  };
  ```

Para gerar uma migration pelo terminal: `pnpm sequelize-cli migration:generate --name create-users`

O nome da migration (`--name`) é acompanhado de um "carimbo" de data-hora.

Sua estrutura interna baseia-se em:

- `'use strict'` : modo estrito do JS evita comportamentos considerado inseguros/ambíguos
- JSDoc (`@type`) : informa o editor de código que o objeto é uma migration sequelize CLI, oferecendo suporte à tipagem e autocompletar
- `module.exports` : exporta o objeto com as operações da migration
- `up(queryInterface, Sequelize)` : método que define as alterações que serão aplicadas, como criação de tabelas, colunas e índices
- `down(queryInterface, Sequelize)` : método que define como desfazer as alterações de `up()`, ou seja, reverte a migration
- `queryInterface` : parâmetro com métodos para manipular o banco (`createTable`,`dropTable`,`addColumn`, ... )
- `Sequelize` : parâmetro com os tipos e funções do Sequelize (`INTEGER`,`STRING`,`DATE`,`NOW`, ... )

Para aplicar uma migration: `pnpm sequelize-cli db:migrate`

### Rotas 

As rotas serão adicionadas em `server.ts`:

```
// Cadastrar novo usuario
app.post('/api/users', async (req: Request, res: Response) => {
  try {
    const { nome, email, senha_hash } = req.body;

    if (!nome || !email || !senha_hash) {
      return res.status(400).json({ erro: 'nome, email e senha_hash sao obrigatorios.' });
    }

    const novoUsuario = await User.create({ nome, email, senha_hash });
    return res.status(201).json(novoUsuario);
  } catch (error: any) {
    return res.status(500).json({ erro: 'Erro ao cadastrar usuario.', detalhe: error.message });
  }
});

// Listar todos os usuarios
app.get('/api/users', async (req: Request, res: Response) => {
  try {
    const usuarios = await User.findAll({
      attributes: ['id', 'nome', 'email', 'createdAt']
    });
    return res.status(200).json(usuarios);
  } catch (error: any) {
    return res.status(500).json({ erro: 'Erro ao listar usuarios.', detalhe: error.message });
  }
});
```