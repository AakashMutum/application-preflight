# Judge guide

Application Preflight checks documents for the Azim Premji Scholarship before an applicant uploads them. A packet can contain seven files and still need work.

## Reproduce the demo

1. Open the site and select **Run judge demo**. Wait for **7 of 7 documents selected**.
2. Under **Class 10 marksheet**, select **See document evidence**. The OCR excerpt shows the Class 12 heading on page 1. Open the original image to inspect it. The tool also prompts you to review a differing name across documents.
3. Under **College admission proof**, open the evidence. The original receipt has no academic-year line. The heading is shown for context. Follow **Official notice** to the admission-proof requirements.
4. Select **Try the corrected receipt** and reopen its evidence. The academic-year check now quotes the line on page 1. The other findings still apply.
5. Open **Bank proof**. The scan yields too little reliable text. The tool asks for a human review.

To run from source, use Node.js 20 or newer and run `node serve.mjs`. Open [the local site](http://127.0.0.1:4173). No package install or API key is needed.

Run `node --test` to replay the document-rule regression tests. The tests cover ambiguous names and headings, malformed or conflicting years, and image dimensions.

## What to inspect

| Claim | Evidence |
| --- | --- |
| Scans are processed in the browser | In a fresh tab, open DevTools Network and run the demo. Document processing uses local assets. The linked Foundation page opens when you follow a citation. |
| OCR can find a supported field in an image-only PDF | Select `samples/ocr-receipt.pdf` as tuition fee receipt. Expect the academic year 2026-27 and a reminder to inspect the original. |
| Uncertainty remains visible | Use `samples/ocr-receipt-missing.pdf` for admission proof. The academic year goes to review because OCR can miss visible text. |
| The demo is reproducible | The bundled sample files are synthetic. The [evaluation protocol](evaluation/README.md) gives two packs, a score sheet, and the facilitator key. |
| Findings refer to the program rules | Each check links to the [official application notice](https://azimpremjifoundation.org/what-we-do/education/azim-premji-scholarship/applications/) or its [document guide](https://azimpremjifoundation.org/wp-content/uploads/2025/09/Azim-Premji-Scholarship_Document-Guidelines_English.pdf). |

## Scope

The checker supports the new-application packet for one scholarship. It can verify file properties and select text signals from supported layouts. Visual quality, authenticity, seals, and eligibility need human review. English OCR is confidence-gated and bounded to six scanned pages per PDF. The official page gives different academic sessions in its eligibility section and FAQ 2. The tool checks whether a readable academic year is printed and leaves eligibility to the Foundation. The baseline protocol is ready to run. Participant results have not been collected.
