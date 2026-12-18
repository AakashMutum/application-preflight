const assets = new URL("./vendor/ocr/", import.meta.url);
const minimumConfidence = 80;
let worker;
let queue = Promise.resolve();

async function getWorker() {
  if (!worker) {
    worker = await globalThis.Tesseract.createWorker("eng", 1, {
      workerPath: new URL("worker.min.js", assets).href,
      corePath: new URL("tesseract-core-lstm.wasm.js", assets).href,
      langPath: assets.href,
      workerBlobURL: false,
      cacheMethod: "none",
    });
  }
  return worker;
}

async function recognize(canvas) {
  const engine = await getWorker();
  const { data } = await engine.recognize(canvas, {}, { text: true, blocks: true });
  const lines = (data.blocks ?? []).flatMap(block =>
    block.paragraphs.flatMap(paragraph => paragraph.lines));
  const reliable = data.confidence >= minimumConfidence && lines.length > 0;
  const clearLines = reliable ? lines.filter(line =>
    line.words.length && line.words.every(word => word.confidence >= minimumConfidence)) : [];
  return { text: clearLines.map(line => line.text.trim()).join("\n"), scanned: true };
}

export function readImageText(canvas) {
  const job = queue.then(() => recognize(canvas));
  queue = job.catch(() => {});
  return job;
}

