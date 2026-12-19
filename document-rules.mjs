const yearLabel = /\bacademic\s+(?:year|session)\b/i;
const receiptHeading = /^(?:tuition|admission)\s+fee\s+receipt[.: ]*$/i;
const certificateHeading = /^bona\s*fide\s+certificate[.: ]*$/i;

function lines(text) {
  return text.normalize("NFKC").split(/\r?\n/).map(line => line.trim());
}

export function pdfText(content) {
  return content.items.map(item => (item.str ?? "") + (item.hasEOL ? "\n" : " ")).join("");
}

export function fieldValue(text, pattern) {
  const label = new RegExp("^(?:" + pattern + ")[ \\t]*:[ \\t]*(.+)$", "i");
  const values = new Set(lines(text).map(line => line.match(label)?.[1].trim()).filter(value =>
    value && !/^(?:n\/?a|not available|unknown|none|[-_.]+)$/i.test(value)));
  return values.size === 1 ? [...values][0] : undefined;
}

export function marksheetGrades(text) {
  return [...new Set(lines(text).map(marksheetHeading).filter(Boolean))];
}

export function marksheetHeading(line) {
  return line.normalize("NFKC").trim().match(/^class\s*(10|12)(?:th)?\s+(?:marks?\s*sheet|marks card)\b[.: ]*$/i)?.[1];
}

export function isAdmissionHeading(line) {
  const heading = line.normalize("NFKC").trim();
  return receiptHeading.test(heading) || certificateHeading.test(heading);
}

export function isAcademicYearLine(line) {
  return /^academic\s+(?:year|session)\b/i.test(line.normalize("NFKC").trim());
}

export function admissionType(text) {
  const headings = lines(text);
  const receipt = headings.some(line => receiptHeading.test(line));
  const certificate = headings.some(line => certificateHeading.test(line));
  if (receipt === certificate) return undefined;
  return receipt ? 0 : 1;
}

export function academicYear(text) {
  const entries = lines(text).filter(isAcademicYearLine);
  const years = entries.map(line => {
    const match = line.match(/^academic\s+(?:year|session)\s*:?\s*(20\d{2})\s*[-\u2013/]\s*(20\d{2}|\d{2})$/i);
    if (!match) return undefined;
    const start = Number(match[1]);
    const next = String(start + 1);
    return next.slice(-match[2].length) === match[2] ? match[1] + "-" + next.slice(-2) : undefined;
  });
  const distinct = new Set(years);
  return {
    value: distinct.size === 1 ? years[0] : undefined,
    mentioned: yearLabel.test(text),
  };
}

export function evidencePages(pages, matches, context) {
  const inspected = pages.filter(page => page.number && !page.limited);
  const excerpts = inspected.map(page => ({
    number: page.number,
    image: page.image,
    scanned: page.scanned,
    lines: page.text.split(/\r?\n/).map(line => line.trim()).filter(matches),
  })).filter(page => page.lines.length);
  if (excerpts.length) return { pages: excerpts, matched: true };
  const readableHeading = context && inspected.find(page =>
    page.text.split(/\r?\n/).some(context));
  const first = readableHeading || inspected[0];
  return { pages: first ? [{
    number: first.number,
    image: first.image,
    scanned: first.scanned,
    lines: readableHeading ? first.text.split(/\r?\n/).map(line => line.trim()).filter(context) : [],
  }] : [], matched: false };
}

export function imageDimensions(data, kind) {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  if (kind === "PNG" && data.length >= 24 &&
      new TextDecoder().decode(data.subarray(12, 16)) === "IHDR") {
    return [view.getUint32(16), view.getUint32(20)];
  }
  if (kind !== "JPEG") return undefined;
  let offset = 2;
  while (offset + 3 < data.length && data[offset++] === 255) {
    const marker = data[offset++];
    if (marker === 255) { offset--; continue; }
    if (marker === 218 || marker === 217) break;
    const length = view.getUint16(offset);
    if (length < 2 || offset + length > data.length) break;
    const frameMarkers = [192, 193, 194, 195, 197, 198, 199, 201, 202, 203, 205, 206, 207];
    if (frameMarkers.includes(marker) && length >= 7) {
      return [view.getUint16(offset + 5), view.getUint16(offset + 3)];
    }
    offset += length;
  }
  return undefined;
}
