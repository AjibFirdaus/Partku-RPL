import { createApp } from "./app.js";
import { env } from "./config/env.js";
import { prisma } from "./lib/prisma.js";

const app = createApp();
const server = app.listen(env.PORT, () => {
  console.log(`PartKu berjalan di http://localhost:${env.PORT}`);
});

async function berhenti() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on("SIGINT", berhenti);
process.on("SIGTERM", berhenti);
