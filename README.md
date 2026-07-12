<div align="center">

# Rocketlog — Gerenciamento de Entregas

<p>
  <img src="https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" alt="Node.js">
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Express-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express">
  <img src="https://img.shields.io/badge/PostgreSQL-4169E1?style=for-the-badge&logo=postgresql&logoColor=white" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/Prisma-2D3748?style=for-the-badge&logo=prisma&logoColor=white" alt="Prisma">
  <img src="https://img.shields.io/badge/Docker-2496ED?style=for-the-badge&logo=docker&logoColor=white" alt="Docker">
  <img src="https://img.shields.io/badge/Jest-C21325?style=for-the-badge&logo=jest&logoColor=white" alt="Jest">
</p>

</div>

**Rocketlog** é uma API RESTful completa para gerenciamento de entregas e encomendas, desenvolvida como parte da **Formação Fullstack da Rocketseat**. O sistema permite o cadastro de usuários com diferentes perfis de acesso, criação e acompanhamento de pacotes, e o registro detalhado de cada alteração de status através de logs.

O projeto foi construído focando nas melhores práticas de desenvolvimento back-end, utilizando validação estrita de dados e middlewares para um sólido controle de acesso.

---

## Demonstração

<div align="center">
  <img src="showcase-RocketLog.gif" alt="Demonstração do Rocketlog" width="100%">
</div>

---

## O problema

O rastreamento de entregas geralmente carece de transparência e precisão nas atualizações de status. Além disso, sistemas muitas vezes não oferecem níveis de acesso adequados, permitindo que clientes (ou usuários não autorizados) tentem realizar operações de sistema.

Este projeto centraliza a gestão de encomendas, garantindo que apenas usuários autorizados (`sale`) possam criar entregas e atualizar seus status, ao mesmo tempo em que mantém um histórico imutável (logs) de todas as movimentações e permite que o cliente acompanhe a própria entrega com segurança.

## Dores e soluções

| Dor | Solução adotada |
|-----|------------------|
| Atualizações de status sem histórico | Cada mudança de status da entrega (`processing`, `shipped`, `delivered`, `canceled`) gera automaticamente um registro na tabela de logs |
| Clientes alterando entregas acidentalmente | Sistema robusto de controle de acesso (Roles: `sale` vs `customer`), garantindo que a equipe de vendas gerencie as rotas críticas |
| Clientes vendo entregas de outras pessoas | Validação direto no `Controller` impedindo um `customer` de visualizar o log de uma entrega que não pertence a ele |
| Dados inconsistentes chegando no banco | Utilização do **Zod** para validação estrita dos dados (tipos, e-mail, uuid) recebidos nas requisições antes de processar |
| Dificuldade para explorar e testar os endpoints | Foi criado e disponibilizado um arquivo `insomnia.json` com todas as rotas e ambientes (com token dinâmico) já configurados |

---

## Funcionalidades

| Área | Funcionalidades |
|------|-----------------|
| **Autenticação** | Login seguro comparando hashes de senha e gerando token JWT, diferenciando perfis de usuário (`customer` e `sale`) |
| **Usuários** | Cadastro de novos usuários com criptografia de senha nativa utilizando o `bcrypt` |
| **Entregas** | Criação, listagem geral de todos os pedidos e atualização do status das encomendas |
| **Logs de Entrega** | Visualização do histórico completo de movimentações de cada pacote, com verificação inteligente de transições inválidas |

---

## Estrutura e Arquitetura

Embora seja um monolito de API, a aplicação separa nitidamente suas responsabilidades usando padrões como o padrão de Middleware para autenticação e Controller para regras da requisição.

```mermaid
graph LR
    U[Cliente / Insomnia] -->|HTTP| A[API REST — Express]
    A --> P[Prisma ORM]
    P --> D[(PostgreSQL)]
```

As validações ocorrem na entrada (com `zod`) e o tratamento de erro global impede que stack traces sejam vazados para o cliente (usando instâncias customizadas de `AppError` ou do Prisma).

### Estrutura de pastas

```text
Rocketlog/
├── prisma/                  # Schema do banco de dados e migrations
├── src/
│   ├── configs/             # Configurações gerais (ex: auth)
│   ├── controllers/         # Regras de negócio e manipulação do Request/Response
│   ├── database/            # Conexão com Prisma Client
│   ├── middlewares/         # Interceptadores (autenticação JWT, autorização de roles e tratamento de erros)
│   ├── routes/              # Mapeamento dos endpoints HTTP e definição dos middlewares
│   ├── tests/               # Testes automatizados (Jest + Supertest)
│   └── utils/               # Classes utilitárias (ex: AppError padrão)
└── docker-compose.yml       # Orquestração do banco PostgreSQL
```

### Fluxo interno

```mermaid
graph TD
    REQ[Requisição HTTP] --> MID[Middlewares de Autenticação / Erro]
    MID --> R[Rotas Express]
    R --> CT[Controller]
    CT --> Z[Zod Validation]
    Z --> PR[Prisma Client]
    PR --> DB[(PostgreSQL)]
```

---

## Como executar

### Pré-requisitos

- Node.js 18 ou superior
- npm 9 ou superior
- Docker e Docker Compose instalados e rodando

### 1. Clonar e instalar

```bash
git clone <URL_DO_REPOSITORIO>
cd Rocketlog
npm install
```

### 2. Configurar o ambiente

Copie o arquivo de exemplo e configure (caso queira) sua porta ou segredos customizados:

```bash
cp .env-example .env
```

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/rocketlog?schema=public"
JWT_SECRET="sua_chave_secreta"
```

### 3. Preparar o banco de dados

Para rodar facilmente usando Docker Compose:

```bash
# Inicie o contêiner do Postgres
docker compose up -d

# Execute as migrations para criar as tabelas no banco
npx prisma migrate dev

# Execute o seed para popular o banco com dados iniciais (4 usuários, 12 entregas e logs)
npx prisma db seed
```

### 4. Iniciar a aplicação

Na raiz do projeto:

```bash
npm run dev
```

Esse comando iniciará a API no modo desenvolvimento (watch):

| Serviço | Endereço |
|---------|----------|
| API Express | http://localhost:3333 |

---

## Rotas da Aplicação

### `/users`

<details>
<summary>POST <code>/users</code> - Criar usuário</summary>

Cadastra um novo usuário no sistema.

**Body (JSON):**
```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

</details>

### `/sessions`

<details>
<summary>POST <code>/sessions</code> - Autenticação</summary>

Valida credenciais e gera o token JWT para acesso às rotas protegidas.

**Body (JSON):**
```json
{
  "email": "john@example.com",
  "password": "password123"
}
```

</details>

### `/deliveries`

> **Aviso:** Exigem `Authorization: Bearer <token>` e cargo `sale`.

<details>
<summary>GET <code>/deliveries</code> - Listar entregas</summary>

Retorna todas as entregas do sistema e os dados resumidos dos usuários associados.

</details>

<details>
<summary>POST <code>/deliveries</code> - Criar entrega</summary>

Vincula uma nova entrega para um usuário específico.

**Body (JSON):**
```json
{
  "user_id": "uuid-do-usuario",
  "description": "Notebook Gamer XPS"
}
```

</details>

<details>
<summary>PATCH <code>/deliveries/:id/status</code> - Atualizar status da entrega</summary>

Muda o status da entrega e gera automaticamente um log no histórico.

**Parâmetros de rota:**
- `id`: UUID da entrega.

**Body (JSON):**
```json
{
  "status": "processing" // "processing", "shipped", "delivered", "canceled"
}
```

</details>

### `/delivery-logs`

> **Aviso:** Exigem `Authorization: Bearer <token>`.

<details>
<summary>GET <code>/delivery-logs/:delivery_id/show</code> - Ver histórico</summary>

Visualiza todos os detalhes da entrega junto do histórico completo de movimentações.

> **Regra:** Usuários com a role `customer` só podem acessar o show de entregas feitas em seu nome. Membros da equipe `sale` acessam todas.

**Parâmetros de rota:**
- `delivery_id`: UUID da entrega.

</details>

<details>
<summary>POST <code>/delivery-logs</code> - Inserir log detalhado manualmente</summary>

Registra um aviso extra ou anotação sem necessariamente mudar o status geral da entrega. *(Acesso somente `sale`)*.

**Body (JSON):**
```json
{
  "delivery_id": "uuid-da-entrega",
  "description": "Tentativa de entrega falhou - Ninguém para assinar."
}
```

</details>

---

## Banco de dados

O PostgreSQL é utilizado pela aplicação sendo gerenciado através do Prisma ORM:

```mermaid
erDiagram
    User ||--o{ Delivery : possui
    Delivery ||--o{ DeliveryLog : contem

    User {
        String id PK
        String name
        String email UK
        String password
        Role role
        DateTime createdAt
        DateTime updatedAt
    }

    Delivery {
        String id PK
        String userId FK
        String description
        Status status
        DateTime createdAt
        DateTime updatedAt
    }

    DeliveryLog {
        String id PK
        String deliveryId FK
        String description
        DateTime createdAt
        DateTime updatedAt
    }
```

---

## Scripts disponíveis

| Script | Descrição |
|--------|-----------|
| `npm run dev` | Inicia o servidor em modo de desenvolvimento usando `tsx watch` |
| `npm run test:dev` | Roda a suíte completa de testes automatizados com o `Jest` |
| `npx prisma db seed` | Popula o banco de dados com dados fictícios para testes |
| `npx prisma studio` | Abre uma interface gráfica no navegador para gerenciar os dados do banco |
| `docker compose up -d`| Sobe o contêiner Docker configurado no `docker-compose.yml` |

---

## Autor

Feito por **Daniel Verissimo**.
