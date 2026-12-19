import { getDocument, GlobalWorkerOptions } from "./vendor/pdf.min.mjs";
import { readImageText } from "./ocr.mjs";
import {
  academicYear, admissionType, evidencePages, fieldValue, imageDimensions,
  isAcademicYearLine, isAdmissionHeading, marksheetGrades, marksheetHeading, pdfText,
} from "./document-rules.mjs";

GlobalWorkerOptions.workerSrc = new URL("./vendor/pdf.worker.min.mjs", import.meta.url).href;
const notice = "https://azimpremjifoundation.org/what-we-do/education/azim-premji-scholarship/applications/";
const guide = "https://azimpremjifoundation.org/wp-content/uploads/2025/09/Azim-Premji-Scholarship_Document-Guidelines_English.pdf";
const source = (heading, page) => ({
  notice: heading && notice + "#:~:text=" + encodeURIComponent(heading),
  guide: guide + "#page=" + page,
});

const school = [
  ["Applicant name", "applicant(?:'s)? name|student name|candidate name|name"],
  ["School name", "school(?: name)?"],
  ["Mode of education", "mode of education|mode of study"],
  ["Serial number", "serial (?:number|no\\.?)"],
  ["Roll number", "roll (?:number|no\\.?)"],
  ["Year of passing", "year of passing|passing year"],
];
const admission = [
  ["Applicant name", "applicant(?:'s)? name|student(?: name)?|name"],
  ["College name", "college(?: name)?|institution(?: name)?"],
  ["Degree name", "degree(?: name)?"],
  ["Course name", "course(?: name)?"],
  ["Year of study", "year of study|study year"],
  ["Course start date", "course start date|start date"],
  ["Issue date", "issue date|date of issue"],
  ["Academic year", "academic year|academic session"],
  ["Course type", "course type|programme type"],
];
const bank = [
  ["Account holder’s name", "account holder(?:'s)? name|account name"],
  ["Account number", "account (?:number|no\\.?)"],
  ["IFSC", "ifsc(?: code)?"],
  ["Branch details", "branch(?: name| details)?"],
];

const slots = [
  { id: "photo", title: "Passport photograph", imageOnly: true, source: source("Passport Photograph", 1),
    visual: "Confirm a recent 2 × 2 inch colour photo taken within six months, with a plain background and a clear front-facing view. Check for filters, obstructions, other people, and screenshot or selfie artifacts." },
  { id: "signature", title: "Signature", imageOnly: true, source: source(null, 2),
    visual: "Confirm this is a clear colour scan of the applicant’s signature on plain white paper. The linked document guide lists this upload separately." },
  { id: "aadhaar", title: "Aadhaar front", source: source("AADHAAR Card", 2),
    fields: [["Name", "name|applicant name"], ["Date of birth", "date of birth|dob"], ["Gender", "gender"]],
    visual: "Confirm the original front is clear, in colour, and includes the applicant’s photo. Check for screenshots, photocopies, cropping, or edits." },
  { id: "bank", title: "Bank proof", source: source("Bank Details", 4), fields: bank,
    alternatives: ["Passbook first page", "Bank statement"],
    visual: "Confirm the page is clear, original and unedited, and the account is an active savings account at a scheduled commercial bank. Confirm the permitted transaction limit in the document guide." },
  ...[10, 12].map(grade => ({
    id: "class" + grade, title: "Class " + grade + " marksheet", source: source("Class " + grade + " Marksheet", 2),
    fields: school,
    visual: "Confirm this is the front of the original, clear colour marksheet with the issuer’s seal or signature. Check for protection, screenshots, photocopies, printouts, crops, edits, or replacement documents.",
  })),
  { id: "admission", title: "College admission proof", source: source("College Admission Proof", 3), fields: admission,
    alternatives: ["Tuition fee receipt", "Bonafide certificate"],
    visual: "Confirm the document is on official letterhead and the issuing authority’s seal or signature is clearly visible. Inspect the original for edits, cropping, blur, or photocopy artifacts." },
];

const sampleFiles = {
  photo: "packet-photo.jpg", signature: "packet-signature.jpg", aadhaar: "packet-aadhaar.pdf",
  bank: "unreadable-scan.pdf", class10: "ocr-wrong-marksheet.jpg", class12: "packet-class12.pdf",
  admission: "missing-year.pdf",
};
const labels = { pass: "Pass", fix: "Fix", review: "Review" };
const cards = document.querySelector("#packet-slots");
const summary = document.querySelector("#packet-status");
const matchResults = document.querySelector("#packet-match");
const demoFindings = document.querySelector("#demo-findings");
const sampleButton = document.querySelector("#packet-sample");
const demoIds = ["class10", "admission", "bank"];
const states = new Map();
const receiptDemo = document.querySelector("#receipt-demo");
receiptDemo.addEventListener("toggle", async () => {
  if (!receiptDemo.open) return;
  try {
    await import("./app.mjs");
  } catch {
    document.querySelector("#status").textContent = "The receipt examples could not start. Try refreshing the page.";
  }
}, { once: true });
let packetVersion = 0;
let demoMode = false;
let sampleLoading = false;

function setStatus(message) {
  if (summary.textContent !== message) summary.textContent = message;
}

function updateDemoFindings() {
  demoFindings.hidden = !demoMode;
  if (!demoMode) {
    demoFindings.replaceChildren();
    return;
  }
  for (const id of demoIds) {
    const state = states.get(id);
    const relevant = state.checks?.find(check => check.title === {
      class10: "Marksheet class", admission: "Academic year", bank: "Text recognition",
    }[id]);
    const snapshot = JSON.stringify([state.busy, relevant?.detail, !!relevant?.evidence]);
    const previous = document.querySelector("#judge-finding-" + id);
    if (previous?.dataset.snapshot === snapshot) continue;
    const item = element("li");
    item.id = "judge-finding-" + id;
    item.dataset.snapshot = snapshot;
    const link = element("a", state.slot.title);
    link.href = "#document-" + id;
    item.append(link, element("p", state.busy ? "Checking…" : relevant?.detail ?? "Choose a document to check."));
    if (relevant) item.append(citation(state.slot.source.notice || state.slot.source.guide, "Official requirement", state.slot.title));
    if (relevant?.evidence) {
      const see = element("a", "See document evidence");
      see.className = "demo-evidence-link";
      see.href = "#evidence-" + id;
      see.setAttribute("aria-label", "See document evidence for " + state.slot.title);
      see.addEventListener("click", event => {
        const disclosure = document.querySelector(see.getAttribute("href"));
        if (!disclosure) return;
        event.preventDefault();
        openEvidence(disclosure);
      });
      item.append(see);
    }
    if (id === "admission" && relevant?.outcome === "fix") {
      const replace = element("button", "Try the corrected receipt");
      replace.type = "button";
      replace.addEventListener("click", () => replaceReceipt(replace, state));
      item.append(replace);
    }
    if (previous) {
      const previousLink = document.activeElement;
      const restore = previous.contains(previousLink);
      previous.replaceWith(item);
      if (restore) (item.querySelector(".demo-evidence-link") || link).focus();
    } else {
      demoFindings.append(item);
    }
  }
}

function openEvidence(panel) {
  panel.open = true;
  panel.querySelector("summary").focus();
}

async function sampleFile(name) {
  const response = await fetch("./samples/" + name);
  if (!response.ok) throw new Error("Sample unavailable");
  return new File([await response.blob()], name);
}

async function replaceReceipt(button, state) {
  if (button.getAttribute("aria-disabled") === "true") return;
  const version = ++packetVersion;
  button.setAttribute("aria-disabled", "true");
  setStatus("Loading the corrected receipt…");
  try {
    const file = await sampleFile("corrected.pdf");
    if (version !== packetVersion) return;
    const moveFocus = document.activeElement === button;
    state.file = file;
    state.select.value = "0";
    if (moveFocus) state.card.focus();
    await run(state);
    if (moveFocus && document.activeElement === state.card) {
      const evidence = state.results.querySelector(".finding-evidence");
      if (evidence) openEvidence(evidence);
    }
  } catch {
    if (version === packetVersion) setStatus("The corrected example could not be loaded.");
  } finally {
    button.removeAttribute("aria-disabled");
  }
}

function element(tag, value) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  return node;
}

function citation(url, label, context) {
  const link = element("a", label);
  link.href = url;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  if (context) link.setAttribute("aria-label", label + " for " + context);
  return link;
}

function evidencePanel(state, finding) {
  const panel = element("details");
  panel.className = "finding-evidence";
  panel.id = "evidence-" + state.slot.id;
  const heading = element("summary", "Document evidence for " + state.slot.title);
  panel.append(heading);
  if (finding.note) panel.append(element("p", finding.note));

  for (const page of finding.pages) {
    const section = element("div");
    const location = page.image ? "Image · Page 1" : "Page " + page.number;
    const method = page.scanned ? "OCR" : "PDF text layer";
    section.append(element("strong", location + " · " + method));
    if (!finding.matched && page.lines.length) {
      section.append(element("p", "Document heading for context"));
    }
    for (const line of page.lines) section.append(element("blockquote", line));
    const preview = element("details");
    preview.className = "page-preview";
    preview.append(element("summary", page.image ? "Open original image" : "Open page " + page.number));
    const status = element("p");
    status.setAttribute("role", "status");
    const output = element("div");
    preview.append(status, output);
    const file = state.file;
    const revision = state.revision;
    let attempt = 0;
    preview.addEventListener("toggle", async () => {
      const request = ++attempt;
      output.replaceChildren();
      status.textContent = "";
      if (!preview.open) return;
      status.textContent = "Opening local preview…";
      try {
        const canvas = await renderEvidencePage(file, page);
        if (request !== attempt || revision !== state.revision) return;
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", page.image ? "Original document image" : "Original document page " + page.number);
        output.replaceChildren(canvas);
        status.textContent = "Preview loaded.";
      } catch {
        if (request === attempt && revision === state.revision) status.textContent = "Preview unavailable. Open the original file on your device.";
      }
    });
    section.append(preview);
    panel.append(section);
  }
  if (demoMode && demoIds.includes(state.slot.id)) {
    const back = element("a", "Back to demo findings");
    back.className = "evidence-back";
    back.href = "#judge-finding-" + state.slot.id;
    back.addEventListener("click", event => {
      const link = demoFindings.querySelector(back.getAttribute("href") + " .demo-evidence-link");
      if (!link) return;
      event.preventDefault();
      link.focus();
    });
    panel.append(back);
  }
  return panel;
}

function render(state, checks) {
  state.results.replaceChildren();
  for (const { title, outcome, detail, evidence } of checks) {
    const row = element("li");
    const heading = element("strong");
    const badge = element("span", labels[outcome]);
    badge.className = "badge " + outcome;
    heading.append(badge, title);
    row.append(heading, element("p", detail));
    const context = state.slot.title + ", " + title;
    if (state.slot.source.notice) row.append(citation(state.slot.source.notice, "Official notice", context), " · ");
    row.append(citation(state.slot.source.guide, "Official document guide", context));
    if (evidence) row.append(evidencePanel(state, evidence));
    state.results.append(row);
  }
  state.checks = checks;
  updateSummary();
}

function updateSummary() {
  const all = [...states.values()].flatMap(state => state.checks ?? []);
  const busy = [...states.values()].some(state => state.busy);
  const fixes = all.filter(check => check.outcome === "fix").length;
  const names = [...states.values()].filter(state => state.name);
  const nameGroups = new Map();
  for (const state of names) {
    const normalized = state.name.normalize("NFKC").toLowerCase().replace(/\s+/g, " ").trim();
    if (!nameGroups.has(normalized)) nameGroups.set(normalized, []);
    nameGroups.get(normalized).push(state);
  }
  const mismatch = nameGroups.size > 1;
  const reviews = all.filter(check => check.outcome === "review").length + Number(mismatch);
  const files = [...states.values()].filter(state => state.file).length;
  setStatus(busy ? "Checking packet…" :
    files + " of " + slots.length + " documents selected · " + fixes + " to fix · " + reviews + " to review");
  const row = element("li", mismatch ?
    "Review differing applicant names. Documents listed together have matching extracted spelling. Compare spelling and initials on the originals." :
    names.length >= 2 ? "The extracted names agree across " + names.length + " readable documents. Inspect any remaining documents manually." :
      "Add two readable documents to compare the applicant name.");
  if (mismatch) {
    const groups = element("ol");
    for (const documents of nameGroups.values()) {
      const item = element("li");
      for (const [index, state] of documents.entries()) {
        if (index) item.append(", ");
        const link = element("a", state.slot.title);
        link.href = "#" + state.card.id;
        item.append(link);
      }
      groups.append(item);
    }
    row.append(groups);
  }
  const sources = names.length >= 2 ? names.map(state => state.slot) : slots.filter(slot => slot.fields);
  for (const slot of sources) {
    row.append(element("br"), citation(slot.source.notice || slot.source.guide, "Official requirement · " + slot.title));
  }
  matchResults.replaceChildren(row);
  updateDemoFindings();
}

const result = (title, outcome, detail) => ({ title, outcome, detail });

function fileKind(data) {
  if (new TextDecoder().decode(data.subarray(0, 5)) === "%PDF-") return "PDF";
  if (data[0] === 255 && data[1] === 216 && data[2] === 255) return "JPEG";
  if ([137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => data[index] === byte)) return "PNG";
  return "Unknown";
}

async function recognizeRaster(canvas, isCurrent) {
  try {
    return await readImageText(canvas, isCurrent);
  } catch {
    return { text: "", scanned: true, unavailable: true };
  }
}

function openPdf(data) {
  return getDocument({ data, isEvalSupported: false, enableXfa: false, useWasm: false, maxImageSize: 16000000,
    standardFontDataUrl: new URL("./vendor/standard_fonts/", import.meta.url).href });
}

async function renderPdfPage(page, maximum, maximumScale) {
  const viewport = page.getViewport({ scale: 1 });
  const scaled = page.getViewport({ scale: Math.min(maximumScale, maximum / Math.max(viewport.width, viewport.height)) });
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.ceil(scaled.width));
  canvas.height = Math.max(1, Math.ceil(scaled.height));
  await page.render({ canvasContext: canvas.getContext("2d"), viewport: scaled }).promise;
  return canvas;
}

async function renderEvidencePage(file, page) {
  if (page.image) {
    const image = await createImageBitmap(file);
    try {
      const canvas = document.createElement("canvas");
      const scale = Math.min(1, 1500 / Math.max(image.width, image.height));
      canvas.width = Math.max(1, Math.round(image.width * scale));
      canvas.height = Math.max(1, Math.round(image.height * scale));
      canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas;
    } finally {
      image.close();
    }
  }
  const task = openPdf(new Uint8Array(await file.arrayBuffer()));
  const timer = setTimeout(() => { task.destroy().catch(() => {}); }, 15000);
  try {
    const pdf = await task.promise;
    return await renderPdfPage(await pdf.getPage(page.number), 1500, 2);
  } finally {
    clearTimeout(timer);
    await task.destroy().catch(() => {});
  }
}

async function readPdf(data, isCurrent) {
  const task = openPdf(data);
  let timer;
  try {
    timer = setTimeout(() => { task.destroy().catch(() => {}); }, 120000);
    const pdf = await task.promise;
    const pages = [];
    const pageLimit = Math.min(pdf.numPages, 12);
    let scannedPages = 0;
    for (let index = 1; index <= pageLimit && isCurrent(); index++) {
      const page = await pdf.getPage(index);
      const content = await page.getTextContent();
      const text = pdfText(content);
      if (text.replace(/[^a-z]/gi, "").length >= 24) {
        pages.push({ text, number: index, scanned: false });
        continue;
      }
      if (++scannedPages > 6) {
        pages.push({ text, number: index, scanned: true, limited: true });
        continue;
      }
      const canvas = await renderPdfPage(page, 2400, 3);
      if (isCurrent()) pages.push({ ...await recognizeRaster(canvas, isCurrent), number: index });
    }
    if (pdf.numPages > pageLimit) pages.push({ text: "", limited: true });
    return pages;
  } finally {
    clearTimeout(timer);
    await task.destroy().catch(() => {});
  }
}

function hasField(text, pattern) {
  return Boolean(fieldValue(text, pattern));
}

function findingEvidence(pages, matches, field, context) {
  const evidence = evidencePages(pages, matches, context);
  const scanned = pages.some(page => page.scanned);
  let note = "";
  if (!evidence.matched) {
    note = pages.some(page => page.unavailable) ?
      "OCR was unavailable for part of this document. No " + field + " could be verified." :
      scanned ? "OCR could not verify a " + field + ". The original may still contain it." :
        "No " + field + " was found in the available PDF text. Check the original.";
  } else if (evidence.pages.some(page => page.scanned)) {
    note = "This line came from OCR. Compare it with the original before acting.";
  }
  if (pages.some(page => page.limited)) note += (note ? " " : "") + "The browser could only check part of this document.";
  return { ...evidence, note };
}

function textChecks(slot, pages, alternative, evidence) {
  const text = pages.map(page => page.text).join("\n");
  const scanned = pages.some(page => page.scanned);
  const complete = pages.every(page => !page.limited && /[a-z]{3}/i.test(page.text));
  const checks = [];
  if (scanned || !complete) {
    const detail = pages.some(page => page.limited) ? "The browser scan limit was reached. Inspect the remaining pages." :
      pages.some(page => page.unavailable) ? "Local text recognition could not run for at least one page. Inspect the original." :
        complete ? "Some text was recognized locally. Compare extracted results with the original." :
          "At least one page or image yielded too little reliable text. Inspect it manually.";
    checks.push(result("Text recognition", "review", detail));
  }
  const fields = [...(slot.fields ?? [])];
  if (slot.id === "admission" && alternative === 0) {
    fields.push(["Serial number", "serial (?:number|no\\.?)"], ["Transaction date", "transaction date"]);
  }
  if (slot.id === "admission" && alternative === 1) fields.push(["Course duration", "course duration"]);
  const found = [];
  const unverified = [];
  for (const [name, pattern] of fields) {
    if (name === "Academic year") continue;
    (hasField(text, pattern) ? found : unverified).push(name);
    if (name === "Applicant name" || name === "Name" || name === "Account holder’s name") {
      const value = fieldValue(text, pattern);
      if (value && value.length >= 3 && /^[\p{L}\p{M} .'-]+$/u.test(value)) evidence.name = value;
    }
  }
  if (found.length) checks.push(result("Labeled fields found", "pass", found.join(", ") + ". Verify the values against the original."));
  if (unverified.length) checks.push(result("Fields to inspect", "review", unverified.join(", ") + ". Layouts and field labels vary."));

  if (slot.id === "class10" || slot.id === "class12") {
    const grades = marksheetGrades(text);
    const grade = grades.length === 1 ? grades[0] : undefined;
    const expected = slot.id.slice(5);
    const outcome = !grade ? "review" : grade === expected ? "pass" : "fix";
    const check = result("Marksheet class", outcome, grade ? "Extracted a Class " + grade + " marksheet heading. This slot requires Class " + expected + "." :
      grades.length > 1 ? "Found more than one class heading. Confirm the class on the original marksheet." :
        "Confirm the class on the original marksheet.");
    check.evidence = findingEvidence(pages, marksheetHeading, "class heading");
    checks.push(check);
  }

  if (slot.id === "admission") {
    const matches = admissionType(text) === alternative;
    checks.push(result("Proof type", matches ? "pass" : "review",
      matches ? "Found a heading matching the selected proof type." : "Confirm the document matches the selected receipt or certificate type."));
    const detectedYear = academicYear(text);
    const year = matches ? detectedYear.value : undefined;
    const missing = complete && !scanned && matches && !detectedYear.mentioned &&
      hasField(text, "college(?: name)?") && hasField(text, "issue date|date of issue");
    const check = result("Academic year", year ? "pass" : missing ? "fix" : "review",
      year ? "Found " + year + " in the document text. Confirm it against the original." :
        missing ? "No academic-year field found in the receipt or certificate text. Check the original or request an updated copy." :
          "The academic year could not be confirmed from the extracted text.");
    check.evidence = findingEvidence(pages, isAcademicYearLine, "academic-year line", isAdmissionHeading);
    const values = new Set(check.evidence.matched ? check.evidence.pages.flatMap(page =>
      page.lines.map(line => academicYear(line).value).filter(Boolean)) : []);
    if (values.size > 1) {
      check.evidence.note = ["The extracted lines contain different academic years. Check both values on the original.", check.evidence.note]
        .filter(Boolean).join(" ");
    }
    checks.push(check);
  }

  return checks;
}

async function checkFile(slot, file, alternative, evidence, isCurrent) {
  if (!file) return [result("Document required", "fix", "Choose a file for this slot.")];
  const data = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  const kind = fileKind(data);
  const allowed = ["JPEG", "PNG", ...(slot.imageOnly ? [] : ["PDF"])];
  const formatOkay = allowed.includes(kind);
  const sizeOkay = file.size >= 30000 && file.size <= 500000;
  const checks = [
    result("File format", formatOkay ? "pass" : "fix", (kind === "Unknown" ? "Unrecognized file format" : "Detected " + kind) +
      ". This slot accepts " + allowed.join(", ") + "."),
    result("File size", sizeOkay ? "pass" : "fix", (file.size / 1000).toFixed(1) + " KB. Published range: 30 to 500 KB."),
  ];
  if (!formatOkay || file.size > 500000) return checks;

  if (kind === "PDF") {
    try {
      checks.push(...textChecks(slot, await readPdf(new Uint8Array(await file.arrayBuffer()), isCurrent), alternative, evidence));
    } catch (error) {
      const locked = error.name === "PasswordException";
      const disallowsPassword = ["class10", "class12", "admission"].includes(slot.id);
      checks.push(result("PDF readability", locked && disallowsPassword ? "fix" : "review",
        locked ? "This PDF requires a password. Obtain an accessible copy." : "The PDF could not be read. Try another copy."));
      return checks;
    }
  } else {
    try {
      const dimensions = imageDimensions(new Uint8Array(await file.arrayBuffer()), kind);
      if (!dimensions?.every(value => value > 0) || dimensions[0] * dimensions[1] > 16000000) {
        checks.push(result("Image readability", "review", "The browser could not check the image dimensions safely. Inspect the original or try a smaller copy."));
        return checks;
      }
      const image = await createImageBitmap(file);
      const canvas = document.createElement("canvas");
      if (!slot.imageOnly && isCurrent()) {
        const scale = Math.min(2, 2400 / Math.max(image.width, image.height));
        canvas.width = Math.max(1, Math.round(image.width * scale));
        canvas.height = Math.max(1, Math.round(image.height * scale));
        canvas.getContext("2d").drawImage(image, 0, 0, canvas.width, canvas.height);
      }
      image.close();
      if (slot.imageOnly) checks.push(result("Image readability", "pass", "The image opens in this browser."));
      else if (isCurrent()) checks.push(...textChecks(slot, [{
        ...await recognizeRaster(canvas, isCurrent), number: 1, image: true,
      }], alternative, evidence));
    } catch {
      checks.push(result("Image readability", "fix", "The browser could not open this image. Use another scan or photo."));
      return checks;
    }
  }
  checks.push(result("Visual and original-document review", "review", slot.visual));
  if (slot.id === "bank" && alternative === 0) {
    checks.push(result("Passbook first page", "review", "Confirm this is the first page and the required banking details are legible. Use the statement alternative when the notice calls for it."));
  }
  if (slot.id === "bank" && alternative === 1) {
    checks.push(result("Statement period and attestation", "review", "Confirm the statement covers the last month and is an attested, bank-issued scan."));
  }
  return checks;
}

async function run(state) {
  const revision = ++state.revision;
  state.busy = Boolean(state.file);
  state.filename.textContent = state.file?.name ?? "";
  if (state.remove) state.remove.hidden = !state.file;
  state.results.replaceChildren();
  state.checks = [];
  state.name = "";
  updateSummary();
  let checks;
  const evidence = {};
  try {
    checks = await checkFile(state.slot, state.file, Number(state.select?.value ?? 0), evidence,
      () => revision === state.revision);
  } catch {
    checks = [result("Document review", "review", "The browser could not check this file. Try another copy.")];
  }
  if (revision !== state.revision) return;
  state.busy = false;
  state.name = evidence.name;
  render(state, checks);
}

for (const slot of slots) {
  const card = element("section");
  card.className = "packet-card";
  card.id = "document-" + slot.id;
  card.tabIndex = -1;
  card.dataset.slot = slot.id;
  const input = element("input");
  input.type = "file";
  input.setAttribute("aria-label", "Choose file for " + slot.title);
  input.accept = slot.imageOnly ? ".jpg,.jpeg,.png" : ".pdf,.jpg,.jpeg,.png";
  const upload = element("label", "Choose file ");
  upload.append(input);
  const filename = element("p");
  filename.className = "note file-name";
  const results = element("ul");
  const state = { slot, card, input, filename, results, revision: 0 };
  states.set(slot.id, state);
  card.append(element("h3", slot.title));
  if (slot.alternatives) {
    const select = element("select");
    select.setAttribute("aria-label", slot.title + " type");
    slot.alternatives.forEach((choice, index) => select.add(new Option(choice, index)));
    const type = element("label", "Document type ");
    type.append(select);
    card.append(type);
    state.select = select;
    select.addEventListener("change", () => run(state));
  }
  card.append(upload, filename, results);
  cards.append(card);
  const remove = element("button", "Remove file");
  remove.type = "button";
  remove.hidden = true;
  remove.setAttribute("aria-label", "Remove " + slot.title + " file");
  remove.addEventListener("click", () => {
    packetVersion++;
    state.file = null;
    run(state);
    input.focus();
  });
  state.remove = remove;
  card.insertBefore(remove, results);
  input.addEventListener("change", () => {
    if (!input.files.length) return;
    packetVersion++;
    state.file = input.files[0];
    input.value = "";
    run(state);
  });
  run(state);
}

document.querySelector("#packet-clear").addEventListener("click", () => {
  packetVersion++;
  demoMode = false;
  for (const state of states.values()) {
    state.file = null;
    if (state.select) state.select.value = "0";
    run(state);
  }
});

sampleButton.addEventListener("click", async () => {
  if (sampleLoading) return;
  const version = ++packetVersion;
  sampleLoading = true;
  sampleButton.setAttribute("aria-disabled", "true");
  setStatus("Loading fictional files…");
  try {
    const files = await Promise.all(slots.map(slot => sampleFile(sampleFiles[slot.id])));
    if (version !== packetVersion) return;
    demoMode = true;
    let index = 0;
    const checks = [];
    for (const state of states.values()) {
      state.file = files[index++];
      if (state.select) state.select.value = "0";
      checks.push(run(state));
    }
    await Promise.all(checks);
    if (version === packetVersion && document.activeElement === sampleButton) summary.focus();
  } catch {
    if (version === packetVersion) setStatus("The sample packet could not be loaded. You can still choose your own files.");
  } finally {
    sampleLoading = false;
    sampleButton.removeAttribute("aria-disabled");
  }
});
