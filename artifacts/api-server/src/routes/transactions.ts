import { Router } from "express";
import { db, transactionsTable, categoriesTable } from "@workspace/db";
import { eq, and, like, sql } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

function serializeTx(tx: Record<string, unknown> & { amount: string | number; categoryName?: string | null }) {
  return {
    ...tx,
    amount: Number(tx.amount),
    categoryName: tx.categoryName ?? null,
  };
}

router.get("/transactions", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const { type, categoryId, month, search, page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, parseInt(limit) || 20);
  const offset = (pageNum - 1) * limitNum;

  const conditions = [eq(transactionsTable.userId, userId)];
  if (type) conditions.push(eq(transactionsTable.type, type));
  if (categoryId) conditions.push(eq(transactionsTable.categoryId, parseInt(categoryId)));
  if (month) conditions.push(like(transactionsTable.date, `${month}%`));
  if (search) conditions.push(like(transactionsTable.description, `%${search}%`));

  const where = and(...conditions);

  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(transactionsTable).where(where);
  const rows = await db
    .select({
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
    })
    .from(transactionsTable)
    .leftJoin(categoriesTable, eq(transactionsTable.categoryId, categoriesTable.id))
    .where(where)
    .orderBy(sql`${transactionsTable.date} DESC, ${transactionsTable.id} DESC`)
    .limit(limitNum)
    .offset(offset);

  res.json({ transactions: rows.map(serializeTx), total: Number(count), page: pageNum, limit: limitNum });
});

router.post("/transactions", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const { type, amount, currency, description, categoryId, isDeductible, isTaxable, notes, date, source } = req.body;
  if (!type || !amount || !description || !date) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }
  const [tx] = await db.insert(transactionsTable).values({
    userId,
    type,
    amount: String(amount),
    currency: currency ?? "NGN",
    description,
    categoryId: categoryId ?? null,
    isDeductible: isDeductible ?? false,
    isTaxable: isTaxable ?? true,
    notes: notes ?? null,
    date,
    source: source ?? "manual",
  }).returning();
  res.status(201).json(serializeTx(tx));
});

router.get("/transactions/summary", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const { month } = req.query as Record<string, string>;
  const conditions = [eq(transactionsTable.userId, userId)];
  if (month) conditions.push(like(transactionsTable.date, `${month}%`));
  const where = and(...conditions);

  const rows = await db.select({
    type: transactionsTable.type,
    amount: transactionsTable.amount,
    isDeductible: transactionsTable.isDeductible,
    isTaxable: transactionsTable.isTaxable,
  }).from(transactionsTable).where(where);

  let totalIncome = 0, totalExpense = 0, deductibleExpenses = 0, taxableIncome = 0;
  for (const r of rows) {
    const amt = Number(r.amount);
    if (r.type === "income") {
      totalIncome += amt;
      if (r.isTaxable) taxableIncome += amt;
    } else {
      totalExpense += amt;
      if (r.isDeductible) deductibleExpenses += amt;
    }
  }

  res.json({ totalIncome, totalExpense, netIncome: totalIncome - totalExpense, deductibleExpenses, taxableIncome: taxableIncome - deductibleExpenses, month: month ?? null });
});

router.post("/transactions/bulk-import", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const { text, source } = req.body;
  if (!text || !source) {
    res.status(400).json({ error: "Missing text or source" });
    return;
  }

  const lines = text.split("\n").filter((l: string) => l.trim());
  const imported: (typeof transactionsTable.$inferSelect)[] = [];
  let failed = 0;

  const creditPattern = /(?:credit|cr|received|inflow|deposit).*?(?:NGN|₦)?\s*([\d,]+(?:\.\d{2})?)/i;
  const debitPattern = /(?:debit|dr|sent|outflow|withdrawal|payment|transfer).*?(?:NGN|₦)?\s*([\d,]+(?:\.\d{2})?)/i;
  const amountPattern = /(?:NGN|₦)\s*([\d,]+(?:\.\d{2})?)/i;
  const datePattern = /(\d{1,2}[\/\-]\d{1,2}[\/\-]\d{2,4}|\d{4}-\d{2}-\d{2})/;

  for (const line of lines) {
    try {
      let type: "income" | "expense" = "expense";
      let amountStr = "";

      if (creditPattern.test(line)) {
        type = "income";
        amountStr = creditPattern.exec(line)![1];
      } else if (debitPattern.test(line)) {
        type = "expense";
        amountStr = debitPattern.exec(line)![1];
      } else if (amountPattern.test(line)) {
        amountStr = amountPattern.exec(line)![1];
        type = "expense";
      } else {
        failed++;
        continue;
      }

      const amount = parseFloat(amountStr.replace(/,/g, ""));
      if (isNaN(amount) || amount <= 0) { failed++; continue; }

      let date = new Date().toISOString().slice(0, 10);
      const dateMatch = datePattern.exec(line);
      if (dateMatch) {
        const d = new Date(dateMatch[1]);
        if (!isNaN(d.getTime())) date = d.toISOString().slice(0, 10);
      }

      const [tx] = await db.insert(transactionsTable).values({
        userId,
        type,
        amount: String(amount),
        currency: "NGN",
        description: line.slice(0, 200),
        source,
        date,
        isDeductible: false,
        isTaxable: type === "income",
      }).returning();
      imported.push(tx);
    } catch {
      failed++;
    }
  }

  res.json({ imported: imported.length, failed, transactions: imported.map(serializeTx) });
});

router.get("/transactions/:id", requireAuth, async (req, res) => {
  const [tx] = await db.select({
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
    .where(and(eq(transactionsTable.id, parseInt(req.params["id"] as string)), eq(transactionsTable.userId, req.user!.userId)))
    .limit(1);
  if (!tx) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeTx(tx));
});

router.patch("/transactions/:id", requireAuth, async (req, res) => {
  const { type, amount, description, categoryId, isDeductible, isTaxable, notes, date } = req.body;
  const updates: Record<string, unknown> = {};
  if (type !== undefined) updates["type"] = type;
  if (amount !== undefined) updates["amount"] = String(amount);
  if (description !== undefined) updates["description"] = description;
  if (categoryId !== undefined) updates["categoryId"] = categoryId;
  if (isDeductible !== undefined) updates["isDeductible"] = isDeductible;
  if (isTaxable !== undefined) updates["isTaxable"] = isTaxable;
  if (notes !== undefined) updates["notes"] = notes;
  if (date !== undefined) updates["date"] = date;
  const [tx] = await db.update(transactionsTable)
    .set(updates)
    .where(and(eq(transactionsTable.id, parseInt(req.params["id"] as string)), eq(transactionsTable.userId, req.user!.userId)))
    .returning();
  if (!tx) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeTx(tx));
});

router.delete("/transactions/:id", requireAuth, async (req, res) => {
  await db.delete(transactionsTable)
    .where(and(eq(transactionsTable.id, parseInt(req.params["id"] as string)), eq(transactionsTable.userId, req.user!.userId)));
  res.json({ message: "Deleted" });
});

export default router;
