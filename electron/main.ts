import { app, BrowserWindow, ipcMain, shell } from 'electron';
import path from 'path';
import { setupDatabase } from './db-config';

// Setup database URL BEFORE importing PrismaClient
setupDatabase();

import { PrismaClient } from '@prisma/client';
import { calculateCarePlanPricing } from './calculations';
import { generatePDF } from './pdf-generator';
import { calculateInsurancePricing } from './insurance-calculations';

// Declare global type for prisma
declare global {
  var prisma: PrismaClient | undefined;
}

// Configure Prisma - use singleton pattern to avoid multiple connections
let prismaInstance: PrismaClient;

function getPrismaClient(): PrismaClient {
  if (!prismaInstance) {
    prismaInstance = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    });
    
    // Connect immediately and wait for it
    prismaInstance.$connect()
      .then(() => {
        console.log('✅ Database connected successfully');
      })
      .catch((error) => {
        console.error('❌ Database connection failed:', error);
      });
  }
  return prismaInstance;
}

const prisma = getPrismaClient();

// Ensure connection is ready before handling IPC calls
app.whenReady().then(async () => {
  try {
    await prisma.$connect();
    console.log('✅ Database ready for queries');
    
    // Test the connection with a simple query
    await prisma.$queryRaw`SELECT 1`;
    console.log('✅ Database connection test passed');
  } catch (error) {
    console.error('❌ Failed to connect to database:', error);
  }
});

let mainWindow: BrowserWindow | null = null;

function createWindow() {
  const preloadPath = path.join(__dirname, 'preload.js');
  console.log('Preload path:', preloadPath);
  
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: preloadPath,
      nodeIntegration: false,
      contextIsolation: true,
    },
    // icon: path.join(__dirname, '../assets/icon.png'), // Uncomment when icon is added
  });

  // Load the app
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173');
    mainWindow.webContents.openDevTools();
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Cleanup on app quit
app.on('before-quit', async () => {
  try {
    await prisma.$disconnect();
    console.log('Database disconnected');
  } catch (error) {
    console.error('Error disconnecting database:', error);
  }
});

// IPC Handlers for Database Operations

// Patient operations
ipcMain.handle('create-patient', async (_event, data: any) => {
  return await prisma.patient.create({ data });
});

ipcMain.handle('get-patients', async () => {
  return await prisma.patient.findMany({
    include: { carePlans: true },
    orderBy: { createdAt: 'desc' },
  });
});

ipcMain.handle('get-patient', async (_event, id: string) => {
  return await prisma.patient.findUnique({
    where: { id },
    include: { carePlans: { include: { items: { include: { service: true } } } } },
  });
});

ipcMain.handle('update-patient', async (_event, id: string, data: any) => {
  return await prisma.patient.update({
    where: { id },
    data,
  });
});

ipcMain.handle('delete-patient', async (_event, id: string) => {
  return await prisma.patient.delete({ where: { id } });
});

// Service operations
ipcMain.handle('get-services', async () => {
  return await prisma.service.findMany({
    orderBy: { name: 'asc' },
  });
});

ipcMain.handle('update-service', async (_event, id: string, data: any) => {
  return await prisma.service.update({
    where: { id },
    data,
  });
});

ipcMain.handle('create-service', async (_event, data: any) => {
  return await prisma.service.create({ data });
});

// Insurance Contract operations
ipcMain.handle('get-insurance-contracts', async () => {
  return await prisma.insuranceContract.findMany({
    include: {
      services: {
        include: { service: true },
      },
    },
    orderBy: { name: 'asc' },
  });
});

ipcMain.handle('get-insurance-contract', async (_event, id: string) => {
  return await prisma.insuranceContract.findUnique({
    where: { id },
    include: {
      services: {
        include: { service: true },
      },
    },
  });
});

ipcMain.handle('create-insurance-contract', async (_event, data: any) => {
  const { services, ...contractData } = data;
  
  const contract = await prisma.insuranceContract.create({
    data: {
      ...contractData,
      services: {
        create: services?.map((s: any) => ({
          serviceId: s.serviceId,
          covered: s.covered,
        })) || [],
      },
    },
    include: {
      services: {
        include: { service: true },
      },
    },
  });
  
  return contract;
});

ipcMain.handle('update-insurance-contract', async (_event, id: string, data: any) => {
  const { services, ...contractData } = data;
  
  // Update contract
  await prisma.insuranceContract.update({
    where: { id },
    data: contractData,
  });
  
  // Update services if provided
  if (services) {
    // Delete existing service mappings
    await prisma.insuranceContractService.deleteMany({
      where: { contractId: id },
    });
    
    // Create new service mappings
    if (services.length > 0) {
      await prisma.insuranceContractService.createMany({
        data: services.map((s: any) => ({
          contractId: id,
          serviceId: s.serviceId,
          covered: s.covered,
        })),
      });
    }
  }
  
  return await prisma.insuranceContract.findUnique({
    where: { id },
    include: {
      services: {
        include: { service: true },
      },
    },
  });
});

ipcMain.handle('delete-insurance-contract', async (_event, id: string) => {
  return await prisma.insuranceContract.delete({ where: { id } });
});

// Insurance calculation
ipcMain.handle('calculate-insurance-pricing', async (_event, data: any) => {
  const { services, contract, patientDeductible, patientOOPMax, patientDeductibleMet, patientOOPMaxMet } = data;
  // Convert coveredServiceIds array back to Set
  if (contract.coveredServiceIds) {
    contract.coveredServiceIds = new Set(contract.coveredServiceIds);
  }
  return calculateInsurancePricing(
    services, 
    contract, 
    patientDeductible || 0, 
    patientOOPMax || 0,
    patientDeductibleMet || 0,
    patientOOPMaxMet || 0
  );
});

// Care Plan operations
ipcMain.handle('create-care-plan', async (_event, data: any) => {
  const { patientId, items, insuranceContractId, ...planData } = data;
  
  // Create care plan with items
  const carePlan = await prisma.carePlan.create({
    data: {
      ...planData,
      patientId,
      insuranceContractId: insuranceContractId || null,
      items: {
        create: items.map((item: any) => ({
          serviceId: item.serviceId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          totalPrice: item.totalPrice,
          visitDay: item.visitDay || 1,
        })),
      },
    },
    include: {
      patient: true,
      items: { include: { service: true } },
      insuranceContract: {
        include: {
          services: {
            include: { service: true },
          },
        },
      },
    },
  });

  // Create insurance progress if contract exists
  if (insuranceContractId && planData.deductibleRemaining !== undefined) {
    await prisma.carePlanInsuranceProgress.create({
      data: {
        carePlanId: carePlan.id,
        deductibleRemaining: planData.deductibleRemaining || 0,
        oopRemaining: planData.oopRemaining || 0,
        individualDeductibleMet: planData.individualDeductibleMet,
        familyDeductibleMet: planData.familyDeductibleMet,
        individualOOPMaxMet: planData.individualOOPMaxMet,
        familyOOPMaxMet: planData.familyOOPMaxMet,
      },
    });
  }

  // Generate PDF
  const pdfPath = await generatePDF(carePlan);
  
  // Update care plan with PDF path
  return await prisma.carePlan.update({
    where: { id: carePlan.id },
    data: { pdfPath },
    include: {
      patient: true,
      items: { include: { service: true } },
      insuranceContract: {
        include: {
          services: {
            include: { service: true },
          },
        },
      },
      insuranceProgress: true,
    },
  });
});

ipcMain.handle('get-care-plans', async () => {
  return await prisma.carePlan.findMany({
    include: {
      patient: true,
      items: { include: { service: true } },
      insuranceContract: {
        include: {
          services: {
            include: { service: true },
          },
        },
      },
      insuranceProgress: true,
    },
    orderBy: { createdAt: 'desc' },
  });
});

ipcMain.handle('get-care-plan', async (_event, id: string) => {
  return await prisma.carePlan.findUnique({
    where: { id },
    include: {
      patient: true,
      items: { include: { service: true } },
      insuranceContract: {
        include: {
          services: {
            include: { service: true },
          },
        },
      },
      insuranceProgress: true,
    },
  });
});

ipcMain.handle('delete-care-plan', async (_event, id: string) => {
  return await prisma.carePlan.delete({ where: { id } });
});

// Calculation operations
ipcMain.handle('calculate-pricing', async (_event, services: any[]) => {
  return calculateCarePlanPricing(services);
});

// Initialize default services on first run
ipcMain.handle('initialize-services', async () => {
  try {
    const existingServices = await prisma.service.findMany();
    
    if (existingServices.length === 0) {
      console.log('No services found, creating default services...');
      const defaultServices = [
        { name: 'Chiropractic Adjustment', defaultPrice: 60, covered: true },
        { name: 'Myofascial Release', defaultPrice: 30, covered: true },
        { name: 'Extraspinal Adjustment', defaultPrice: 40, covered: true },
        { name: 'Roller Table', defaultPrice: 20, covered: true },
        { name: 'K-Laser', defaultPrice: 55, covered: false },
        { name: 'Dry Needling', defaultPrice: 55, covered: false },
        { name: 'Cervical Decompression', defaultPrice: 45, covered: false },
        { name: 'Lumbar Decompression', defaultPrice: 90, covered: false },
      ];

      await prisma.service.createMany({ data: defaultServices });
      console.log('Default services created successfully');
      const newServices = await prisma.service.findMany();
      console.log(`Found ${newServices.length} services after creation`);
      return newServices;
    }
    
    console.log(`Found ${existingServices.length} existing services`);
    return existingServices;
  } catch (error) {
    console.error('Error initializing services:', error);
    // Return empty array on error so app doesn't crash
    return [];
  }
});

// PDF operations
ipcMain.handle('open-pdf', async (_event, pdfPath: string) => {
  try {
    await shell.openPath(pdfPath);
    return { success: true };
  } catch (error) {
    console.error('Error opening PDF:', error);
    return { success: false, error: String(error) };
  }
});

ipcMain.handle('show-pdf-in-folder', async (_event, pdfPath: string) => {
  try {
    shell.showItemInFolder(pdfPath);
    return { success: true };
  } catch (error) {
    console.error('Error showing PDF in folder:', error);
    return { success: false, error: String(error) };
  }
});

