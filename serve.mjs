import { createServer } from "node:http";
import { readFile } from "node:fs/promises";

const root = new URL("./", import.meta.url);
const types = { html: "text/html", css: "text/css", mjs: "text/javascript", js: "text/javascript", gz: "application/gzip", wasm: "application/wasm", pdf: "application/pdf", jpg: "image/jpeg", ttf: "font/ttf", pfb: "application/octet-stream" };
const allowed = /^\/(?:index\.html|style\.css|(?:app|packet|ocr|document-rules)\.mjs|samples\/[a-z0-9-]+\.(?:pdf|jpg)|vendor\/(?:pdf(?:\.worker)?\.min\.mjs|standard_fonts\/[A-Za-z0-9.-]+\.(?:ttf|pfb)|ocr\/(?:tesseract\.min\.js|worker\.min\.js|tesseract-core-[a-z-]+\.wasm(?:\.js)?|eng\.traineddata\.gz)))$/;
const port = Number(process.env.PREFLIGHT_PORT || 4173);

createServer(async (request, response) => {
  const parsed = new URL(request.url, "http://localhost");
  const path = parsed.pathname === "/" ? "/index.html" : parsed.pathname;
  if (!allowed.test(path) || !["GET", "HEAD"].includes(request.method)) {
    response.writeHead(404).end();
    return;
  }

  try {
    const body = await readFile(new URL("." + path, root));
    const type = types[path.split(".").at(-1)];
    const headers = { "Content-Type": type, "Content-Length": body.length, "X-Content-Type-Options": "nosniff" };
    if (path === "/vendor/ocr/worker.min.js") {
      headers["Content-Security-Policy"] = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'";
    }
    response.writeHead(200, headers);
    response.end(request.method === "HEAD" ? undefined : body);
  } catch {
    response.writeHead(404).end();
  }
}).listen(port, "127.0.0.1", () => console.log("Open http://127.0.0.1:" + port));

