/// <reference types="vite/client" />

interface Window {
  electronAPI: {
    createPatient: (data: any) => Promise<any>;
    getPatients: () => Promise<any[]>;
    getPatient: (id: string) => Promise<any>;
    updatePatient: (id: string, data: any) => Promise<any>;
    deletePatient: (id: string) => Promise<any>;
    getServices: () => Promise<any[]>;
    updateService: (id: string, data: any) => Promise<any>;
    createService: (data: any) => Promise<any>;
    createCarePlan: (data: any) => Promise<any>;
    getCarePlans: () => Promise<any[]>;
    getCarePlan: (id: string) => Promise<any>;
    deleteCarePlan: (id: string) => Promise<any>;
    calculatePricing: (services: any[]) => Promise<any>;
    initializeServices: () => Promise<any[]>;
    openPDF: (pdfPath: string) => Promise<{ success: boolean; error?: string }>;
    showPDFInFolder: (pdfPath: string) => Promise<{ success: boolean; error?: string }>;
    getInsuranceContracts: () => Promise<any[]>;
    getInsuranceContract: (id: string) => Promise<any>;
    createInsuranceContract: (data: any) => Promise<any>;
    updateInsuranceContract: (id: string, data: any) => Promise<any>;
    deleteInsuranceContract: (id: string) => Promise<any>;
    calculateInsurancePricing: (data: any) => Promise<any>;
  };
}

