// The only script on resume.html. The browser's print dialog saves a PDF.
document
  .getElementById('printResume')
  ?.addEventListener('click', () => window.print());
