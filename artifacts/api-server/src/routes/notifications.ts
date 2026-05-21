import { Router } from "express";
import { db, notificationsTable, transactionsTable, pushTokensTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

function parseNotificationText(text: string): { type: "income" | "expense"; amount: number; description: string } | null {
  const creditPattern = /(?:credit|cr|received|inflow|deposit)/i;
  const debitPattern = /(?:debit|dr|sent|outflow|withdrawal|payment|transfer|charge)/i;
  const amountPattern = /(?:NGN|₦|N)?\s*([\d,]+(?:\.\d{2})?)/i;

  const amountMatch = amountPattern.exec(text);
  if (!amountMatch) return null;
  const amount = parseFloat(amountMatch[1].replace(/,/g, ""));
  if (isNaN(amount) || amount <= 0) return null;

  const type: "income" | "expense" = creditPattern.test(text) ? "income" : "expense";
  const description = text.slice(0, 200);
  return { type, amount, description };
}

router.post("/notifications/push-token", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const { token, platform } = req.body as { token?: string; platform?: string };
  if (!token) { res.status(400).json({ error: "token required" }); return; }
  await db
    .insert(pushTokensTable)
    .values({ userId, token, platform: platform ?? "expo" })
    .onConflictDoUpdate({ target: pushTokensTable.token, set: { userId } });
  res.json({ ok: true });
});

router.get("/notifications", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const { processed } = req.query;
  const conditions = [eq(notificationsTable.userId, userId)];
  if (processed !== undefined) conditions.push(eq(notificationsTable.processed, processed === "true"));
  const rows = await db.select().from(notificationsTable)
    .where(and(...conditions))
    .orderBy(notificationsTable.createdAt);
  res.json(rows.map(r => ({ ...r, parsedAmount: r.parsedAmount != null ? Number(r.parsedAmount) : null })));
});

router.post("/notifications/ingest", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const { source, text } = req.body;
  if (!source || !text) { res.status(400).json({ error: "Missing source or text" }); return; }

  const parsed = parseNotificationText(text);
  let transactionId: number | null = null;

  if (parsed) {
    const [tx] = await db.insert(transactionsTable).values({
      userId,
      type: parsed.type,
      amount: String(parsed.amount),
      currency: "NGN",
      description: parsed.description,
      source,
      date: new Date().toISOString().slice(0, 10),
      isDeductible: false,
      isTaxable: parsed.type === "income",
    }).returning();
    transactionId = tx.id;
  }

  const [notification] = await db.insert(notificationsTable).values({
    userId,
    source,
    rawText: text,
    processed: parsed !== null,
    parsedAmount: parsed ? String(parsed.amount) : null,
    parsedType: parsed?.type ?? null,
    parsedDescription: parsed?.description ?? null,
    transactionId,
  }).returning();

  res.json({ ...notification, parsedAmount: notification.parsedAmount != null ? Number(notification.parsedAmount) : null });
});

export default router;
