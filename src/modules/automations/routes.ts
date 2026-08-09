import { randomUUID } from "node:crypto";
import { Router } from "express";
import { z } from "zod";
import { Prisma } from "../../../generated/prisma/client.js";
import { HttpError } from "../../shared/errors.js";
import { prisma } from "../../shared/prisma.js";

const createAutomationSchema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().trim().max(500).optional(),
});

const idSchema = z.uuid();
const idempotencyKeySchema = z.string().trim().min(1).max(255).optional();

export const automationsRouter = Router();

automationsRouter.post("/", async (request, response) => {
  const data = createAutomationSchema.parse(request.body);
  const automation = await prisma.automation.create({ data });

  response.status(201).json(automation);
});

automationsRouter.get("/", async (_request, response) => {
  const automations = await prisma.automation.findMany({
    orderBy: { createdAt: "desc" },
  });

  response.json(automations);
});

automationsRouter.get("/:id", async (request, response) => {
  const id = idSchema.parse(request.params["id"]);
  const automation = await prisma.automation.findUnique({
    where: { id },
    include: { executions: { orderBy: { createdAt: "desc" } } },
  });

  if (!automation) {
    throw new HttpError(404, "Automation not found");
  }

  response.json(automation);
});

automationsRouter.post("/:id/execute", async (request, response) => {
  const automationId = idSchema.parse(request.params["id"]);
  const suppliedKey = idempotencyKeySchema.parse(
    request.get("Idempotency-Key") ?? undefined,
  );
  const idempotencyKey = suppliedKey ?? randomUUID();

  const automation = await prisma.automation.findUnique({
    where: { id: automationId },
    select: { id: true },
  });

  if (!automation) {
    throw new HttpError(404, "Automation not found");
  }

  if (suppliedKey) {
    const existing = await prisma.execution.findUnique({
      where: {
        automationId_idempotencyKey: { automationId, idempotencyKey },
      },
    });

    if (existing) {
      response.json(existing);
      return;
    }
  }

  try {
    const pending = await prisma.execution.create({
      data: { automationId, idempotencyKey },
    });

    await prisma.execution.update({
      where: { id: pending.id },
      data: { status: "RUNNING", startedAt: new Date() },
    });

    const completed = await prisma.execution.update({
      where: { id: pending.id },
      data: { status: "SUCCESS", finishedAt: new Date() },
    });

    response.status(201).json(completed);
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
      const existing = await prisma.execution.findUnique({
        where: {
          automationId_idempotencyKey: { automationId, idempotencyKey },
        },
      });

      if (existing) {
        response.json(existing);
        return;
      }
    }

    throw error;
  }
});
