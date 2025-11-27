import { contextBridge, ipcRenderer } from 'electron';

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
  // Patient operations
  createPatient: (data: any) => ipcRenderer.invoke('create-patient', data),
  getPatients: () => ipcRenderer.invoke('get-patients'),
  getPatient: (id: string) => ipcRenderer.invoke('get-patient', id),
  updatePatient: (id: string, data: any) => ipcRenderer.invoke('update-patient', id, data),
  deletePatient: (id: string) => ipcRenderer.invoke('delete-patient', id),

  // Service operations
  getServices: () => ipcRenderer.invoke('get-services'),
  updateService: (id: string, data: any) => ipcRenderer.invoke('update-service', id, data),
  createService: (data: any) => ipcRenderer.invoke('create-service', data),

  // Care Plan operations
  createCarePlan: (data: any) => ipcRenderer.invoke('create-care-plan', data),
  getCarePlans: () => ipcRenderer.invoke('get-care-plans'),
  getCarePlan: (id: string) => ipcRenderer.invoke('get-care-plan', id),
  deleteCarePlan: (id: string) => ipcRenderer.invoke('delete-care-plan', id),

  // Calculation operations
  calculatePricing: (services: any[]) => ipcRenderer.invoke('calculate-pricing', services),

  // Initialization
  initializeServices: () => ipcRenderer.invoke('initialize-services'),

  // PDF operations
  openPDF: (pdfPath: string) => ipcRenderer.invoke('open-pdf', pdfPath),
  showPDFInFolder: (pdfPath: string) => ipcRenderer.invoke('show-pdf-in-folder', pdfPath),

  // Insurance Contract operations
  getInsuranceContracts: () => ipcRenderer.invoke('get-insurance-contracts'),
  getInsuranceContract: (id: string) => ipcRenderer.invoke('get-insurance-contract', id),
  createInsuranceContract: (data: any) => ipcRenderer.invoke('create-insurance-contract', data),
  updateInsuranceContract: (id: string, data: any) => ipcRenderer.invoke('update-insurance-contract', id, data),
  deleteInsuranceContract: (id: string) => ipcRenderer.invoke('delete-insurance-contract', id),
  calculateInsurancePricing: (data: any) => ipcRenderer.invoke('calculate-insurance-pricing', data),
});

