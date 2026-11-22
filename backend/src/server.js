import "dotenv/config";
import app from "./app.js";
import { prisma } from "./config/prisma.js";
import { assertAuthConfig } from "./middleware/auth.middleware.js";

assertAuthConfig();

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "127.0.0.1";
const server = app.listen(port, host, () => console.log(`API TRANSPORTE ouvindo em ${host}:${port}`));

async function shutdown() {
  server.close(async () => { await prisma.$disconnect(); process.exit(0); });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
