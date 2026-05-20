import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable, walletsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAuth, signToken } from "../middlewares/auth";

const router = Router();

function serializeUser(user: typeof usersTable.$inferSelect) {
  const { passwordHash: _, ...rest } = user;
  return rest;
}

router.post("/auth/register", async (req, res) => {
  const { email, password, name, userType, businessName, phone } = req.body;
  if (!email || !password || !name || !userType) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }
  const existing = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (existing.length > 0) {
    res.status(400).json({ error: "Email already in use" });
    return;
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const [user] = await db.insert(usersTable).values({
    email,
    passwordHash,
    name,
    userType: userType ?? "personal",
    businessName: businessName ?? null,
    phone: phone ?? null,
  }).returning();
  await db.insert(walletsTable).values({ userId: user.id });
  const token = signToken({ userId: user.id, email: user.email, isAdmin: user.isAdmin });
  res.status(201).json({ token, user: serializeUser(user) });
});

router.post("/auth/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ error: "Missing email or password" });
    return;
  }
  const [user] = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (!user) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }
  const token = signToken({ userId: user.id, email: user.email, isAdmin: user.isAdmin });
  res.json({ token, user: serializeUser(user) });
});

router.post("/auth/logout", (_req, res) => {
  res.json({ message: "Logged out" });
});

router.get("/auth/me", requireAuth, async (req, res) => {
  const [user] = await db.select().from(usersTable).where(eq(usersTable.id, req.user!.userId)).limit(1);
  if (!user) {
    res.status(401).json({ error: "User not found" });
    return;
  }
  res.json(serializeUser(user));
});

router.patch("/auth/me", requireAuth, async (req, res) => {
  const { name, phone, businessName, taxId, currency, userType } = req.body;
  const updates: Record<string, unknown> = {};
  if (name !== undefined) updates["name"] = name;
  if (phone !== undefined) updates["phone"] = phone;
  if (businessName !== undefined) updates["businessName"] = businessName;
  if (taxId !== undefined) updates["taxId"] = taxId;
  if (currency !== undefined) updates["currency"] = currency;
  if (userType !== undefined) updates["userType"] = userType;
  const [user] = await db.update(usersTable).set(updates).where(eq(usersTable.id, req.user!.userId)).returning();
  res.json(serializeUser(user));
});

export default router;
