import { Router } from "express";
import { db, usersTable, transactionsTable, taxReportsTable, walletsTable } from "@workspace/db";
import { eq, like, sql, and } from "drizzle-orm";
import { requireAdmin } from "../middlewares/auth";

const router = Router();

function serializeUser(user: typeof usersTable.$inferSelect) {
  const { passwordHash: _, ...rest } = user;
  return rest;
}

router.get("/admin/dashboard", requireAdmin, async (req, res) => {
  const [{ totalUsers }] = await db.select({ totalUsers: sql<number>`count(*)` }).from(usersTable);
  const [{ activeUsers }] = await db.select({ activeUsers: sql<number>`count(*)` }).from(usersTable).where(eq(usersTable.isActive, true));
  const [{ totalTransactions }] = await db.select({ totalTransactions: sql<number>`count(*)` }).from(transactionsTable);
  const [{ totalReports }] = await db.select({ totalReports: sql<number>`count(*)` }).from(taxReportsTable);
  const [{ totalWalletBalance }] = await db.select({ totalWalletBalance: sql<number>`coalesce(sum(balance::numeric), 0)` }).from(walletsTable);

  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
  const [{ recentSignups }] = await db.select({ recentSignups: sql<number>`count(*)` }).from(usersTable)
    .where(sql`created_at > ${thirtyDaysAgo}`);

  const personalCount = await db.select({ c: sql<number>`count(*)` }).from(usersTable).where(eq(usersTable.userType, "personal"));
  const businessCount = await db.select({ c: sql<number>`count(*)` }).from(usersTable).where(eq(usersTable.userType, "business"));
  const freelancerCount = await db.select({ c: sql<number>`count(*)` }).from(usersTable).where(eq(usersTable.userType, "freelancer"));

  const currentMonth = new Date().toISOString().slice(0, 7);
  const txRows = await db.select({ amount: transactionsTable.amount })
    .from(transactionsTable)
    .where(like(transactionsTable.date, `${currentMonth}%`));
  const monthlyTransactionVolume = txRows.reduce((sum, r) => sum + Number(r.amount), 0);

  res.json({
    totalUsers: Number(totalUsers),
    activeUsers: Number(activeUsers),
    totalTransactions: Number(totalTransactions),
    totalReports: Number(totalReports),
    totalWalletBalance: Number(totalWalletBalance),
    recentSignups: Number(recentSignups),
    usersByType: {
      personal: Number(personalCount[0]?.c ?? 0),
      business: Number(businessCount[0]?.c ?? 0),
      freelancer: Number(freelancerCount[0]?.c ?? 0),
    },
    monthlyTransactionVolume,
  });
});

router.get("/admin/users", requireAdmin, async (req, res) => {
  const { page = "1", limit = "20", search, userType } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, parseInt(limit) || 20);
  const offset = (pageNum - 1) * limitNum;

  const conditions = [];
  if (search) conditions.push(like(usersTable.email, `%${search}%`));
  if (userType) conditions.push(eq(usersTable.userType, userType));

  const where = conditions.length > 0 ? and(...conditions) : undefined;
  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(usersTable).where(where);
  const users = await db.select().from(usersTable).where(where)
    .orderBy(usersTable.createdAt)
    .limit(limitNum)
    .offset(offset);

  res.json({ users: users.map(serializeUser), total: Number(count), page: pageNum, limit: limitNum });
});

router.get("/admin/users/:id", requireAdmin, async (req, res) => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, parseInt(req.params["id"] as string))).limit(1);
  if (!user) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeUser(user));
});

router.patch("/admin/users/:id", requireAdmin, async (req, res) => {
  const { isAdmin, isActive, userType } = req.body;
  const updates: Record<string, unknown> = {};
  if (isAdmin !== undefined) updates["isAdmin"] = isAdmin;
  if (isActive !== undefined) updates["isActive"] = isActive;
  if (userType !== undefined) updates["userType"] = userType;
  const [user] = await db.update(usersTable).set(updates).where(eq(usersTable.id, parseInt(req.params["id"] as string))).returning();
  if (!user) { res.status(404).json({ error: "Not found" }); return; }
  res.json(serializeUser(user));
});

router.delete("/admin/users/:id", requireAdmin, async (req, res) => {
  await db.delete(usersTable).where(eq(usersTable.id, parseInt(req.params["id"] as string)));
  res.json({ message: "Deleted" });
});

router.get("/admin/transactions", requireAdmin, async (req, res) => {
  const { page = "1", limit = "20", userId } = req.query as Record<string, string>;
  const pageNum = Math.max(1, parseInt(page));
  const limitNum = Math.min(100, parseInt(limit) || 20);
  const offset = (pageNum - 1) * limitNum;
  const where = userId ? eq(transactionsTable.userId, parseInt(userId)) : undefined;
  const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(transactionsTable).where(where);
  const rows = await db.select().from(transactionsTable).where(where)
    .orderBy(sql`${transactionsTable.date} DESC`)
    .limit(limitNum).offset(offset);
  res.json({ transactions: rows.map(r => ({ ...r, amount: Number(r.amount) })), total: Number(count), page: pageNum, limit: limitNum });
});

router.get("/admin/reports", requireAdmin, async (req, res) => {
  const rows = await db.select().from(taxReportsTable).orderBy(sql`${taxReportsTable.period} DESC`);
  res.json(rows.map(r => ({
    ...r,
    totalIncome: Number(r.totalIncome),
    totalExpense: Number(r.totalExpense),
    netIncome: Number(r.netIncome),
    taxableIncome: Number(r.taxableIncome),
    deductibleExpenses: Number(r.deductibleExpenses),
    estimatedTax: Number(r.estimatedTax),
  })));
});

export default router;
