/** pdf.js ships types only for its unminified entry; the minified build exports the same API. */
declare module 'pdfjs-dist/legacy/build/pdf.min.mjs' {
  export * from 'pdfjs-dist';
}
