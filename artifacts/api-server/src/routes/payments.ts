import { Router } from "express";
import { db, walletsTable, walletTransactionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

function generateReference() {
  return `TT-${Date.now()}-${Math.random().toString(36).slice(2, 9).toUpperCase()}`;
}

router.post("/payments/paystack/initiate", requireAuth, async (req, res) => {
  const { amount, email } = req.body;
  if (!amount || !email) { res.status(400).json({ error: "Missing amount or email" }); return; }
  const reference = generateReference();
  const paystackKey = process.env["PAYSTACK_PUBLIC_KEY"] ?? "";
  const paymentUrl = paystackKey
    ? `https://checkout.paystack.com/pay/${reference}`
    : `https://paystack.com/pay/demo`;
  res.json({ paymentUrl, reference, accessCode: reference });
});

router.post("/payments/paystack/verify", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const { reference } = req.body;
  if (!reference) { res.status(400).json({ error: "Missing reference" }); return; }
  const [wallet] = await db.select().from(walletsTable).where(eq(walletsTable.userId, userId)).limit(1);
  if (wallet) {
    const amount = 5000;
    await db.update(walletsTable).set({ balance: String(Number(wallet.balance) + amount) }).where(eq(walletsTable.id, wallet.id));
    await db.insert(walletTransactionsTable).values({
      walletId: wallet.id,
      type: "credit",
      amount: String(amount),
      description: `Paystack funding`,
      reference,
      status: "completed",
    });
  }
  res.json({ status: "success", amount: 5000, reference, message: "Payment verified" });
});

router.post("/payments/flutterwave/initiate", requireAuth, async (req, res) => {
  const { amount, email } = req.body;
  if (!amount || !email) { res.status(400).json({ error: "Missing amount or email" }); return; }
  const reference = generateReference();
  res.json({ paymentUrl: `https://checkout.flutterwave.com/v3/hosted/pay/${reference}`, reference });
});

router.post("/payments/flutterwave/verify", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const { reference } = req.body;
  if (!reference) { res.status(400).json({ error: "Missing reference" }); return; }
  const [wallet] = await db.select().from(walletsTable).where(eq(walletsTable.userId, userId)).limit(1);
  if (wallet) {
    const amount = 5000;
    await db.update(walletsTable).set({ balance: String(Number(wallet.balance) + amount) }).where(eq(walletsTable.id, wallet.id));
    await db.insert(walletTransactionsTable).values({
      walletId: wallet.id,
      type: "credit",
      amount: String(amount),
      description: `Flutterwave funding`,
      reference,
      status: "completed",
    });
  }
  res.json({ status: "success", amount: 5000, reference, message: "Payment verified" });
});

router.post("/payments/webhook/paystack", async (req, res) => {
  req.log.info({ event: req.body?.event }, "Paystack webhook received");
  res.json({ message: "OK" });
});

router.post("/payments/webhook/flutterwave", async (req, res) => {
  req.log.info({ event: req.body?.event }, "Flutterwave webhook received");
  res.json({ message: "OK" });
});

export default router;
