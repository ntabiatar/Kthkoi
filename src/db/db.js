// src/db/db.js
import Dexie from 'dexie';

class KhoibanDatabase extends Dexie {
 constructor() {
   super('KhoibanTradeHubDB');

   // Schema version 1
   this.version(1).stores({
     accounts: 'id, name, broker, phase, createdAt',
     trades: 'id, accountId, date, symbol, direction, setup, strategy, status, createdAt',
     images: 'id',
     pendingTrades: 'id, accountId, createdAt',
     settings: 'id'
   });

   // Define table accessors for type inference and convenience
   this.accounts = this.table('accounts');
   this.trades = this.table('trades');
   this.images = this.table('images');
   this.pendingTrades = this.table('pendingTrades');
   this.settings = this.table('settings');
 }
}

export const db = new KhoibanDatabase();

// Initialize default data if database is empty
export async function initDefaultData() {
 try {
   const accountCount = await db.accounts.count();
   const settingsExist = await db.settings.get('app');

   // Create default settings if none exist
   if (!settingsExist) {
     await db.settings.add({
       id: 'app',
       lastActiveAccount: null,
       theme: 'dark',
       defaultRiskPercent: 1,
       defaultCommission: 0,
       currency: 'USD',
       createdAt: Date.now()
     });
   }

   // Create a demo account if no accounts exist
   if (accountCount === 0) {
     const demoAccountId = crypto.randomUUID();
     const now = Date.now();

     await db.accounts.add({
       id: demoAccountId,
       createdAt: now,
       updatedAt: now,
       name: 'Demo Prop Account',
       broker: 'FTMO',
       initialCapital: 100000,
       currentEquity: 100000,
       phase: 'Evaluation',
       profitTarget: 10,
       maxDailyLoss: 5,
       maxTotalLoss: 10,
       minTradingDays: 4,
       consistencyRuleCap: 30,
       dailyLossLimit: 5000,
       maxDrawdownPercent: 10
     });

     // Update settings to point to demo account
     await db.settings.update('app', { lastActiveAccount: demoAccountId });
   }
 } catch (err) {
   console.error('[DB] Failed to initialize default data:', err);
   throw err;
 }
}

// Helper to clear all data (useful for resets)
export async function clearAllData() {
 await db.accounts.clear();
 await db.trades.clear();
 await db.images.clear();
 await db.pendingTrades.clear();
 await db.settings.clear();
}

// Helper to get database stats
export async function getDatabaseStats() {
 const [accountCount, tradeCount, imageCount, pendingCount] = await Promise.all([
   db.accounts.count(),
   db.trades.count(),
   db.images.count(),
   db.pendingTrades.count()
 ]);

 return {
   accounts: accountCount,
   trades: tradeCount,
   images: imageCount,
   pendingTrades: pendingCount
 };
}
