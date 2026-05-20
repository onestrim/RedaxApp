import { Router } from "express";
import { db, walletsTable, walletTransactionsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

async function getOrCreateWallet(userId: number) {
  let [wallet] = await db.select().from(walletsTable).where(eq(walletsTable.userId, userId)).limit(1);
  if (!wallet) {
    [wallet] = await db.insert(walletsTable).values({ userId }).returning();
  }
  return wallet;
}

router.get("/wallet", requireAuth, async (req, res) => {
  const wallet = await getOrCreateWallet(req.user!.userId);
  res.json({ ...wallet, balance: Number(wallet.balance) });
});

router.post("/wallet/fund", requireAuth, async (req, res) => {
  const { amount, gateway } = req.body;
  if (!amount || !gateway) { res.status(400).json({ error: "Missing amount or gateway" }); return; }
  const reference = `FUND-${Date.now()}-${Math.random().toString(36).slice(2, 9).toUpperCase()}`;
  const paymentUrl = gateway === "paystack"
    ? `https://checkout.paystack.com/pay/${reference}`
    : `https://checkout.flutterwave.com/v3/hosted/pay/${reference}`;
  res.json({ paymentUrl, reference, accessCode: reference });
});

router.post("/wallet/withdraw", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const { amount, bankCode, accountNumber, accountName } = req.body;
  if (!amount || !bankCode || !accountNumber || !accountName) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }
  const wallet = await getOrCreateWallet(userId);
  const balance = Number(wallet.balance);
  if (balance < amount) { res.status(400).json({ error: "Insufficient balance" }); return; }
  await db.update(walletsTable)
    .set({ balance: String(balance - amount) })
    .where(eq(walletsTable.id, wallet.id));
  await db.insert(walletTransactionsTable).values({
    walletId: wallet.id,
    type: "debit",
    amount: String(amount),
    description: `Withdrawal to ${accountName} (${accountNumber})`,
    status: "completed",
  });
  res.json({ message: "Withdrawal initiated" });
});

router.get("/wallet/history", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const wallet = await getOrCreateWallet(userId);
  const { page = "1", limit = "20" } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, parseInt(limit) || 20);
  const rows = await db.select()
    .from(walletTransactionsTable)
    .where(eq(walletTransactionsTable.walletId, wallet.id))
    .orderBy(desc(walletTransactionsTable.createdAt))
    .limit(limitNum)
    .offset((pageNum - 1) * limitNum);
  res.json(rows.map(r => ({ ...r, amount: Number(r.amount) })));
});

export default router;
