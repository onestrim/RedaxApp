import { Router } from "express";
import bcrypt from "bcryptjs";
import { db, usersTable, walletsTable } from "@workspace/db";
import { eq, or } from "drizzle-orm";
import { requireAuth, signToken } from "../middlewares/auth";

const router = Router();

function serializeUser(user: typeof usersTable.$inferSelect) {
  const { passwordHash: _, ...rest } = user;
  return rest;
}

function generateAccountNumber(): string {
  return String(Math.floor(1000000000 + Math.random() * 9000000000));
}

async function generateUniqueUsername(baseName: string): Promise<string> {
  const base = baseName.toLowerCase().replace(/\s+/g, "").replace(/[^a-z0-9]/g, "").slice(0, 12) || "user";
  for (let attempt = 0; attempt < 10; attempt++) {
    const suffix = Math.floor(100 + Math.random() * 9000);
    const candidate = `${base}${suffix}`;
    const existing = await db.select().from(usersTable).where(eq(usersTable.username, candidate)).limit(1);
    if (existing.length === 0) return candidate;
  }
  return `${base}${Date.now().toString().slice(-6)}`;
}

async function generateUniqueAccountNumber(): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const num = generateAccountNumber();
    const existing = await db.select().from(usersTable).where(eq(usersTable.accountNumber, num)).limit(1);
    if (existing.length === 0) return num;
  }
  return String(Date.now()).slice(-10);
}

router.post("/auth/register", async (req, res) => {
  const { email, password, name, fullName, username: reqUsername, userType, businessName, phone } = req.body;
  const resolvedName = name ?? fullName;
  if (!email || !password || !resolvedName || !userType) {
    res.status(400).json({ error: "Missing required fields" });
    return;
  }
  const existing = await db.select().from(usersTable).where(eq(usersTable.email, email)).limit(1);
  if (existing.length > 0) {
    res.status(409).json({ error: "Email already in use" });
    return;
  }

  let username = reqUsername?.toLowerCase().replace(/[^a-z0-9_]/g, "");
  if (username) {
    const uExisting = await db.select().from(usersTable).where(eq(usersTable.username, username)).limit(1);
    if (uExisting.length > 0) {
      res.status(409).json({ error: "Username already taken" });
      return;
    }
  } else {
    username = await generateUniqueUsername(resolvedName);
  }

  const accountNumber = await generateUniqueAccountNumber();
  const passwordHash = await bcrypt.hash(password, 12);

  const [user] = await db.insert(usersTable).values({
    email,
    passwordHash,
    name: resolvedName,
    username,
    accountNumber,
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
  const { name, fullName, phone, businessName, taxId, currency, userType } = req.body;
  const updates: Record<string, unknown> = {};
  const resolvedName = name ?? fullName;
  if (resolvedName !== undefined) updates["name"] = resolvedName;
  if (phone !== undefined) updates["phone"] = phone;
  if (businessName !== undefined) updates["businessName"] = businessName;
  if (taxId !== undefined) updates["taxId"] = taxId;
  if (currency !== undefined) updates["currency"] = currency;
  if (userType !== undefined) updates["userType"] = userType;
  const [user] = await db.update(usersTable).set(updates).where(eq(usersTable.id, req.user!.userId)).returning();
  res.json(serializeUser(user));
});

router.delete("/auth/me", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  await db.delete(usersTable).where(eq(usersTable.id, userId));
  res.json({ message: "Account deleted successfully" });
});

export default router;
