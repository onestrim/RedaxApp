import { Router } from "express";
import { db, taxReportsTable, transactionsTable, categoriesTable } from "@workspace/db";
import { eq, and, like, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

function serializeReport(r: typeof taxReportsTable.$inferSelect) {
  return {
    ...r,
    totalIncome: Number(r.totalIncome),
    totalExpense: Number(r.totalExpense),
    netIncome: Number(r.netIncome),
    taxableIncome: Number(r.taxableIncome),
    deductibleExpenses: Number(r.deductibleExpenses),
    estimatedTax: Number(r.estimatedTax),
  };
}

function estimateTax(taxableIncome: number): number {
  if (taxableIncome <= 300000) return 0;
  if (taxableIncome <= 600000) return (taxableIncome - 300000) * 0.07;
  if (taxableIncome <= 1100000) return 21000 + (taxableIncome - 600000) * 0.11;
  if (taxableIncome <= 1600000) return 76000 + (taxableIncome - 1100000) * 0.15;
  if (taxableIncome <= 3200000) return 151000 + (taxableIncome - 1600000) * 0.19;
  return 455000 + (taxableIncome - 3200000) * 0.21;
}

router.get("/reports", requireAuth, async (req, res) => {
  const rows = await db.select().from(taxReportsTable)
    .where(eq(taxReportsTable.userId, req.user!.userId))
    .orderBy(sql`${taxReportsTable.period} DESC`);
  res.json(rows.map(serializeReport));
});

router.post("/reports/generate", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const { period, notes } = req.body;
  if (!period) { res.status(400).json({ error: "Missing period" }); return; }

  const txRows = await db.select({
    type: transactionsTable.type,
    amount: transactionsTable.amount,
    isDeductible: transactionsTable.isDeductible,
    isTaxable: transactionsTable.isTaxable,
    categoryId: transactionsTable.categoryId,
    categoryName: categoriesTable.name,
  }).from(transactionsTable)
    .leftJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
    .where(and(eq(transactionsTable.userId, userId), like(transactionsTable.date, `${period}%`)));

  let totalIncome = 0, totalExpense = 0, deductibleExpenses = 0, taxableIncome = 0;
  const catMap: Record<string, number> = {};

  for (const r of txRows) {
    const amt = Number(r.amount);
    const catName = r.categoryName ?? "Uncategorized";
    catMap[catName] = (catMap[catName] ?? 0) + amt;
    if (r.type === "income") {
      totalIncome += amt;
      if (r.isTaxable) taxableIncome += amt;
    } else {
      totalExpense += amt;
      if (r.isDeductible) deductibleExpenses += amt;
    }
  }

  const netIncome = totalIncome - totalExpense;
  const netTaxable = Math.max(0, taxableIncome - deductibleExpenses);
  const estimatedTax = estimateTax(netTaxable);

  const [report] = await db.insert(taxReportsTable).values({
    userId,
    period,
    totalIncome: String(totalIncome),
    totalExpense: String(totalExpense),
    netIncome: String(netIncome),
    taxableIncome: String(netTaxable),
    deductibleExpenses: String(deductibleExpenses),
    estimatedTax: String(estimatedTax),
    status: "final",
    notes: notes ?? null,
    categoryBreakdown: catMap,
  }).returning();

  res.json(serializeReport(report));
});

router.get("/reports/:id", requireAuth, async (req, res) => {
  const [report] = await db.select().from(taxReportsTable)
    .where(and(eq(taxReportsTable.id, parseInt(req.params["id"] as string)), eq(taxReportsTable.userId, req.user!.userId)))
    .limit(1);
  if (!report) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeReport(report));
});

export default router;
