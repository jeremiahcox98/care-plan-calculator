declare module 'pdfmake' {
  export default class PdfPrinter {
    constructor(fonts: any);
    createPdfKitDocument(docDefinition: any): any;
  }
}

