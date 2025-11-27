import { Prisma } from '@prisma/client';
// @ts-ignore - pdfmake doesn't have types
import PdfPrinter from 'pdfmake';
import path from 'path';
import fs from 'fs';
import { app } from 'electron';
import { calculateInsurancePricing } from './insurance-calculations';

type CarePlanWithRelations = Prisma.CarePlanGetPayload<{
  include: {
    patient: true;
    items: { include: { service: true } };
    insuranceContract?: {
      include: {
        services: { include: { service: true } };
      };
    };
  };
}>;

export async function generatePDF(carePlan: CarePlanWithRelations): Promise<string> {
  // Use default fonts - pdfmake will use built-in fonts
  const fonts = {
    Roboto: {
      normal: 'Helvetica',
      bold: 'Helvetica-Bold',
      italics: 'Helvetica-Oblique',
      bolditalics: 'Helvetica-BoldOblique',
    },
  };

  const printer = new PdfPrinter(fonts);

  // Ensure PDFs directory exists
  const pdfsDir = path.join(app.getPath('userData'), 'pdfs');
  if (!fs.existsSync(pdfsDir)) {
    fs.mkdirSync(pdfsDir, { recursive: true });
  }

  const pdfPath = path.join(pdfsDir, `care-plan-${carePlan.id}.pdf`);

  // Calculate insurance pricing if contract exists
  let insuranceCalc: any = null;
  if (carePlan.insuranceContract && carePlan.patient.hasInsurance) {
    const contractServices = (carePlan.insuranceContract as any).services || [];
    const coveredServiceIds = new Set<string>(
      contractServices
        .filter((cs: any) => cs.covered)
        .map((cs: any) => cs.serviceId)
    );

    const services = carePlan.items.map((item) => ({
      serviceId: item.serviceId,
      name: item.service.name,
      unitPrice: item.unitPrice,
      quantity: item.quantity,
      covered: coveredServiceIds.has(item.serviceId),
      visitDay: item.visitDay || 1,
    }));

    const contract = carePlan.insuranceContract as any;
    insuranceCalc = calculateInsurancePricing(
      services,
      {
        id: contract.id,
        name: contract.name,
        perDiemCap: contract.perDiemCap,
        coinsurancePct: contract.coinsurancePct,
        copayAmount: contract.copayAmount,
        deductibleEnabled: contract.deductibleEnabled,
        coveredServiceIds,
      },
      carePlan.patient.individualDeductible || 0,
      carePlan.patient.individualOOPMax || 0
    );
  }

  // Insurance summary
  const contract = carePlan.insuranceContract as any;
  const insuranceSummary = carePlan.patient.hasInsurance && contract
    ? [
        { text: 'Insurance Information:', style: 'subheader', margin: [0, 10, 0, 5] },
        {
          text: [
            { text: 'Insurance Contract: ', bold: true },
            { text: `${contract.name}\n` },
            { text: 'Individual Deductible: ', bold: true },
            { text: `$${carePlan.patient.individualDeductible?.toFixed(2) || 'N/A'}\n` },
            { text: 'Family Deductible: ', bold: true },
            { text: `$${carePlan.patient.familyDeductible?.toFixed(2) || 'N/A'}\n` },
            { text: 'Individual OOP Max: ', bold: true },
            { text: `$${carePlan.patient.individualOOPMax?.toFixed(2) || 'N/A'}\n` },
            { text: 'Family OOP Max: ', bold: true },
            { text: `$${carePlan.patient.familyOOPMax?.toFixed(2) || 'N/A'}` },
          ],
          margin: [0, 0, 0, 10],
        },
      ]
    : carePlan.patient.hasInsurance
    ? [{ text: 'No Insurance Contract Selected', style: 'subheader', margin: [0, 10, 0, 10] }]
    : [{ text: 'No Insurance', style: 'subheader', margin: [0, 10, 0, 10] }];

  // Services table
  const servicesTable = {
    table: {
      widths: ['*', 80, 80, 100],
      body: [
        [
          { text: 'Service', style: 'tableHeader', bold: true },
          { text: 'Quantity', style: 'tableHeader', bold: true },
          { text: 'Unit Price', style: 'tableHeader', bold: true },
          { text: 'Total', style: 'tableHeader', bold: true },
        ],
        ...carePlan.items.map((item: any) => [
          item.service.name,
          item.quantity.toString(),
          `$${item.unitPrice.toFixed(2)}`,
          `$${item.totalPrice.toFixed(2)}`,
        ]),
      ],
    },
    layout: 'lightHorizontalLines',
    margin: [0, 0, 0, 15],
  };

  const docDefinition: any = {
    content: [
      // Header
      {
        text: 'CARE PLAN',
        style: 'header',
        alignment: 'center',
        margin: [0, 0, 0, 20],
      },
      {
        text: 'Clinic Name',
        style: 'subheader',
        alignment: 'center',
        margin: [0, 0, 0, 5],
      },
      {
        text: '123 Main Street, City, State 12345 | Phone: (555) 123-4567',
        style: 'contact',
        alignment: 'center',
        margin: [0, 0, 0, 30],
      },
      // Patient Information
      {
        text: 'Patient Information',
        style: 'sectionHeader',
        margin: [0, 0, 0, 10],
      },
      {
        text: [
          { text: 'Name: ', bold: true },
          { text: carePlan.patient.name },
        ],
        margin: [0, 0, 0, 5],
      },
      ...insuranceSummary,
      // Services
      {
        text: 'Services',
        style: 'sectionHeader',
        margin: [0, 20, 0, 10],
      },
      servicesTable,
      // Financial Transparency (if insurance calculation exists)
      ...(insuranceCalc
        ? [
            {
              text: 'Financial Transparency',
              style: 'sectionHeader',
              margin: [0, 20, 0, 10],
            },
            {
              table: {
                widths: ['*', 120],
                body: [
                  [
                    { text: 'Covered Service Total', style: 'tableHeader' },
                    { text: `$${insuranceCalc.coveredServiceTotal.toFixed(2)}`, alignment: 'right' },
                  ],
                  [
                    { text: 'Uncovered Service Total', style: 'tableHeader' },
                    { text: `$${insuranceCalc.uncoveredServiceTotal.toFixed(2)}`, alignment: 'right' },
                  ],
                  [
                    { text: 'Deductible Used in Plan', style: 'tableHeader' },
                    { text: `$${insuranceCalc.deductibleUsedInPlan.toFixed(2)}`, alignment: 'right' },
                  ],
                  [
                    { text: 'Coinsurance Paid', style: 'tableHeader' },
                    { text: `$${insuranceCalc.coinsurancePaid.toFixed(2)}`, alignment: 'right' },
                  ],
                  [
                    { text: 'Copays Paid', style: 'tableHeader' },
                    { text: `$${insuranceCalc.copaysPaid.toFixed(2)}`, alignment: 'right' },
                  ],
                  [
                    { text: 'Insurance Paid', style: 'tableHeader' },
                    { text: `$${insuranceCalc.insurancePaid.toFixed(2)}`, alignment: 'right', color: '#27ae60' },
                  ],
                  [
                    { text: 'Patient Total Responsibility', style: 'tableHeader', bold: true },
                    { text: `$${insuranceCalc.patientTotalResponsibility.toFixed(2)}`, alignment: 'right', bold: true },
                  ],
                ],
              },
              layout: 'lightHorizontalLines',
              margin: [0, 0, 0, 15],
            },
          ]
        : []),
      // Pricing Summary
      {
        text: 'Payment Options',
        style: 'sectionHeader',
        margin: [0, 20, 0, 10],
      },
      {
        text: [
          { text: 'Monthly Payment (3 months): ', bold: true },
          { text: `$${carePlan.monthlyPayment.toFixed(2)}\n` },
          { text: 'One-Time Payment: ', bold: true },
          { text: `$${carePlan.oneTimePayment.toFixed(2)}` },
        ],
        margin: [0, 0, 0, 20],
      },
      {
        text: `Generated on: ${new Date(carePlan.createdAt).toLocaleDateString()}`,
        style: 'footer',
        alignment: 'right',
        margin: [0, 20, 0, 0],
      },
    ],
    styles: {
      header: {
        fontSize: 24,
        bold: true,
      },
      subheader: {
        fontSize: 16,
        bold: true,
      },
      sectionHeader: {
        fontSize: 14,
        bold: true,
        color: '#333333',
      },
      contact: {
        fontSize: 10,
        color: '#666666',
      },
      footer: {
        fontSize: 9,
        color: '#999999',
      },
      tableHeader: {
        fontSize: 10,
        bold: true,
        fillColor: '#f0f0f0',
      },
    },
    defaultStyle: {
      font: 'Roboto',
      fontSize: 11,
    },
  };

  const pdfDoc = printer.createPdfKitDocument(docDefinition);
  pdfDoc.pipe(fs.createWriteStream(pdfPath));
  pdfDoc.end();

  return new Promise((resolve, reject) => {
    pdfDoc.on('end', () => resolve(pdfPath));
    pdfDoc.on('error', reject);
  });
}

