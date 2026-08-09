import { Router } from "express";
import { z } from "zod";
import { HttpError } from "../../shared/errors.js";
import { prisma } from "../../shared/prisma.js";

const idSchema = z.uuid();

export const executionsRouter = Router();

executionsRouter.get("/", async (_request, response) => {
  const executions = await prisma.execution.findMany({
    orderBy: { createdAt: "desc" },
  });

  response.json(executions);
});

executionsRouter.get("/:id", async (request, response) => {
  const id = idSchema.parse(request.params["id"]);
  const execution = await prisma.execution.findUnique({ where: { id } });

  if (!execution) {
    throw new HttpError(404, "Execution not found");
  }

  response.json(execution);
});
