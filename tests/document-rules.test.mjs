import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  academicYear, admissionType, evidencePages, fieldValue, imageDimensions,
  isAcademicYearLine, isAdmissionHeading, marksheetGrades, marksheetHeading,
} from "../document-rules.mjs";

test("use one labeled field and treat blanks or conflicting values as unknown", () => {
  assert.equal(fieldValue("Name: Mira Sample\n", "name"), "Mira Sample");
  assert.equal(fieldValue("Name: Mira Sample\nName: Tara Example", "name"), undefined);
  assert.equal(fieldValue("Name: N/A", "name"), undefined);
  assert.equal(fieldValue("School name: Example School", "name"), undefined);
});

test("distinguish a marksheet heading from an instruction or conflicting headings", () => {
  assert.deepEqual(marksheetGrades("Bring the Class 12 Marksheet"), []);
  assert.deepEqual(marksheetGrades("Class 12 Marksheet\nCLASS 12 MARKSHEET"), ["12"]);
  assert.deepEqual(marksheetGrades("Class 10 Marksheet\nClass 12 Marks Card"), ["10", "12"]);
});

test("admission proof type requires an unambiguous heading", () => {
  assert.equal(admissionType("Tuition Fee Receipt"), 0);
  assert.equal(admissionType("Bona Fide Certificate"), 1);
  assert.equal(admissionType("Required: Tuition Fee Receipt"), undefined);
  assert.equal(admissionType("Tuition Fee Receipt\nBona Fide Certificate"), undefined);
});

test("reject contradictory, mislabeled, and malformed academic years", () => {
  assert.deepEqual(academicYear("Year of study: 1"), { value: undefined, mentioned: false });
  assert.equal(academicYear("Academic year: 2026-27").value, "2026-27");
  assert.equal(academicYear("Academic year: 2026-2027\nAcademic session: 2026/27").value, "2026-27");
  assert.equal(academicYear("Academic year: 2026-26").value, undefined);
  assert.equal(academicYear("Academic year: 2026-27\nAcademic year: 2025-26").value, undefined);
  assert.equal(academicYear("Academic year: 2026-27\nAcademic year: unknown").value, undefined);
  assert.equal(academicYear("Academic year: 2026-2727").value, undefined);
});

test("inspect decoded dimensions from image headers and handle short headers", () => {
  const jpeg = readFileSync(new URL("../samples/ocr-wrong-marksheet.jpg", import.meta.url));
  assert.deepEqual(imageDimensions(jpeg, "JPEG"), [1100, 800]);
  assert.equal(imageDimensions(Uint8Array.of(255, 216, 255), "JPEG"), undefined);
  const png = new Uint8Array(24);
  png.set([73, 72, 68, 82], 12);
  const view = new DataView(png.buffer);
  view.setUint32(16, 4001);
  view.setUint32(20, 4001);
  assert.deepEqual(imageDimensions(png, "PNG"), [4001, 4001]);
});

test("retain exact excerpts, page numbers, and extraction method", () => {
  const pages = [
    { text: "Identity details", number: 1 },
    { text: "CLASS 12 Marksheet\nRoll number: 412", number: 2, scanned: true },
    { text: "Class 10 Marks Card", number: 3, limited: true },
  ];
  assert.deepEqual(evidencePages(pages, marksheetHeading), {
    matched: true,
    pages: [{ number: 2, image: undefined, scanned: true, lines: ["CLASS 12 Marksheet"] }],
  });
});

test("show an admission heading as context without treating it as an academic year", () => {
  const pages = [{ text: "Tuition Fee Receipt\nPrevious academic term 2025-26", number: 1 }];
  assert.deepEqual(evidencePages(pages, isAcademicYearLine, isAdmissionHeading), {
    matched: false,
    pages: [{ number: 1, image: undefined, scanned: undefined, lines: ["Tuition Fee Receipt"] }],
  });
  const unreadable = evidencePages([{ text: "", number: 1, scanned: true }], isAcademicYearLine);
  assert.equal(unreadable.matched, false);
  assert.deepEqual(unreadable.pages[0].lines, []);
});

test("keep contradictory academic-year lines on their real pages", () => {
  const evidence = evidencePages([
    { text: "Academic year: 2025–26", number: 1 },
    { text: "Academic session: 2026-27", number: 2, scanned: true },
  ], isAcademicYearLine);
  assert.deepEqual(evidence.pages.map(page => [page.number, page.lines[0]]), [
    [1, "Academic year: 2025–26"],
    [2, "Academic session: 2026-27"],
  ]);
});
