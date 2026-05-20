import { Router } from "express";
import { db, categoriesTable } from "@workspace/db";
import { eq, or, isNull } from "drizzle-orm";
import { requireAuth } from "../middlewares/auth";

const router = Router();

router.get("/categories", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const rows = await db.select().from(categoriesTable)
    .where(or(eq(categoriesTable.userId, userId), isNull(categoriesTable.userId)))
    .orderBy(categoriesTable.name);
  res.json(rows);
});

router.post("/categories", requireAuth, async (req, res) => {
  const userId = req.user!.userId;
  const { name, type, color, icon, taxDeductible } = req.body;
  if (!name || !type) { res.status(400).json({ error: "Missing required fields" }); return; }
  const [cat] = await db.insert(categoriesTable).values({
    userId,
    name,
    type,
    color: color ?? null,
    icon: icon ?? null,
    taxDeductible: taxDeductible ?? false,
    isDefault: false,
  }).returning();
  res.status(201).json(cat);
});

router.patch("/categories/:id", requireAuth, async (req, res) => {
  const { name, color, icon, taxDeductible } = req.body;
  const updates: Record<string, unknown> = {};
  if (name !== undefined) updates["name"] = name;
  if (color !== undefined) updates["color"] = color;
  if (icon !== undefined) updates["icon"] = icon;
  if (taxDeductible !== undefined) updates["taxDeductible"] = taxDeductible;
  const [cat] = await db.update(categoriesTable)
    .set(updates)
    .where(eq(categoriesTable.id, parseInt(req.params["id"] as string)))
    .returning();
  if (!cat) { res.status(404).json({ error: "Not found" }); return; }
  res.json(cat);
});

router.delete("/categories/:id", requireAuth, async (req, res) => {
  await db.delete(categoriesTable).where(eq(categoriesTable.id, parseInt(req.params["id"] as string)));
  res.json({ message: "Deleted" });
});

export default router;
