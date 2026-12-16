# ConsentFlow API

API REST desenvolvida em TypeScript para gerenciamento de solicitações de consulta condicionadas ao consentimento do titular dos dados.

O projeto demonstra um fluxo de autorização, processamento de consultas, recebimento de webhooks e entrega de resultados por callbacks HTTP.

> **Status:** Protótipo funcional para demonstração técnica.

## Objetivo

Orquestrar o ciclo de vida de uma solicitação de consulta, garantindo que seu processamento dependa do consentimento do titular.

O sistema permite registrar solicitações, controlar decisões de consentimento, processar consultas por meio de um provedor simulado e notificar sistemas externos sobre os resultados.

## Tecnologias

- Node.js
- TypeScript
- Express 5
- PostgreSQL 17
- Prisma ORM 7
- Zod
- Docker
- Helmet

## Arquitetura

O projeto utiliza uma arquitetura modular, organizada por responsabilidades:

```text
src/
├── infrastructure/
│   ├── database/
│   ├── providers/
│   └── security/
├── modules/
│   ├── callback/
│   ├── consent/
│   ├── consultation/
│   └── webhook/
├── routes/
├── app.ts
└── server.ts
```

Cada módulo possui responsabilidades separadas entre:

- **Routes:** definição dos endpoints.
- **Controller:** tratamento das requisições e respostas HTTP.
- **Service:** regras de negócio.
- **Repository:** acesso e persistência dos dados.
- **DTO:** validação dos dados de entrada.

## Funcionalidades

- Cadastro e validação de solicitações.
- Validação de CPF e telefone.
- Idempotência no registro de solicitações.
- Criptografia de dados pessoais.
- Gerenciamento de consentimento.
- Processamento de consultas com provedor simulado.
- Recebimento e validação de webhooks via HMAC-SHA256.
- Deduplicação de eventos recebidos.
- Controle de estados e tentativas de processamento.
- Entrega e reentrega manual de callbacks HTTP.
- Health check com verificação de conectividade com PostgreSQL.

## Pré-requisitos

- Node.js
- npm
- Docker e Docker Compose
- Git

## Instalação e execução

### 1. Clonar o repositório

```bash
git clone https://github.com/Kayuere-lab/consentflow-api.git
cd consentflow-api
```

### 2. Instalar dependências

```bash
npm install
```

### 3. Configurar variáveis de ambiente

Crie o arquivo `.env` a partir do exemplo:

```bash
cp .env.example .env
```

Configure as variáveis necessárias:

| Variável | Descrição |
|---|---|
| NODE_ENV | Ambiente de execução |
| PORT | Porta da API |
| POSTGRES_USER | Usuário do PostgreSQL |
| POSTGRES_PASSWORD | Senha do PostgreSQL |
| POSTGRES_DB | Nome do banco |
| DATABASE_URL | String de conexão com PostgreSQL |
| ENCRYPTION_KEY | Chave utilizada na criptografia |
| WEBHOOK_SECRET | Segredo para validação HMAC |
| CALLBACK_URL | URL de destino dos callbacks |

**Importante:** substitua os valores de exemplo por configurações próprias. Nunca compartilhe ou versione o arquivo `.env`.

### 4. Iniciar o PostgreSQL

```bash
docker compose up -d
```

O PostgreSQL será disponibilizado na porta `5433` do ambiente local.

### 5. Gerar o Prisma Client

```bash
npx prisma generate
```

### 6. Aplicar migrations

```bash
npx prisma migrate deploy
```

### 7. Iniciar a aplicação

Ambiente de desenvolvimento:

```bash
npm run dev
```

Build e execução compilada:

```bash
npm run build
npm start
```

A API será disponibilizada em:

```text
http://localhost:3000
```

## Endpoints

### Health Check

| Método | Endpoint | Descrição |
|---|---|---|
| GET | `/health` | Verifica a API e a conexão com o banco |

### Consultations

| Método | Endpoint | Descrição |
|---|---|---|
| POST | `/api/consultations` | Criar solicitação |
| GET | `/api/consultations/:id` | Consultar solicitação |
| POST | `/api/consultations/:id/request-consent` | Iniciar fluxo de consentimento |
| POST | `/api/consultations/:id/process` | Processar consulta |

Exemplo de criação:

```json
{
  "cpf": "52998224725",
  "phone": "11999999999",
  "externalReference": "REF-001",
  "idempotencyKey": "request-001"
}
```

A chave `idempotencyKey` é opcional.

### Consent

| Método | Endpoint | Descrição |
|---|---|---|
| POST | `/api/consultations/:requestId/consent` | Registrar decisão do titular |

Exemplo de autorização:

```json
{
  "decision": "AUTHORIZED",
  "providerMessageId": "MSG-001"
}
```

Valores aceitos para `decision`:

- `AUTHORIZED`
- `DENIED`

### Webhooks

| Método | Endpoint | Descrição |
|---|---|---|
| POST | `/api/webhooks/:provider` | Receber evento |
| POST | `/api/webhooks/events/:id/process` | Processar evento |

Exemplo de payload:

```json
{
  "providerEventId": "EVENT-001",
  "requestId": "UUID-DA-SOLICITACAO",
  "payload": {
    "event": "status_update",
    "status": "approved"
  }
}
```

O campo `requestId` é opcional.

A autenticação utiliza o cabeçalho:

```text
x-webhook-signature: sha256=<assinatura_hexadecimal>
```

A assinatura é calculada utilizando HMAC-SHA256 sobre o corpo original da requisição e o segredo configurado em `WEBHOOK_SECRET`.

Eventos duplicados são identificados pela combinação de provedor e identificador do evento.

### Callback Delivery

| Método | Endpoint | Descrição |
|---|---|---|
| POST | `/api/callbacks` | Criar callback |
| GET | `/api/callbacks/:id` | Consultar callback |
| GET | `/api/callbacks/request/:requestId` | Listar callbacks de uma solicitação |
| POST | `/api/callbacks/:id/deliver` | Enviar ou reenviar callback |

Os callbacks são gerados após a conclusão de uma consulta.

O sistema registra o estado da entrega, quantidade de tentativas, código HTTP recebido e eventual erro.

Estados principais:

- `PENDING`
- `PROCESSING`
- `DELIVERED`
- `FAILED`

A reentrega é acionada manualmente pelo endpoint de delivery.

## Fluxo de negócio

```text
Criação da solicitação
          |
          v
       RECEIVED
          |
          v
Solicitação de consentimento
          |
          v
   AWAITING_CONSENT
          |
          v
     Decisão do titular
          |
      +---+---+
      |       |
      v       v
 AUTHORIZED DENIED
      |
      v
  PROCESSING
      |
      v
   COMPLETED
      |
      v
 Criação do callback
      |
      v
 Entrega HTTP POST
      |
   +--+---+
   |      |
   v      v
DELIVERED FAILED
```

## Segurança

O protótipo contempla mecanismos essenciais de segurança:

- Criptografia de dados pessoais.
- Segredo externo para autenticação de webhooks.
- Validação HMAC-SHA256 com comparação em tempo constante.
- Helmet para cabeçalhos HTTP de segurança.
- Validação de entradas com Zod.
- Limitação do tamanho do corpo JSON.
- Proteção de arquivos sensíveis por `.gitignore`.

## Scripts disponíveis

| Comando | Descrição |
|---|---|
| `npm run dev` | Executa em desenvolvimento |
| `npm run build` | Compila o TypeScript |
| `npm run typecheck` | Verifica tipos sem gerar arquivos |
| `npm start` | Executa a versão compilada |

## Limitações do protótipo

O projeto foi desenvolvido com foco em demonstrar competências de desenvolvimento backend e integração entre módulos.

Algumas funcionalidades utilizam implementações simuladas:

- O provedor de consulta é um mock.
- A integração real com WhatsApp Cloud API não está implementada.
- O processamento de webhooks gerencia o ciclo de vida dos eventos, sem integração específica com um provedor externo.
- A entrega de callbacks utiliza HTTP direto, sem fila distribuída ou retry automático.
- O receptor de callbacks disponibilizado no projeto é destinado à demonstração local.

O projeto não deve ser considerado pronto para operação comercial ou produção sem uma etapa adicional de validação, segurança e integração com serviços reais.

## Evolução futura

- Integração real com WhatsApp Cloud API.
- Integração com provedores externos de consulta.
- Testes automatizados.
- Autenticação e autorização de clientes da API.
- Estratégia de retentativas automáticas de callbacks.
- Observabilidade e monitoramento.

## Autor

Desenvolvido como projeto de demonstração técnica de desenvolvimento backend, arquitetura de APIs e fundamentos de segurança da informação.
