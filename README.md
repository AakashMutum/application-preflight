<p align="center">
  <img src="docs/screenshots/banner.png" alt="Application Preflight. Browser-based scholarship document checks with a preview of the judge demo." width="100%">
</p>

<p align="center">
  <a href="https://aakashmutum.github.io/application-preflight/"><b>Open the live demo</b></a>
  &nbsp;·&nbsp; <a href="JUDGES.md">Judge walkthrough</a>
  &nbsp;·&nbsp; <a href="docs/ARCHITECTURE.md">Architecture</a>
  &nbsp;·&nbsp; <a href="evaluation/README.md">Baseline study</a>
</p>

# Application Preflight

A scholarship packet can contain seven files and still have the wrong marksheet, an incomplete receipt, or a scan nobody can read. Application Preflight checks the new-application packet for the Azim Premji Scholarship's 2026 cohort before submission. It runs in the browser and links each result to the Foundation's [application notice](https://azimpremjifoundation.org/what-we-do/education/azim-premji-scholarship/applications/) or [document guide](https://azimpremjifoundation.org/wp-content/uploads/2025/09/Azim-Premji-Scholarship_Document-Guidelines_English.pdf).

## Try it in a minute

1. Open the [live site](https://aakashmutum.github.io/application-preflight/) and choose **Run judge demo**. It loads seven fictional files.
2. Open **See document evidence** under **Class 10 marksheet**. The OCR excerpt shows a Class 12 heading. Open the image to inspect page 1.
3. Open the **College admission proof** evidence. The tuition receipt is missing its academic year. Choose **Try the corrected receipt** and inspect the line that clears the finding.
4. Read the **Bank proof** result. The scan has too little reliable text, so the checker asks for manual review.

![Judge summary with the wrong-class marksheet, missing academic year and unreadable bank scan](docs/screenshots/packet-review.png)

## What it checks

| Feature | What you can do |
| --- | --- |
| **Seven document slots** | Check a photo, signature, Aadhaar front, bank proof, Class 10 and Class 12 marksheets, and admission proof. The bank and admission slots offer the alternatives listed in the guide. |
| **File checks** | Check the detected file type and published 30 to 500 KB size range. Photo and signature slots require an image. PDF, JPEG and PNG are supported where permitted. |
| **Text and scans** | Use a PDF's text layer where available. The browser runs English OCR on raster files and PDF pages with little text. Low-confidence lines go to review. |
| **Packet consistency** | Flag an explicit wrong-class heading, inspect the academic-year field and group documents by their extracted applicant name. Name differences prompt a review of spelling and initials. |
| **Evidence and citations** | Open the exact class or year excerpt with its page number and extraction method. Compare it with a local preview of the original and open the source requirement. |
| **Keyboard and touch** | Move from demo findings to evidence and back, replace the receipt, and clear the packet. [Replay the accessibility checks](docs/accessibility.md). |

<table>
  <tr>
    <td width="50%"><img src="docs/screenshots/marksheet-evidence.png" alt="Class 12 heading extracted by OCR with the original synthetic image open" width="460"></td>
    <td width="50%"><img src="docs/screenshots/receipt-evidence.png" alt="Page 1 of the corrected receipt with the exact academic-year line in the PDF text layer" width="460"></td>
  </tr>
  <tr>
    <td>OCR evidence for the wrong-class finding</td>
    <td>PDF evidence after replacing the receipt</td>
  </tr>
</table>

[See the same review on mobile](docs/screenshots/mobile-review.png). All screenshots use bundled fictional files.

## Why use it before submitting?

| Tool or workflow | What it helps you do |
| --- | --- |
| [Foundation application site](https://azimpremjifoundation.org/what-we-do/education/azim-premji-scholarship/applications/) | Read the official requirements and submit the application. |
| [National Scholarship Portal eligibility checker](https://scholarships.gov.in/scholarshipEligibility/) | Find schemes that match the details you enter. |
| [Adobe Acrobat Compare Files](https://www.adobe.com/acrobat/features/compare-pdfs.html) | See what changed between two versions of a PDF. |
| **Application Preflight** | Inspect a packet for one scholarship, catch supported mismatches across files, and trace a finding back to the exact document line and official requirement. Files are processed locally in the browser. |

The useful difference is the evidence behind a specific next action. A PDF can be readable, the right size and in the right slot, yet contain a Class 12 heading where the packet calls for Class 10. Preflight shows the heading it read, links to the source requirement and lets the applicant replace the file. If OCR cannot verify the heading, the result stays in review. Both outcomes are documented in the [fixture replay](evaluation/VERIFICATION.md). The [human baseline](evaluation/README.md) is ready to measure time and defects caught. Participant results have yet to be collected.

## How a finding is produced

1. **Read the chosen file.** Check its actual format, published size range and, for images, dimensions.
2. **Read the page.** Extract native PDF text when available and use local English OCR for images and sparse PDF pages.
3. **Apply the slot rules.** Check explicit class and year labels and compare extracted applicant names across readable documents. For example, conflicting year values remain in review.
4. **Show the evidence and correction.** The finding carries the extracted line, page number, an optional local preview and the linked requirement. Replacing the file reruns that slot.

## What has been verified

| Check | Evidence |
| --- | --- |
| Document rules | Eight regression tests cover ambiguous labels, conflicting headings and years, image headers, and page evidence. Run `node --test`. [Rule tests](tests/document-rules.test.mjs) |
| Browser flow | Judge demo, evidence previews, receipt correction, and reset verified in Firefox desktop, Firefox at 360 px, and Edge Pixel 7 emulation. [Accessibility verification](docs/accessibility.md) |
| Baseline packets | Two independently generated seven-document packs were replayed in Edge. Packet A's class heading went to review, while Packet B's wrong class was detected. [Fixture verification](evaluation/VERIFICATION.md) |
| Human comparison | The four-person study is ready to run. No participant results have been collected. [Protocol and scoring sheets](evaluation/README.md) |

## Architecture

```mermaid
flowchart LR
    Input["Local documents"] --> Intake["File type and size"]
    Intake --> Extract["PDF text or local OCR worker"]
    Extract --> Rules["Document and packet rules"]
    Rules --> Findings["Pass, Fix or Review"]
    Findings --> Evidence["Exact line and page preview"]
    Findings --> Source["Official requirement link"]
```

The static host delivers the site and OCR assets. The browser reads the selected documents, tracks the packet in memory and builds the results locally. A citation opens the Foundation site only when followed. See the [processing, privacy and replacement maps](docs/ARCHITECTURE.md).

## Run from source

Use Node.js 20 or newer and a current browser.

```sh
git clone https://github.com/AakashMutum/application-preflight.git
cd application-preflight
node --test
node serve.mjs
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). Runtime libraries are bundled. No installation step, account or API key is needed. Set `PREFLIGHT_PORT` to use a different local port.

## Project structure

```text
index.html, style.css    Static entry point and responsive layout
packet.mjs              Packet checks, browser state, evidence and actions
document-rules.mjs      Text rules, image headers and page excerpts
ocr.mjs                 Local OCR worker and timeouts
app.mjs                 Original standalone receipt examples
samples/                Fictional judge-demo and OCR fixtures
docs/                   Architecture, accessibility and screenshots
evaluation/             Independent packets, study protocol and blank scores
tests/                  Document rule regression tests
vendor/                 PDF and OCR runtime assets with their notices
```

## Scope and sources

The checker covers selected requirements for one scholarship cohort. Image authenticity, seal and signature validity, bank statement recency and eligibility require human review. The Foundation's eligibility section and FAQ 2 give different academic sessions. A readable year establishes what the document says. Confirm eligibility with the Foundation before submitting.

OCR is limited to English and six scanned pages per PDF, within a 12-page inspection limit. The checker keeps no packet after reload. The [judge guide](JUDGES.md) documents how to reproduce the supported outcomes and where manual review matters.

The review layout draws on the [GOV.UK task list](https://design-system.service.gov.uk/components/task-list/) and [Primer ActionList](https://primer.style/product/components/action-list/guidelines/). See the [third-party notices](THIRD-PARTY-NOTICES.md) for bundled components.

## Project participation

[Contributing](CONTRIBUTING.md) · [Code of conduct](CODE_OF_CONDUCT.md) · [Security and document handling](SECURITY.md)

## License

Application Preflight code and documentation are available under the [MIT License](LICENSE). Bundled dependencies and related assets retain their own licenses. See the [third-party notices](THIRD-PARTY-NOTICES.md). The scholarship notice and document guide remain the Foundation's materials.
