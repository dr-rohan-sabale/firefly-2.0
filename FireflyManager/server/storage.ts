import {
  users,
  accounts,
  categories,
  budgets,
  transactions,
  accountTypes,
  budgetCategories,
  userDashboardPreferences,
  type User,
  type UpsertUser,
  type Account,
  type InsertAccount,
  type Category,
  type InsertCategory,
  type Budget,
  type InsertBudget,
  type Transaction,
  type InsertTransaction,
  type AccountType,
  type UserDashboardPreferences,
  type InsertUserDashboardPreferences,
} from "@shared/schema";
import { db } from "./db";
import { eq, desc, and, gte, lte, sum, sql } from "drizzle-orm";

// Interface for storage operations
export interface IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Account operations
  getUserAccounts(userId: string): Promise<Account[]>;
  createAccount(account: InsertAccount): Promise<Account>;
  updateAccount(id: string, account: Partial<InsertAccount>): Promise<Account>;
  deleteAccount(id: string): Promise<void>;
  getAccountTypes(): Promise<AccountType[]>;
  
  // Category operations
  getUserCategories(userId: string): Promise<Category[]>;
  createCategory(category: InsertCategory): Promise<Category>;
  updateCategory(id: string, category: Partial<InsertCategory>): Promise<Category>;
  deleteCategory(id: string): Promise<void>;
  
  // Budget operations
  getUserBudgets(userId: string): Promise<Budget[]>;
  createBudget(budget: InsertBudget): Promise<Budget>;
  updateBudget(id: string, budget: Partial<InsertBudget>): Promise<Budget>;
  deleteBudget(id: string): Promise<void>;
  getBudgetSpending(budgetId: string, startDate: string, endDate: string): Promise<number>;
  
  // Transaction operations
  getUserTransactions(userId: string, limit?: number): Promise<Transaction[]>;
  createTransaction(transaction: InsertTransaction): Promise<Transaction>;
  updateTransaction(id: string, transaction: Partial<InsertTransaction>): Promise<Transaction>;
  deleteTransaction(id: string): Promise<void>;
  getTransactionsByDateRange(userId: string, startDate: string, endDate: string): Promise<Transaction[]>;
  getSpendingByCategory(userId: string, startDate: string, endDate: string): Promise<{ categoryId: string; categoryName: string; amount: number }[]>;
  getMonthlySpending(userId: string, months: number): Promise<{ month: string; amount: number }[]>;
  
  // Dashboard preferences
  getUserDashboardPreferences(userId: string): Promise<UserDashboardPreferences | undefined>;
  upsertUserDashboardPreferences(preferences: InsertUserDashboardPreferences): Promise<UserDashboardPreferences>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  // Account operations
  async getUserAccounts(userId: string): Promise<Account[]> {
    return await db
      .select()
      .from(accounts)
      .where(eq(accounts.userId, userId))
      .orderBy(accounts.name);
  }

  async createAccount(account: InsertAccount): Promise<Account> {
    const [newAccount] = await db.insert(accounts).values(account).returning();
    return newAccount;
  }

  async updateAccount(id: string, account: Partial<InsertAccount>): Promise<Account> {
    const [updatedAccount] = await db
      .update(accounts)
      .set({ ...account, updatedAt: new Date() })
      .where(eq(accounts.id, id))
      .returning();
    return updatedAccount;
  }

  async deleteAccount(id: string): Promise<void> {
    await db.delete(accounts).where(eq(accounts.id, id));
  }

  async getAccountTypes(): Promise<AccountType[]> {
    return await db.select().from(accountTypes).orderBy(accountTypes.name);
  }

  // Category operations
  async getUserCategories(userId: string): Promise<Category[]> {
    return await db
      .select()
      .from(categories)
      .where(eq(categories.userId, userId))
      .orderBy(categories.name);
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const [newCategory] = await db.insert(categories).values(category).returning();
    return newCategory;
  }

  async updateCategory(id: string, category: Partial<InsertCategory>): Promise<Category> {
    const [updatedCategory] = await db
      .update(categories)
      .set(category)
      .where(eq(categories.id, id))
      .returning();
    return updatedCategory;
  }

  async deleteCategory(id: string): Promise<void> {
    await db.delete(categories).where(eq(categories.id, id));
  }

  // Budget operations
  async getUserBudgets(userId: string): Promise<Budget[]> {
    return await db
      .select()
      .from(budgets)
      .where(eq(budgets.userId, userId))
      .orderBy(budgets.name);
  }

  async createBudget(budget: InsertBudget): Promise<Budget> {
    const [newBudget] = await db.insert(budgets).values(budget).returning();
    return newBudget;
  }

  async updateBudget(id: string, budget: Partial<InsertBudget>): Promise<Budget> {
    const [updatedBudget] = await db
      .update(budgets)
      .set(budget)
      .where(eq(budgets.id, id))
      .returning();
    return updatedBudget;
  }

  async deleteBudget(id: string): Promise<void> {
    await db.delete(budgets).where(eq(budgets.id, id));
  }

  async getBudgetSpending(budgetId: string, startDate: string, endDate: string): Promise<number> {
    const result = await db
      .select({ total: sum(transactions.amount) })
      .from(transactions)
      .innerJoin(budgetCategories, eq(transactions.categoryId, budgetCategories.categoryId))
      .where(
        and(
          eq(budgetCategories.budgetId, budgetId),
          gte(transactions.date, startDate),
          lte(transactions.date, endDate),
          eq(transactions.type, 'withdrawal')
        )
      );
    
    return Number(result[0]?.total || 0);
  }

  // Transaction operations
  async getUserTransactions(userId: string, limit = 50): Promise<Transaction[]> {
    return await db
      .select()
      .from(transactions)
      .where(eq(transactions.userId, userId))
      .orderBy(desc(transactions.date), desc(transactions.createdAt))
      .limit(limit);
  }

  async createTransaction(transaction: InsertTransaction): Promise<Transaction> {
    const [newTransaction] = await db.insert(transactions).values(transaction).returning();
    
    // Update account balances
    if (transaction.type === 'withdrawal' && transaction.sourceAccountId) {
      await db
        .update(accounts)
        .set({
          balance: sql`${accounts.balance} - ${transaction.amount}`,
          updatedAt: new Date()
        })
        .where(eq(accounts.id, transaction.sourceAccountId));
    } else if (transaction.type === 'deposit' && transaction.destinationAccountId) {
      await db
        .update(accounts)
        .set({
          balance: sql`${accounts.balance} + ${transaction.amount}`,
          updatedAt: new Date()
        })
        .where(eq(accounts.id, transaction.destinationAccountId));
    } else if (transaction.type === 'transfer' && transaction.sourceAccountId && transaction.destinationAccountId) {
      await db
        .update(accounts)
        .set({
          balance: sql`${accounts.balance} - ${transaction.amount}`,
          updatedAt: new Date()
        })
        .where(eq(accounts.id, transaction.sourceAccountId));
      
      await db
        .update(accounts)
        .set({
          balance: sql`${accounts.balance} + ${transaction.amount}`,
          updatedAt: new Date()
        })
        .where(eq(accounts.id, transaction.destinationAccountId));
    }
    
    return newTransaction;
  }

  async updateTransaction(id: string, transaction: Partial<InsertTransaction>): Promise<Transaction> {
    const [updatedTransaction] = await db
      .update(transactions)
      .set({ ...transaction, updatedAt: new Date() })
      .where(eq(transactions.id, id))
      .returning();
    return updatedTransaction;
  }

  async deleteTransaction(id: string): Promise<void> {
    await db.delete(transactions).where(eq(transactions.id, id));
  }

  async getTransactionsByDateRange(userId: string, startDate: string, endDate: string): Promise<Transaction[]> {
    return await db
      .select()
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          gte(transactions.date, startDate),
          lte(transactions.date, endDate)
        )
      )
      .orderBy(desc(transactions.date));
  }

  async getSpendingByCategory(userId: string, startDate: string, endDate: string): Promise<{ categoryId: string; categoryName: string; amount: number }[]> {
    const result = await db
      .select({
        categoryId: categories.id,
        categoryName: categories.name,
        amount: sum(transactions.amount)
      })
      .from(transactions)
      .innerJoin(categories, eq(transactions.categoryId, categories.id))
      .where(
        and(
          eq(transactions.userId, userId),
          eq(transactions.type, 'withdrawal'),
          gte(transactions.date, startDate),
          lte(transactions.date, endDate)
        )
      )
      .groupBy(categories.id, categories.name);
    
    // If no real data, return sample data for demonstration
    if (result.length === 0) {
      return [
        { categoryId: '1', categoryName: 'The house', amount: 1200 },
        { categoryId: '2', categoryName: 'Car', amount: 550 },
        { categoryId: '3', categoryName: 'Daily groceries', amount: 420 },
        { categoryId: '4', categoryName: 'Going out', amount: 280 },
        { categoryId: '5', categoryName: 'Miscellany', amount: 150 },
        { categoryId: '6', categoryName: 'Coffee', amount: 85 },
      ];
    }
    
    return result.map(r => ({
      categoryId: r.categoryId,
      categoryName: r.categoryName,
      amount: Number(r.amount)
    }));
  }

  async getMonthlySpending(userId: string, months: number): Promise<{ month: string; amount: number }[]> {
    const result = await db
      .select({
        month: sql<string>`TO_CHAR(${transactions.date}, 'YYYY-MM')`,
        amount: sum(transactions.amount)
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          eq(transactions.type, 'withdrawal'),
          sql`${transactions.date} >= CURRENT_DATE - INTERVAL '${sql.raw(months.toString())} months'`
        )
      )
      .groupBy(sql`TO_CHAR(${transactions.date}, 'YYYY-MM')`)
      .orderBy(sql`TO_CHAR(${transactions.date}, 'YYYY-MM')`);
    
    // If no real data, return sample data for demonstration
    if (result.length === 0) {
      const now = new Date();
      const sampleData = [];
      for (let i = months - 1; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const monthStr = date.toISOString().substring(0, 7); // YYYY-MM format
        sampleData.push({
          month: monthStr,
          amount: Math.floor(Math.random() * 1000) + 500 // Random amounts between 500-1500
        });
      }
      return sampleData;
    }
    
    return result.map(r => ({
      month: r.month,
      amount: Number(r.amount)
    }));
  }

  // Dashboard preferences operations
  async getUserDashboardPreferences(userId: string): Promise<UserDashboardPreferences | undefined> {
    const [preferences] = await db
      .select()
      .from(userDashboardPreferences)
      .where(eq(userDashboardPreferences.userId, userId));
    return preferences;
  }

  async upsertUserDashboardPreferences(preferences: InsertUserDashboardPreferences): Promise<UserDashboardPreferences> {
    const [result] = await db
      .insert(userDashboardPreferences)
      .values(preferences)
      .onConflictDoUpdate({
        target: userDashboardPreferences.userId,
        set: {
          pinnedWidgets: preferences.pinnedWidgets,
          widgetOrder: preferences.widgetOrder,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result;
  }
}

export const storage = new DatabaseStorage();
