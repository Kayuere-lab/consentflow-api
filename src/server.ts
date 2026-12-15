import "dotenv/config";

import app from "./app.js";
import { prisma } from "./infrastructure/database/prisma.js";

const PORT = Number(process.env.PORT) || 3000;

async function bootstrap() {
  try {
    // Estabelece a conexão com o banco
    await prisma.$connect();

    console.log("PostgreSQL conectado com sucesso.");

    // Inicializa o servidor HTTP
    const server = app.listen(PORT, () => {
      console.log(`ConsentFlow API rodando na porta ${PORT}`);
    });

    // Encerramento controlado
    async function shutdown() {
      console.log("Encerrando servidor...");

      server.close(async () => {
        await prisma.$disconnect();
        console.log("Conexão com PostgreSQL encerrada.");
        process.exit(0);
      });
    }

    process.on("SIGINT", shutdown);
    process.on("SIGTERM", shutdown);

  } catch (error) {
    console.error("Falha ao iniciar a aplicação:", error);

    await prisma.$disconnect();
    process.exit(1);
  }
}

bootstrap();