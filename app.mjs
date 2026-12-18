import { getDocument, GlobalWorkerOptions } from "./vendor/pdf.min.mjs";

GlobalWorkerOptions.workerSrc = new URL("./vendor/pdf.worker.min.mjs", import.meta.url).href;

const notice = "https://azimpremjifoundation.org/what-we-do/education/azim-premji-scholarship/applications/";
const proof = "#:~:text=College%20Admission%20Proof";
const sizeRule = "#:~:text=Only%20PDF%2FPNG%2FJPG%20file%20formats";
const labels = { pass: "Pass", fix: "Fix", review: "Review" };
const status = document.querySelector("#status");
const results = document.querySelector("#checks");
const preview = document.querySelector("#preview");
const filename = document.querySelector("#filename");
const buttons = [...document.querySelectorAll("[data-file]")];
let runId = 0;

function addCheck(title, outcome, message, source, anchor) {
  const row = document.createElement("li");
  const heading = document.createElement("strong");
  const badge = document.createElement("span");
  const detail = document.createElement("p");
  const link = document.createElement("a");

  badge.className = "badge " + outcome;
  badge.textContent = labels[outcome];
  heading.append(badge, title);
  detail.textContent = message;
  link.textContent = source;
  link.href = notice + anchor;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  row.append(heading, detail, link);
  results.append(row);
}

async function inspect(file, selected = "") {
  const current = ++runId;
  for (const button of buttons) {
    button.setAttribute("aria-pressed", String(button.dataset.file === selected));
  }
  results.replaceChildren();
  preview.hidden = true;
  filename.textContent = "";
  status.textContent = "Reading receipt…";
  let task;

  try {
    if (typeof file === "string") {
      const response = await fetch("./samples/" + file);
      if (!response.ok) throw new Error("Sample unavailable");
      file = new File([await response.blob()], file, { type: "application/pdf" });
    }

    if (current !== runId) return;
    filename.textContent = file.name;
    const data = new Uint8Array(await file.arrayBuffer());
    if (current !== runId) return;
    const header = new TextDecoder().decode(data.subarray(0, 5));

    if (header !== "%PDF-") {
      addCheck("File format", "fix", "Choose a valid PDF for this demo. The notice also accepts PNG and JPG.", "Official notice · Accepted formats", sizeRule);
      status.textContent = "Fix the file format";
      return;
    }

    const sizeOkay = file.size >= 30000 && file.size <= 500000;
    addCheck("File size", sizeOkay ? "pass" : "fix",
      (file.size / 1000).toFixed(1) + " KB. The published range is 30 to 500 KB.",
      "Official notice · File size", sizeRule);
    if (file.size > 500000) {
      status.textContent = "Replace the oversized file";
      return;
    }

    task = getDocument({
      data,
      isEvalSupported: false,
      useWasm: false,
      standardFontDataUrl: new URL("./vendor/standard_fonts/", import.meta.url).href,
    });
    const pdf = await task.promise;
    const firstPage = await pdf.getPage(1);
    const pageText = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = number === 1 ? firstPage : await pdf.getPage(number);
      const content = await page.getTextContent();
      pageText.push(content.items.map(item => item.str ?? "").join(" "));
    }

    if (current !== runId) return;
    const readable = pageText.every(value => /[a-z]{3}/i.test(value));
    const text = pageText.join("\n");
    const receipt = /\btuition\s+fee\s+receipt\b/i.test(text);
    const yearLabel = /\bacademic\s+year\b/i.test(text);
    const year = text.match(/\bacademic\s+year\s*[:\-]?\s*(20\d{2}\s*[-\u2013/]\s*(?:20\d{2}|\d{2}))(?!\d)/i)?.[1];
    const recognizable = readable && receipt;

    addCheck("Receipt text", recognizable ? "pass" : "review",
      recognizable ? "Found extractable text and a tuition fee receipt heading. Review the original for visual clarity." :
        "This checker could not confirm readable receipt text on every page. Inspect the PDF or obtain a clearer copy.",
      "Official notice · Clear admission proof", proof);

    let yearOutcome = "review";
    let yearMessage = "The academic year could not be checked from extractable receipt text.";
    if (recognizable && year) {
      yearOutcome = "pass";
      yearMessage = "Found academic year " + year + " in the receipt text.";
    } else if (recognizable && !yearLabel && /\bcollege\b/i.test(text) && /\bissue\s+date\b/i.test(text)) {
      yearOutcome = "fix";
      yearMessage = "No academic-year field was found in the extracted receipt text. Ask for a receipt that clearly states it.";
    } else if (recognizable && yearLabel) {
      yearMessage = "The field label is present, but its value could not be verified. Inspect the receipt.";
    }

    addCheck("Academic year", yearOutcome, yearMessage, "Official notice · Required admission-proof fields", proof);
    status.textContent = !sizeOkay || yearOutcome === "fix" ? "Fix required" :
      yearOutcome === "review" ? "Manual review needed" : "Passed the demo checks";

    const canvas = document.createElement("canvas");
    const viewport = firstPage.getViewport({ scale: 1.5 });
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    try {
      await firstPage.render({ canvasContext: canvas.getContext("2d"), viewport }).promise;
      if (current !== runId) return;
      preview.width = canvas.width;
      preview.height = canvas.height;
      preview.getContext("2d").drawImage(canvas, 0, 0);
      preview.hidden = false;
    } catch {
      if (current === runId) filename.textContent += " (preview unavailable)";
    }
  } catch (error) {
    if (current !== runId) return;
    const locked = error.name === "PasswordException";
    addCheck("PDF readability", locked ? "fix" : "review",
      locked ? "This PDF requires a password. Obtain an unlocked copy." : "The PDF could not be opened. Try another copy.",
      "Official notice · Readability and password protection", proof);
    status.textContent = locked ? "Fix required" : "Manual review needed";
  } finally {
    await task?.destroy().catch(() => {});
  }
}

for (const button of buttons) {
  button.addEventListener("click", () => inspect(button.dataset.file, button.dataset.file));
}

document.querySelector("#upload").addEventListener("change", event => {
  const file = event.target.files[0];
  if (file) inspect(file);
  event.target.value = "";
});

inspect("missing-year.pdf", "missing-year.pdf");

