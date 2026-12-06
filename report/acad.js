// Academic report template — Master's dissertation style, A4, single column.
const {
  Paragraph, TextRun, Table, TableRow, TableCell, ImageRun, BorderStyle,
  WidthType, ShadingType, AlignmentType, Packer, Document, SectionType,
  Header, Footer, PageNumber, NumberFormat, TabStopType, LeaderType, PageBreak,
} = require("docx");
const fs = require("fs");

const FONT = "Times New Roman";
const PAGE = { width: 11906, height: 16838 };                   // A4
const MARGIN = { top: 1440, bottom: 1440, left: 1800, right: 1440 }; // 1in / 1.25in left for binding
const TEXT_W = 11906 - 1800 - 1440;                              // 8666 DXA usable

const SZ_BODY = 24;    // 12pt
const SZ_H1 = 32;      // 16pt
const SZ_H2 = 28;      // 14pt
const SZ_H3 = 24;      // 12pt
const SZ_CAP = 20;     // 10pt
const SZ_TBL = 20;     // 10pt
const LINE = 360;      // 1.5 line spacing

// ---------- paragraphs ----------
function p(content, opts = {}) {
  const children = Array.isArray(content) ? content
    : [new TextRun({ text: content, size: SZ_BODY, font: FONT })];
  return new Paragraph({
    children,
    spacing: { line: LINE, after: opts.after === undefined ? 160 : opts.after },
    alignment: opts.align || AlignmentType.JUSTIFIED,
    indent: opts.indent,
    keepNext: opts.keepNext,
  });
}
function run(text, o = {}) { return new TextRun({ text, size: SZ_BODY, font: FONT, ...o }); }
function bold(t) { return run(t, { bold: true }); }
function ital(t) { return run(t, { italics: true }); }

function bullet(content, level = 0) {
  const children = Array.isArray(content) ? content
    : [new TextRun({ text: content, size: SZ_BODY, font: FONT })];
  return new Paragraph({
    children, bullet: { level },
    spacing: { line: LINE, after: 80 },
    alignment: AlignmentType.JUSTIFIED,
  });
}

// ---------- headings with chapter numbering ----------
let ch = 0, s2 = 0, s3 = 0;
const headings = [];                 // collected for the table of contents
function resetHeadings() { ch = 0; s2 = 0; s3 = 0; headings.length = 0; }

function chapter(text, { unnumbered = false, noBreak = false } = {}) {
  let label;
  if (unnumbered) { label = text; }
  else { ch += 1; s2 = 0; s3 = 0; label = `Chapter ${ch} ${text}`; }
  headings.push({ level: 1, text: label });
  // pageBreakBefore on the heading itself, rather than a separate empty
  // break paragraph, which could be left stranded on a page of its own.
  return [new Paragraph({
    children: [new TextRun({ text: label, size: SZ_H1, bold: true, font: FONT })],
    spacing: { before: 0, after: 240, line: 300 },
    alignment: AlignmentType.LEFT,
    pageBreakBefore: !noBreak,
    keepNext: true,
  })];
}
function h2(text) {
  s2 += 1; s3 = 0;
  const label = `${ch}.${s2} ${text}`;
  headings.push({ level: 2, text: label });
  return new Paragraph({
    children: [new TextRun({ text: label, size: SZ_H2, bold: true, font: FONT })],
    spacing: { before: 280, after: 140, line: 300 },
    keepNext: true,
  });
}
function h3(text) {
  s3 += 1;
  const label = `${ch}.${s2}.${s3} ${text}`;
  headings.push({ level: 3, text: label });
  return new Paragraph({
    children: [new TextRun({ text: label, size: SZ_H3, bold: true, italics: true, font: FONT })],
    spacing: { before: 200, after: 100, line: 300 },
    keepNext: true,
  });
}

// ---------- captions, numbered per chapter ----------
let figN = 0, tblN = 0, figCh = 0, tblCh = 0;
const figures = [], tables = [];
function resetCaptions() { figN = 0; tblN = 0; figCh = 0; tblCh = 0; figures.length = 0; tables.length = 0; }

function tableCaption(text) {
  if (tblCh !== ch) { tblCh = ch; tblN = 0; }
  tblN += 1;
  const label = `Table ${ch}.${tblN}: ${text}`;
  tables.push(label);
  return new Paragraph({
    children: [new TextRun({ text: label, size: SZ_CAP, bold: true, font: FONT })],
    spacing: { before: 200, after: 100, line: 240 },
    keepNext: true,
  });
}
function figCaption(text) {
  if (figCh !== ch) { figCh = ch; figN = 0; }
  figN += 1;
  const label = `Figure ${ch}.${figN}: ${text}`;
  figures.push(label);
  return new Paragraph({
    children: [new TextRun({ text: label, size: SZ_CAP, font: FONT })],
    spacing: { before: 100, after: 200, line: 240 },
    alignment: AlignmentType.CENTER,
  });
}
function figure(path, widthPt, origW, origH) {
  const w = Math.round(widthPt * (96 / 72));
  const h = Math.round(w * (origH / origW));
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 200, after: 60 },
    children: [new ImageRun({
      type: "png", data: fs.readFileSync(path),
      transformation: { width: w, height: h },
    })],
  });
}

// ---------- tables ----------
function cell(text, { header = false, width, align = AlignmentType.LEFT } = {}) {
  return new TableCell({
    width: width ? { size: width, type: WidthType.DXA } : undefined,
    shading: header ? { type: ShadingType.CLEAR, color: "auto", fill: "D9D9D9" } : undefined,
    margins: { top: 40, bottom: 40, left: 80, right: 80 },
    children: [new Paragraph({
      alignment: align, spacing: { after: 0, line: 240 },
      children: [new TextRun({ text: String(text), bold: header, size: SZ_TBL, font: FONT })],
    })],
  });
}
function table(header, rows, colWidths, aligns) {
  const total = colWidths.reduce((a, b) => a + b, 0);
  const al = aligns || colWidths.map((_, i) => (i === 0 ? AlignmentType.LEFT : AlignmentType.CENTER));
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: colWidths,
    rows: [
      new TableRow({
        tableHeader: true,
        children: header.map((t, i) => cell(t, { header: true, width: colWidths[i], align: AlignmentType.CENTER })),
      }),
      ...rows.map((r) => new TableRow({
        children: r.map((t, i) => cell(t, { width: colWidths[i], align: al[i] })),
      })),
    ],
  });
}

// ---------- front-matter helpers ----------
function titleLine(text, size, opts = {}) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: opts.before || 0, after: opts.after === undefined ? 120 : opts.after, line: 300 },
    children: [new TextRun({ text, size, font: FONT, bold: opts.bold, italics: opts.italics })],
  });
}

// A TOC / LOF / LOT line with a dot leader and a right-aligned page number.
function tocLine(text, page, level = 1) {
  const indent = { left: level === 1 ? 0 : level === 2 ? 340 : 680 };
  return new Paragraph({
    indent,
    spacing: { after: level === 1 ? 80 : 40, line: 280 },
    tabStops: [{ type: TabStopType.RIGHT, position: TEXT_W - 100, leader: LeaderType.DOT }],
    children: [
      new TextRun({ text, size: SZ_BODY, font: FONT, bold: level === 1 }),
      new TextRun({ text: `\t${page}`, size: SZ_BODY, font: FONT, bold: level === 1 }),
    ],
  });
}

// ---------- document ----------
function footerRoman() {
  return new Footer({ children: [new Paragraph({
    alignment: AlignmentType.CENTER,
    children: [new TextRun({ children: [PageNumber.CURRENT], size: SZ_BODY, font: FONT })],
  })] });
}
function footerArabic() {
  return new Footer({ children: [new Paragraph({
    alignment: AlignmentType.CENTER,
    children: [new TextRun({ children: [PageNumber.CURRENT], size: SZ_BODY, font: FONT })],
  })] });
}

function buildDoc({ titlePage, frontMatter, bodyChildren }) {
  return new Document({
    styles: { default: { document: { run: { font: FONT, size: SZ_BODY } } } },
    sections: [
      // Title page: no page number
      {
        properties: { page: { size: PAGE, margin: MARGIN } },
        children: titlePage,
      },
      // Front matter: roman numerals, restart at ii
      {
        properties: {
          page: { size: PAGE, margin: MARGIN, pageNumbers: { start: 2, formatType: NumberFormat.LOWER_ROMAN } },
        },
        footers: { default: footerRoman() },
        children: frontMatter,
      },
      // Body: arabic, restart at 1
      {
        properties: {
          page: { size: PAGE, margin: MARGIN, pageNumbers: { start: 1, formatType: NumberFormat.DECIMAL } },
        },
        footers: { default: footerArabic() },
        children: bodyChildren,
      },
    ],
  });
}

module.exports = {
  Paragraph, TextRun, Packer, AlignmentType, PageBreak,
  TEXT_W, SZ_BODY, SZ_CAP,
  p, run, bold, ital, bullet,
  chapter, h2, h3, resetHeadings, headings,
  table, tableCaption, figure, figCaption, resetCaptions, figures, tables,
  titleLine, tocLine, buildDoc,
};
