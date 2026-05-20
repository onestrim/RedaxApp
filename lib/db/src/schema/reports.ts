import { pgTable, text, serial, timestamp, integer, numeric, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { usersTable } from "./users";

export const taxReportsTable = pgTable("tax_reports", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  period: text("period").notNull(),
  totalIncome: numeric("total_income", { precision: 15, scale: 2 }).notNull().default("0"),
  totalExpense: numeric("total_expense", { precision: 15, scale: 2 }).notNull().default("0"),
  netIncome: numeric("net_income", { precision: 15, scale: 2 }).notNull().default("0"),
  taxableIncome: numeric("taxable_income", { precision: 15, scale: 2 }).notNull().default("0"),
  deductibleExpenses: numeric("deductible_expenses", { precision: 15, scale: 2 }).notNull().default("0"),
  estimatedTax: numeric("estimated_tax", { precision: 15, scale: 2 }).notNull().default("0"),
  status: text("status").notNull().default("draft"),
  notes: text("notes"),
  categoryBreakdown: json("category_breakdown"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertTaxReportSchema = createInsertSchema(taxReportsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertTaxReport = z.infer<typeof insertTaxReportSchema>;
export type TaxReport = typeof taxReportsTable.$inferSelect;
