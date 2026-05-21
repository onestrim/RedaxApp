import { Router } from "express";
import { db, walletsTable, walletTransactionsTable, usersTable } from "@workspace/db";
import { eq, desc, or } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";
import { sendPushNotification } from "../utils/push-notifications";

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
  const { amount, bankCode, accountNumber: bankAccountNumber, accountName } = req.body;
  if (!amount) {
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
    description: `Withdrawal${accountName ? ` to ${accountName}` : ""}${bankAccountNumber ? ` (${bankAccountNumber})` : ""}`,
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

router.get("/wallet/lookup", requireAuth, async (req, res) => {
  const { identifier } = req.query as { identifier?: string };
  if (!identifier) {
    res.status(400).json({ error: "identifier query param required" });
    return;
  }
  const [recipient] = await db.select().from(usersTable).where(
    or(
      eq(usersTable.username, identifier.toLowerCase()),
      eq(usersTable.accountNumber, identifier)
    )
  ).limit(1);
  if (!recipient) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  if (recipient.id === req.user!.userId) {
    res.status(400).json({ error: "Cannot look up yourself" });
    return;
  }
  res.json({ id: recipient.id, name: recipient.name, username: recipient.username, accountNumber: recipient.accountNumber });
});

router.post("/wallet/transfer", requireAuth, async (req, res) => {
  const senderId = req.user!.userId;
  const { identifier, amount, description } = req.body;
  if (!identifier || !amount) {
    res.status(400).json({ error: "Missing identifier or amount" });
    return;
  }
  if (amount <= 0) {
    res.status(400).json({ error: "Amount must be positive" });
    return;
  }

  const [recipient] = await db.select().from(usersTable).where(
    or(
      eq(usersTable.username, identifier.toLowerCase()),
      eq(usersTable.accountNumber, identifier)
    )
  ).limit(1);
  if (!recipient) {
    res.status(404).json({ error: "Recipient not found" });
    return;
  }
  if (recipient.id === senderId) {
    res.status(400).json({ error: "Cannot transfer to yourself" });
    return;
  }

  const senderWallet = await getOrCreateWallet(senderId);
  const senderBalance = Number(senderWallet.balance);
  if (senderBalance < amount) {
    res.status(400).json({ error: "Insufficient balance" });
    return;
  }

  const recipientWallet = await getOrCreateWallet(recipient.id);
  const reference = `TRF-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
  const note = description || `Transfer to ${recipient.name}`;

  await db.update(walletsTable)
    .set({ balance: String(senderBalance - amount) })
    .where(eq(walletsTable.id, senderWallet.id));

  await db.update(walletsTable)
    .set({ balance: String(Number(recipientWallet.balance) + amount) })
    .where(eq(walletsTable.id, recipientWallet.id));

  await db.insert(walletTransactionsTable).values({
    walletId: senderWallet.id,
    type: "debit",
    amount: String(amount),
    description: `${note}`,
    reference,
    status: "completed",
  });

  const [sender] = await db.select().from(usersTable).where(eq(usersTable.id, senderId)).limit(1);
  const senderName = sender?.name ?? "Someone";

  await db.insert(walletTransactionsTable).values({
    walletId: recipientWallet.id,
    type: "credit",
    amount: String(amount),
    description: `Transfer from ${senderName}`,
    reference,
    status: "completed",
  });

  const fmt = (n: number) => `₦${n.toLocaleString("en-NG", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  await Promise.all([
    sendPushNotification(
      recipient.id,
      "💰 Money Received",
      `You received ${fmt(amount)} from ${senderName}`,
      { type: "credit", amount, reference },
    ),
    sendPushNotification(
      senderId,
      "✅ Transfer Sent",
      `${fmt(amount)} sent to ${recipient.name} successfully`,
      { type: "debit", amount, reference },
    ),
  ]);

  res.json({ message: "Transfer successful", reference, recipientName: recipient.name });
});

export default router;
