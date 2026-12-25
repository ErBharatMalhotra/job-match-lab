import { pdfPageText } from './pdf-layout.js';

export async function readPdfPages(loadingTask) {
  try {
    const document = await loadingTask.promise;
    if (document.numPages > 30) throw new Error('Please use a resume with 30 pages or fewer.');
    const pages = [];
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber++) {
      const page = await document.getPage(pageNumber);
      const content = await page.getTextContent();
      pages.push(pdfPageText(content.items, page.getViewport({ scale: 1 }).width));
    }
    const text = pages.join('\n').trim();
    if (!text) throw new Error('This PDF has no selectable text. Paste the text instead.');
    return text;
  } finally {
    await loadingTask.destroy();
  }
}

export async function readResume(file) {
  if (!file) throw new Error('Choose a file first.');
  if (file.size > 10 * 1024 * 1024) throw new Error('Please use a file smaller than 10 MB.');
  const extension = file.name.split('.').pop().toLowerCase();
  if (extension === 'txt') return file.text();
  if (extension === 'docx') {
    const mammoth = await import('mammoth/mammoth.browser.js');
    const result = await (mammoth.default || mammoth).extractRawText({ arrayBuffer: await file.arrayBuffer() });
    return result.value;
  }
  if (extension === 'pdf') {
    const pdf = await import('pdfjs-dist');
    const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
    pdf.GlobalWorkerOptions.workerSrc = worker.default;
    const loadingTask = pdf.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false });
    return readPdfPages(loadingTask);
  }
  throw new Error('Choose a PDF, DOCX or TXT file.');
}
