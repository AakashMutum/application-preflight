const assets = new URL("./vendor/ocr/", import.meta.url);
const minimumConfidence = 80;
let worker;
let queue = Promise.resolve();
let initUnavailable = false;

async function withDeadline(operation, milliseconds) {
  let timer;
  try {
    return await Promise.race([
      operation,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error("Local OCR timed out")), milliseconds);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

async function getWorker() {
  if (!worker) {
    if (initUnavailable) throw new Error("Local OCR unavailable");
    const startup = globalThis.Tesseract.createWorker("eng", 1, {
      workerPath: new URL("worker.min.js", assets).href,
      corePath: new URL("tesseract-core-lstm.wasm.js", assets).href,
      langPath: assets.href,
      workerBlobURL: false,
      cacheMethod: "none",
    });
    try {
      worker = await withDeadline(startup, 30000);
    } catch (error) {
      initUnavailable = true;
      startup.then(engine => engine.terminate()).catch(() => {});
      throw error;
    }
  }
  return worker;
}

async function recognize(canvas) {
  const engine = await getWorker();
  let data;
  try {
    ({ data } = await withDeadline(engine.recognize(canvas, {}, { text: true, blocks: true }), 20000));
  } catch (error) {
    worker = undefined;
    await engine.terminate().catch(() => {});
    throw error;
  }
  const lines = (data.blocks ?? []).flatMap(block =>
    block.paragraphs.flatMap(paragraph => paragraph.lines));
  const reliable = data.confidence >= minimumConfidence && lines.length > 0;
  const clearLines = reliable ? lines.filter(line =>
    line.words.length && line.words.every(word => word.confidence >= minimumConfidence)) : [];
  return { text: clearLines.map(line => line.text.trim()).join("\n"), scanned: true };
}

export function readImageText(canvas, isCurrent) {
  const job = queue.then(() => isCurrent() ? recognize(canvas) : { text: "", scanned: true });
  queue = job.catch(() => {});
  return job;
}

