import { detectSlideKind, MAX_SLIDE_BYTES, slideFileError } from '../slideFile';

const bytes = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0));

describe('uploaded slide files', () => {
  it('recognises PDF and PPTX by content, not by name', () => {
    expect(detectSlideKind('Хандық.pdf', bytes('%PDF-1.7'))).toBe('pdf');
    expect(detectSlideKind('document', bytes('\n\n%PDF-1.4'))).toBe('pdf');
    expect(detectSlideKind('Хандық.PPTX', bytes('PK\x03\x04abc'))).toBe('pptx');
    expect(detectSlideKind('content-uri-12', bytes('PK\x03\x04abc'))).toBe('pptx');
  });

  it('refuses other formats with a reason', () => {
    expect(detectSlideKind('a.docx', bytes('PK\x03\x04'))).toBeNull();
    expect(detectSlideKind('fake.pdf', bytes('hello'))).toBeNull();
    expect(slideFileError('old.ppt', 10, null)).toContain('PPTX');
    expect(slideFileError('a.docx', 10, null)).toContain('PDF');
    expect(slideFileError('a.pdf', 0, 'pdf')).toContain('бос');
    expect(slideFileError('a.pdf', MAX_SLIDE_BYTES + 1, 'pdf')).toContain('50 МБ');
    expect(slideFileError('a.pdf', MAX_SLIDE_BYTES, 'pdf')).toBeNull();
  });
});
