const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function initServices() {
  try {
    const existingServices = await prisma.service.findMany();
    
    if (existingServices.length === 0) {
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
      console.log('✅ Default services created successfully!');
    } else {
      console.log(`ℹ️  ${existingServices.length} services already exist in the database.`);
    }
    
    const allServices = await prisma.service.findMany();
    console.log('\n📋 Current services:');
    allServices.forEach(service => {
      console.log(`  - ${service.name} ($${service.defaultPrice}) - ${service.covered ? 'Covered' : 'Not Covered'}`);
    });
  } catch (error) {
    console.error('❌ Error initializing services:', error);
  } finally {
    await prisma.$disconnect();
  }
}

initServices();

