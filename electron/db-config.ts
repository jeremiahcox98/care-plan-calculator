import { app } from 'electron';
import path from 'path';
import fs from 'fs';

// Get the database path - use userData directory in production, or prisma folder in development
export function getDatabasePath(): string {
  if (process.env.NODE_ENV === 'development') {
    // In development, use the prisma folder relative to the built electron files
    const dbPath = path.resolve(__dirname, '../prisma/care_plans.db');
    console.log('Database path (dev):', dbPath);
    // Ensure directory exists
    const dbDir = path.dirname(dbPath);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    return dbPath;
  } else {
    // In production, wait for app to be ready or use a fallback
    let userDataPath: string;
    if (app.isReady()) {
      userDataPath = app.getPath('userData');
    } else {
      // Fallback for when app isn't ready yet
      userDataPath = path.join(process.env.HOME || process.env.USERPROFILE || __dirname, '.care-plan-calculator');
    }
    const dbPath = path.join(userDataPath, 'care_plans.db');
    console.log('Database path (prod):', dbPath);
    // Ensure directory exists
    const dbDir = path.dirname(dbPath);
    if (!fs.existsSync(dbDir)) {
      fs.mkdirSync(dbDir, { recursive: true });
    }
    return dbPath;
  }
}

// Set DATABASE_URL before PrismaClient is imported
export function setupDatabase() {
  const databasePath = getDatabasePath();
  // Use absolute path - SQLite doesn't support query parameters in connection string
  const databaseUrl = `file:${databasePath}`;
  process.env.DATABASE_URL = databaseUrl;
  console.log('DATABASE_URL set to:', databaseUrl);
  console.log('Database file exists:', fs.existsSync(databasePath));
  console.log('Database file is readable:', fs.constants.R_OK ? 'yes' : 'no');
  return databaseUrl;
}

