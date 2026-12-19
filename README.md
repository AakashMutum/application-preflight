# Application Preflight

Check the new-application document packet for the 2026 cohort against the [Azim Premji Scholarship notice](https://azimpremjifoundation.org/what-we-do/education/azim-premji-scholarship/applications/) and its [linked English document guide](https://azimpremjifoundation.org/wp-content/uploads/2025/09/Azim-Premji-Scholarship_Document-Guidelines_English.pdf).

## Quick start

Run `node serve.mjs` from this directory with Node.js 20 or newer, then open [the demo](http://127.0.0.1:4173) in a current browser. The server only serves static assets. The browser reads and processes the PDFs locally through PDF.js. No account, package install, or API key is needed. The official source links open the Foundation website when clicked.

## Try the packet

Choose **Run judge demo** to load all seven document slots. The demo includes a wrong-class marksheet, a receipt missing its academic year, and an unreadable bank scan. Choose **Try the corrected receipt** to replay the admission check with the field present.

Select **See document evidence** on a class or academic-year finding to see the extracted line and its page. The page preview opens locally on request. When no reliable OCR line is available, the evidence panel identifies the check that could not be verified. A document heading shown for context is labeled separately from a matching line.

[Judge guide](JUDGES.md) · [Baseline protocol and synthetic packets](evaluation/README.md) · [Accessibility verification](docs/accessibility.md)

The review layout draws on the grouped statuses and clear correction actions in the [GOV.UK task list](https://design-system.service.gov.uk/components/task-list/) and [Primer ActionList](https://primer.style/product/components/action-list/guidelines/).

The document guide adds a signature upload and specifies image formats for photographs and signatures. Each result links to the relevant source. The checker reads file signatures, applies the published size range using decimal KB, and looks for labeled fields in document images and PDFs. It uses the PDF text layer when available, with English OCR for image files and PDF pages with little text. OCR runs in a local worker and uses only bundled assets. The checker can report differing applicant names across readable documents. Inspect the original before correcting names, since initials and OCR errors can account for differences.

For a quick OCR test, load the fictional packet and replace one file:

- `samples/ocr-receipt.pdf` in College admission proof should find academic year 2026-27.
- `samples/ocr-receipt-missing.pdf` in College admission proof should send the academic year to review.
- `samples/ocr-wrong-marksheet.jpg` in Class 10 should flag the Class 12 heading and surface a differing applicant name.
- `samples/unreadable-scan.pdf` in College admission proof should report insufficient reliable text.

The packet checker uses conservative confidence limits for scan text and checks up to 12 pages per PDF, with OCR on at most six pages. Photographs, signatures, stamps, authenticity, statement recency and attestation remain manual checks. The app does not verify eligibility, submit applications, or store document contents between visits.

## Original receipt examples

| Fixture | Expected result |
| --- | --- |
| Missing academic year | Fix required. PDF and receipt text are readable, but no academic-year field was found. |
| Corrected receipt | Passes the demo checks. The checker finds the academic-year value in the PDF text. |
| Unreadable scan | Manual review. The PDF contains a raster image and yields no usable text. |

The original receipt examples use the PDF text layer. Use the packet checker for OCR. All sample documents are fictional.

Run `node --test` to check field parsing, conflicting headings and years, and image-header handling. Use [the judge guide](JUDGES.md) for the browser checks.

PDF.js 6.5.438 is bundled with its license in `vendor`. Its standard fonts carry their accompanying licenses. The packet OCR uses Tesseract.js 6.0.1, Tesseract.js Core 6.0.0, and the English 4.0.0 best integer data package. Their notices are in `vendor/ocr`. The scholarship rules belong to the Foundation. This demo is independent of the Foundation.
