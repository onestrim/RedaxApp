import { Router } from "express";
import { db, transactionsTable, walletsTable, categoriesTable } from "@workspace/db";
import { eq, and, like, desc, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/dashboard/summary", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const { month } = req.query as Record<string, string>;
  const conditions = [eq(transactionsTable.userId, userId)];
  if (month) conditions.push(like(transactionsTable.date, `${month}%`));
  const where = and(...conditions);

  const [wallet] = await db.select().from(walletsTable).where(eq(walletsTable.userId, userId)).limit(1);

  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(transactionsTable).where(where);
  const rows = await db.select({ type: transactionsTable.type, amount: transactionsTable.amount, isTaxable: transactionsTable.isTaxable, isDeductible: transactionsTable.isDeductible }).from(transactionsTable).where(where);

  let totalIncome = 0, totalExpense = 0, deductibleExpenses = 0, taxableIncome = 0;
  for (const r of rows) {
    const amt = Number(r.amount);
    if (r.type === "income") { totalIncome += amt; if (r.isTaxable) taxableIncome += amt; }
    else { totalExpense += amt; if (r.isDeductible) deductibleExpenses += amt; }
  }

  res.json({
    totalIncome,
    totalExpense,
    netIncome: totalIncome - totalExpense,
    walletBalance: wallet ? Number(wallet.balance) : 0,
    transactionCount: Number(count),
    deductibleExpenses,
    taxableIncome: Math.max(0, taxableIncome - deductibleExpenses),
    month: month ?? null,
  });
});

router.get("/dashboard/monthly-breakdown", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const rows = await db.select({
    type: transactionsTable.type,
    amount: transactionsTable.amount,
    date: transactionsTable.date,
  }).from(transactionsTable).where(eq(transactionsTable.userId, userId));

  const byMonth: Record<string, { income: number; expense: number }> = {};
  for (const r of rows) {
    const m = r.date.slice(0, 7);
    if (!byMonth[m]) byMonth[m] = { income: 0, expense: 0 };
    if (r.type === "income") byMonth[m].income += Number(r.amount);
    else byMonth[m].expense += Number(r.amount);
  }

  const result = Object.entries(byMonth)
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([month, { income, expense }]) => ({ month, income, expense, net: income - expense }));

  res.json(result);
});

router.get("/dashboard/category-breakdown", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const { month } = req.query as Record<string, string>;
  const conditions = [eq(transactionsTable.userId, userId)];
  if (month) conditions.push(like(transactionsTable.date, `${month}%`));

  const rows = await db.select({
    categoryId: transactionsTable.categoryId,
    categoryName: categoriesTable.name,
    amount: transactionsTable.amount,
  }).from(transactionsTable)
    .leftJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
    .where(and(...conditions));

  const catMap: Record<string, { amount: number; count: number; id: number | null }> = {};
  let total = 0;
  for (const r of rows) {
    const name = r.categoryName ?? "Uncategorized";
    const amt = Number(r.amount);
    if (!catMap[name]) catMap[name] = { amount: 0, count: 0, id: r.categoryId };
    catMap[name].amount += amt;
    catMap[name].count++;
    total += amt;
  }

  const result = Object.entries(catMap)
    .map(([name, { amount, count, id }]) => ({
      categoryId: id,
      categoryName: name,
      amount,
      percentage: total > 0 ? Math.round((amount / total) * 100 * 10) / 10 : 0,
      transactionCount: count,
    }))
    .sort((a, b) => b.amount - a.amount);

  res.json(result);
});

router.get("/dashboard/recent-transactions", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const rows = await db.select({
    id: transactionsTable.id,
    userId: transactionsTable.userId,
    type: transactionsTable.type,
    amount: transactionsTable.amount,
    currency: transactionsTable.currency,
    description: transactionsTable.description,
    source: transactionsTable.source,
    categoryId: transactionsTable.categoryId,
    categoryName: categoriesTable.name,
    isDeductible: transactionsTable.isDeductible,
    isTaxable: transactionsTable.isTaxable,
    reference: transactionsTable.reference,
    notes: transactionsTable.notes,
    date: transactionsTable.date,
    createdAt: transactionsTable.createdAt,
  }).from(transactionsTable)
    .leftJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
    .where(eq(transactionsTable.userId, userId))
    .orderBy(desc(transactionsTable.createdAt))
    .limit(10);
  res.json(rows.map(r => ({ ...r, amount: Number(r.amount), categoryName: r.categoryName ?? null })));
});

router.get("/dashboard/tax-liability", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const year = parseInt((req.query as Record<string, string>).year ?? String(new Date().getFullYear()));
  const rows = await db.select({
    type: transactionsTable.type,
    amount: transactionsTable.amount,
    isDeductible: transactionsTable.isDeductible,
    isTaxable: transactionsTable.isTaxable,
  }).from(transactionsTable)
    .where(and(eq(transactionsTable.userId, userId), like(transactionsTable.date, `${year}%`)));

  let totalIncome = 0, deductibleExpenses = 0, taxableIncome = 0;
  for (const r of rows) {
    const amt = Number(r.amount);
    if (r.type === "income") { totalIncome += amt; if (r.isTaxable) taxableIncome += amt; }
    else if (r.isDeductible) deductibleExpenses += amt;
  }

  const netTaxable = Math.max(0, taxableIncome - deductibleExpenses);
  let estimatedTax = 0;
  if (netTaxable > 300000) {
    if (netTaxable <= 600000) estimatedTax = (netTaxable - 300000) * 0.07;
    else if (netTaxable <= 1100000) estimatedTax = 21000 + (netTaxable - 600000) * 0.11;
    else if (netTaxable <= 1600000) estimatedTax = 76000 + (netTaxable - 1100000) * 0.15;
    else if (netTaxable <= 3200000) estimatedTax = 151000 + (netTaxable - 1600000) * 0.19;
    else estimatedTax = 455000 + (netTaxable - 3200000) * 0.21;
  }

  res.json({
    year,
    totalIncome,
    deductibleExpenses,
    taxableIncome: netTaxable,
    estimatedTax,
    effectiveRate: totalIncome > 0 ? Math.round((estimatedTax / totalIncome) * 100 * 10) / 10 : 0,
  });
});

export default router;
