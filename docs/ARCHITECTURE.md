# Architecture

Application Preflight is a static site. File access starts when someone chooses a document or loads a bundled sample. Extraction, checks and evidence run in the browser. GitHub Pages serves the same static files as the local Node server.

## Runtime boundaries

```mermaid
flowchart TB
    subgraph Host["Static host"]
      Site["HTML, CSS and JavaScript"]
      Assets["PDF worker, OCR worker and English model"]
      Samples["Fictional demo packet"]
    end
    subgraph Client["Browser"]
      Picker["Local file picker"]
      Packet["In-memory packet and revision counters"]
      Inspect["Document checks"]
      PDF["PDF.js worker"]
      OCR["Tesseract worker"]
      Rules["Field rules and consistency checks"]
      Result["Status, excerpts and local previews"]
    end
    Official["Foundation notice and guide"]

    Site --> Packet
    Assets --> PDF
    Assets --> OCR
    Samples --> Packet
    Picker --> Packet
    Packet --> Inspect
    Inspect --> PDF
    Inspect --> OCR
    PDF --> Rules
    OCR --> Rules
    Inspect --> Result
    Rules --> Result
    Result -->|Citation click| Official
```

The host serves the application and its supporting assets. The local server binds to loopback and serves static files. There is no submission endpoint, account or server-side document store. File handles and extracted values remain in browser memory until removal, reset or reload. The OCR worker disables the language-data cache. Evidence previews render the requested page locally when opened.

## Document and evidence flow

```mermaid
flowchart TD
    File["Chosen file"] --> Header["Check format, size and image dimensions"]
    Header -->|Unsupported or too large| Fix["Report the file issue"]
    Header -->|PDF| Text["Read the page text layer"]
    Header -->|Document image| Scan["Decode image to a bounded canvas"]
    Header -->|Photo or signature| Inspect["Visual review"]
    Text -->|Enough native text| Label["Find explicit headings and labeled fields"]
    Text -->|Sparse text| Scan
    Scan --> Worker["English OCR and confidence checks"]
    Worker -->|Reliable lines| Label
    Worker -->|Unclear or unavailable| Review["Keep the field in review"]
    Label --> Rules["Evaluate class, year and available fields"]
    Rules --> Packet["Group matching names across documents"]
    Rules --> Page["Attach source method, exact excerpt and page"]
    Page --> Preview["Render the original page on request"]
```

The checker reports file constraints separately from content. A class result uses a recognizable heading. A year result uses an explicit label and checks that the two years are consecutive. Contradictory values or uncertain OCR stay in review. A missing field in extracted scan text may still be present on the original. Evidence can include a document heading for context, labeled separately from the field being checked.

## Replacement and reset

```mermaid
sequenceDiagram
    actor Reviewer
    participant UI as Packet interface
    participant State as Slot revision
    participant Worker as PDF or OCR worker
    Reviewer->>UI: Choose or replace a document
    UI->>State: Increment revision, clear old result
    UI->>Worker: Inspect selected document
    Reviewer->>UI: Remove, replace or clear the packet
    UI->>State: Increment revision again
    Worker-->>UI: Return earlier result
    UI->>State: Compare result revision with current revision
    State-->>UI: Earlier result is discarded
```

Packet-level sample loading is versioned separately. Removed or replaced files cannot reappear in results because the old revision is no longer current. OCR jobs use a shared queue with deadlines. The browser bounds image dimensions and pages to keep local work manageable.

## Ownership of each module

| Path | Responsibility |
| --- | --- |
| [`packet.mjs`](../packet.mjs) | Slot definitions, citations, file handling, progress, checks, packet consistency and evidence previews |
| [`document-rules.mjs`](../document-rules.mjs) | Parsing known labels and headings, academic-year format, image dimensions, and extracting excerpts |
| [`ocr.mjs`](../ocr.mjs) | Shared OCR worker, reliability threshold, deadlines and stale-job checks |
| [`app.mjs`](../app.mjs) | Original receipt-only demo, loaded when opened |
| [`serve.mjs`](../serve.mjs) | Loopback static serving for local use |
| [`tests/`](../tests) and [`evaluation/`](../evaluation) | Rule regressions and a separate human baseline protocol |
