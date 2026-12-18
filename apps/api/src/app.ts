import "dotenv/config";
import express, { type ErrorRequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { ZodError } from "zod";
import { chats } from "./chats.js";
import { auth } from "./auth.js";
import { reports } from "./reports.js";
import { resources } from "./resources.js";

export const app = express();

app.use(["/api/listings", "/api/me/listings"], express.json({ limit: "8mb" }));
app.use(express.json());
app.get("/api/health", (_request, response) => {
  response.json({ status: "ok" });
});
app.use("/api/auth", auth);
app.use("/api/chats", chats);
app.use("/api/reports", reports);
app.use("/api", resources);
app.use((_req, res) => {
  res.status(404).json({ message: "Маршрут не найден." });
});

const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({
      message: "Проверьте входные данные.",
      errors: error.issues.map(issue => ({
        field: issue.path[0] ?? "request",
        message: issue.message,
      })),
    });
    return;
  }
  if (error.type === "entity.parse.failed" || error.type === "entity.too.large") {
    res.status(error.status).json({ message: "Проверьте формат и размер JSON." });
    return;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2025") {
      res.status(404).json({ message: "Запись не найдена." });
      return;
    }
    if (error.code === "P2003") {
      const field = String(error.meta?.constraint ?? error.meta?.field_name).includes("cityId")
        ? "cityId" : "categoryId";
      res.status(400).json({
        message: "Проверьте связи объявления.",
        errors: [{ field, message: "Запись справочника не найдена." }],
      });
      return;
    }
  }
  console.error(error);
  res.status(500).json({ message: "Ошибка сервера." });
};
app.use(handleError);
