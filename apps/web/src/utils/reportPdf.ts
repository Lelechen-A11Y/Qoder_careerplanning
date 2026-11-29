export async function exportElementToPdf(element: HTMLElement, filename: string): Promise<void> {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas'), import('jspdf')]);
  const canvas = await html2canvas(element, { backgroundColor: '#ffffff', scale: Math.min(window.devicePixelRatio || 1, 2), useCORS: true, logging: false });
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const margin = 10;
  const pageWidth = 210;
  const pageHeight = 297;
  const imageWidth = pageWidth - margin * 2;
  const pixelsPerPage = canvas.width * (pageHeight - margin * 2) / imageWidth;
  let pageIndex = 0;
  for (let top = 0; top < canvas.height; top += pixelsPerPage) {
    if (pageIndex > 0) pdf.addPage();
    const sliceHeight = Math.min(pixelsPerPage, canvas.height - top);
    const slice = document.createElement('canvas');
    slice.width = canvas.width;
    slice.height = Math.ceil(sliceHeight);
    slice.getContext('2d')?.drawImage(canvas, 0, top, canvas.width, sliceHeight, 0, 0, canvas.width, sliceHeight);
    pdf.addImage(slice.toDataURL('image/jpeg', 0.92), 'JPEG', margin, margin, imageWidth, slice.height * imageWidth / canvas.width);
    pageIndex += 1;
  }
  pdf.save(filename);
}
