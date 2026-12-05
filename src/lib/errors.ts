import { Prisma } from "@prisma/client";

export class AppError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AppError";
  }
}

export function actionError(error: unknown, fallback: string) {
  if (error instanceof AppError) return error.message;
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
    return "That value is already in use.";
  }
  return fallback;
}
