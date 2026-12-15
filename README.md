# ConsentFlow API

API REST para gerenciamento de solicitações de consulta
condicionadas ao consentimento do titular, com integração
ao WhatsApp e provedores externos.

## Objetivo

Orquestrar o processo de autorização, execução de consultas
externas e retorno dos resultados ao sistema solicitante.

## Stack

- Node.js
- TypeScript
- Express
- PostgreSQL
- Prisma ORM
- WhatsApp Cloud API

## Status

Em desenvolvimento.

## Execução local

```bash
npm install
cp .env.example .env
docker compose up -d
npm run dev


Mais tarde acrescentaremos os contratos HTTP, diagramas, exemplos de requisições, regras de negócio e instruções de implantação.

---