import "dotenv/config";
import express from "express";
import { automationsRouter } from "./modules/automations/routes.js";
import { executionsRouter } from "./modules/executions/routes.js";
import { errorHandler } from "./shared/errors.js";
import { prisma } from "./shared/prisma.js";

const app = express();
const port = Number(process.env["PORT"] ?? 3000);

app.use(express.json());

app.get("/health", (_request, response) => {
  response.json({ status: "ok" });
});

app.use("/automations", automationsRouter);
app.use("/executions", executionsRouter);
app.use(errorHandler);

const server = app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});

async function shutdown(): Promise<void> {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
