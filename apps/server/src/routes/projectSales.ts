import { Router } from "express";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { prisma } from "../db.js";

// Динамика продаж Ozon по периодам (блок «Динамика продаж Ozon» на «Обзоре»).
// Пишет spec-import-agent: PUT заменяет всю историю источника целиком —
// источник правды export/price_import.json (tools/build_upload.py).

export const projectSalesRouter = Router({ mergeParams: true });

const int = z.coerce.number().int().nonnegative();
const money = z.coerce.number().nonnegative();

const periodSchema = z.object({
  period: z.string().regex(/^\d{4}-\d{2}$/, "Период в формате ГГГГ-ММ"),
  qty: int,
  sum: money,
  avg: money.nullable().optional(),
  ownQty: int.nullable().optional(),
  ownSum: money.nullable().optional(),
  cards: int,
  cardsTotal: int,
  prevSameQty: int.nullable().optional(),
  prevSameSum: money.nullable().optional(),
});

const putSchema = z.object({
  source: z.string().trim().min(1).max(40).default("ozon"),
  periods: z.array(periodSchema).max(240),
});

const dec = (v: number | null | undefined) => (v == null ? null : new Prisma.Decimal(v));
const num = (v: Prisma.Decimal | number | null) => (v == null ? null : Number(v));

// GET /api/projects/:projectId/sales-history
projectSalesRouter.get("/", async (req, res) => {
  const { projectId } = req.params as { projectId: string };
  const rows = await prisma.projectSalesPeriod.findMany({ where: { projectId }, orderBy: [{ source: "asc" }, { period: "asc" }] });
  res.json(rows);
});

// PUT /api/projects/:projectId/sales-history[?dryRun=1] — заменить историю источника.
// Ответ: { status: "created" | "updated" | "unchanged", periods: n }.
projectSalesRouter.put("/", async (req, res) => {
  const { projectId } = req.params as { projectId: string };
  const project = await prisma.project.findUnique({ where: { id: projectId }, select: { id: true } });
  if (!project) return res.status(404).json({ error: "Проект не найден" });

  const parsed = putSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: "Некорректные данные", details: parsed.error.flatten() });
  const { source, periods } = parsed.data;
  const dryRun = req.query.dryRun === "1" || req.query.dryRun === "true";

  const current = await prisma.projectSalesPeriod.findMany({ where: { projectId, source } });
  const key = (p: {
    period: string; qty: number; sum: number; avg?: number | null; ownQty?: number | null; ownSum?: number | null;
    cards: number; cardsTotal: number; prevSameQty?: number | null; prevSameSum?: number | null;
  }) =>
    JSON.stringify([p.period, p.qty, p.sum, p.avg ?? null, p.ownQty ?? null, p.ownSum ?? null, p.cards, p.cardsTotal,
      p.prevSameQty ?? null, p.prevSameSum ?? null]);
  const have = current
    .map((c) =>
      key({
        period: c.period, qty: c.qty, sum: num(c.sumRub)!, avg: num(c.avgPriceRub), ownQty: c.ownQty, ownSum: num(c.ownSumRub),
        cards: c.cards, cardsTotal: c.cardsTotal, prevSameQty: c.prevSameQty, prevSameSum: num(c.prevSameSum),
      }),
    )
    .sort();
  const want = periods.map(key).sort();
  const status = current.length === 0 ? "created" : JSON.stringify(have) === JSON.stringify(want) ? "unchanged" : "updated";
  if (dryRun || status === "unchanged") return res.json({ status, periods: periods.length });

  await prisma.$transaction([
    prisma.projectSalesPeriod.deleteMany({ where: { projectId, source, period: { notIn: periods.map((p) => p.period) } } }),
    ...periods.map((p) => {
      const data = {
        qty: p.qty, sumRub: dec(p.sum)!, avgPriceRub: dec(p.avg), ownQty: p.ownQty ?? null, ownSumRub: dec(p.ownSum),
        cards: p.cards, cardsTotal: p.cardsTotal, prevSameQty: p.prevSameQty ?? null, prevSameSum: dec(p.prevSameSum),
      };
      return prisma.projectSalesPeriod.upsert({
        where: { projectId_source_period: { projectId, source, period: p.period } },
        create: { projectId, source, period: p.period, ...data },
        update: data,
      });
    }),
  ]);
  const last = [...periods].sort((a, b) => a.period.localeCompare(b.period)).at(-1);
  await prisma.changeLogEntry.create({
    data: {
      projectId,
      field: "salesHistory",
      fieldLabel: "Динамика продаж Ozon",
      oldValue: current.length ? `${current.length} период(ов)` : null,
      newValue: last ? `${periods.length} период(ов), последний ${last.period}: ${last.qty} шт` : "очищено",
    },
  });
  res.json({ status, periods: periods.length });
});
