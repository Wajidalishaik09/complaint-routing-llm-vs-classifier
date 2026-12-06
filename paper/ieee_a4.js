// IEEE conference template helper — matches the official A4 Word template exactly.
// Specs extracted from conference-template-a4.docx (styles.xml + sectPr).
const {
  Paragraph, TextRun, Table, TableRow, TableCell, ImageRun, BorderStyle,
  WidthType, ShadingType, AlignmentType, Packer, Document, SectionType,
} = require("docx");
const fs = require("fs");

const FONT = "Times New Roman";

// --- Page geometry, A4 (DXA = pt * 20) ---
const PAGE = { width: 11906, height: 16838 };           // 595.30pt x 841.90pt
const TITLE_MARGIN = { top: 540, right: 893, bottom: 1440, left: 893 };
const BODY_MARGIN  = { top: 1080, right: 907, bottom: 1440, left: 907 };
const COL_SPACE = 360;                                   // 18pt gutter

// Usable column width for 2-col body, in DXA:
// 11906 - 907 - 907 - 360 = 9732 ; /2 = 4866
const COL_WIDTH = 4866;

// --- Sizes in half-points ---
const SZ_TITLE = 48;   // 24pt
const SZ_AUTHOR = 22;  // 11pt
const SZ_BODY = 20;    // 10pt
const SZ_SMALL = 18;   // 9pt  (abstract, keywords)
const SZ_TINY = 16;    // 8pt  (references, captions, table text)

function styles() {
  return {
    default: {
      document: { run: { font: FONT, size: SZ_BODY } },
    },
    paragraphStyles: [
      {
        // Heading 1: SMALL CAPS, not bold, centered, numbered I. II. III.
        id: "IEEEH1", name: "IEEE H1", basedOn: "Normal", next: "Normal",
        run: { font: FONT, size: SZ_BODY, smallCaps: true },
        paragraph: {
          spacing: { before: 160, after: 80 },           // 8pt / 4pt
          alignment: AlignmentType.CENTER, keepNext: true,
        },
      },
      {
        // Heading 2: italic, left-aligned, numbered A. B. C.
        id: "IEEEH2", name: "IEEE H2", basedOn: "Normal", next: "Normal",
        run: { font: FONT, size: SZ_BODY, italics: true },
        paragraph: {
          spacing: { before: 120, after: 60 },           // 6pt / 3pt
          alignment: AlignmentType.LEFT, keepNext: true,
        },
      },
      {
        // Heading 3: italic, justified, first-line indent, numbered 1) 2)
        id: "IEEEH3", name: "IEEE H3", basedOn: "Normal", next: "Normal",
        run: { font: FONT, size: SZ_BODY, italics: true },
        paragraph: {
          spacing: { before: 80, after: 40 },
          indent: { firstLine: 288 },                    // 14.4pt
          alignment: AlignmentType.JUSTIFIED, keepNext: true,
        },
      },
    ],
  };
}

// ---------- Front matter ----------
function title(text) {
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 120 },                             // 6pt
    children: [new TextRun({ text, size: SZ_TITLE, font: FONT })],
  });
}

// Author block: 11pt centered; affiliation lines italic per the template.
function authorBlock(lines) {
  return lines.map((t, i) => new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: i === 0 ? 360 : 0, after: i === lines.length - 1 ? 240 : 40 },
    children: [new TextRun({ text: t, size: SZ_AUTHOR, font: FONT, italics: i > 0 && i < lines.length - 1 })],
  }));
}

// Two authors side by side, IEEE style: borderless 2-column table,
// each cell centred with name then italic affiliation lines then email.
function twoAuthorBlock(colA, colB) {
  const col = (lines) => new TableCell({
    width: { size: 5000, type: WidthType.DXA },
    borders: {
      top: { style: BorderStyle.NONE, size: 0 }, bottom: { style: BorderStyle.NONE, size: 0 },
      left: { style: BorderStyle.NONE, size: 0 }, right: { style: BorderStyle.NONE, size: 0 },
    },
    margins: { top: 0, bottom: 0, left: 60, right: 60 },
    children: lines.map((t, i) => new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: i === lines.length - 1 ? 0 : 40 },
      children: [new TextRun({
        text: t, size: SZ_AUTHOR, font: FONT,
        italics: i > 0 && i < lines.length - 1,
      })],
    })),
  });
  return [
    new Table({
      width: { size: 10000, type: WidthType.DXA },
      columnWidths: [5000, 5000],
      borders: {
        top: { style: BorderStyle.NONE, size: 0 }, bottom: { style: BorderStyle.NONE, size: 0 },
        left: { style: BorderStyle.NONE, size: 0 }, right: { style: BorderStyle.NONE, size: 0 },
        insideHorizontal: { style: BorderStyle.NONE, size: 0 },
        insideVertical: { style: BorderStyle.NONE, size: 0 },
      },
      rows: [new TableRow({ children: [col(colA), col(colB)] })],
    }),
    new Paragraph({ spacing: { after: 240 }, children: [] }),
  ];
}

// Abstract: 9pt BOLD, justified, first-line indent 13.6pt
function abstractBlock(abstractText, keywords) {
  return [
    new Paragraph({
      spacing: { after: 200 },
      indent: { firstLine: 272 },
      alignment: AlignmentType.JUSTIFIED,
      children: [
        new TextRun({ text: "Abstract—", bold: true, italics: true, size: SZ_SMALL, font: FONT }),
        new TextRun({ text: abstractText, bold: true, size: SZ_SMALL, font: FONT }),
      ],
    }),
    new Paragraph({
      spacing: { after: 120 },
      indent: { firstLine: 274 },
      alignment: AlignmentType.JUSTIFIED,
      children: [
        new TextRun({ text: "Keywords—", bold: true, italics: true, size: SZ_SMALL, font: FONT }),
        new TextRun({ text: keywords, bold: true, italics: true, size: SZ_SMALL, font: FONT }),
      ],
    }),
  ];
}

// ---------- Headings (manual numbering, like the template's auto-numbering) ----------
const ROMANS = ["I","II","III","IV","V","VI","VII","VIII","IX","X","XI","XII","XIII","XIV","XV","XVI"];
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
let h1n = 0, h2n = 0, h3n = 0;
function resetNums() { h1n = 0; h2n = 0; h3n = 0; }
function h1(text) {
  const r = ROMANS[h1n] || String(h1n + 1);
  h1n += 1; h2n = 0; h3n = 0;
  return new Paragraph({ style: "IEEEH1", children: [new TextRun({ text: `${r}. ${text}`, size: SZ_BODY, font: FONT, smallCaps: true })] });
}
// Acknowledgment and References carry no roman numeral in IEEE format.
function h1u(text) {
  return new Paragraph({ style: "IEEEH1", children: [new TextRun({ text, size: SZ_BODY, font: FONT, smallCaps: true })] });
}
function h2(text) {
  const l = LETTERS[h2n] || String(h2n + 1);
  h2n += 1; h3n = 0;
  return new Paragraph({ style: "IEEEH2", children: [new TextRun({ text: `${l}. ${text}`, size: SZ_BODY, font: FONT, italics: true })] });
}
function h3(text) {
  h3n += 1;
  return new Paragraph({ style: "IEEEH3", children: [new TextRun({ text: `${h3n}) ${text}`, size: SZ_BODY, font: FONT, italics: true })] });
}

// ---------- Body ----------
// IEEE BodyText: 10pt, justified, first-line indent 14.4pt, 6pt after.
function p(content, opts = {}) {
  const children = Array.isArray(content)
    ? content
    : [new TextRun({ text: content, size: SZ_BODY, font: FONT })];
  return new Paragraph({
    children,
    spacing: { after: 120 },
    indent: { firstLine: opts.noIndent ? 0 : 288 },
    alignment: AlignmentType.JUSTIFIED,
  });
}
function run(text, opts = {}) { return new TextRun({ text, size: SZ_BODY, font: FONT, ...opts }); }
function bold(text) { return run(text, { bold: true }); }
function ital(text) { return run(text, { italics: true }); }

function bullet(content) {
  const children = Array.isArray(content)
    ? content
    : [new TextRun({ text: content, size: SZ_BODY, font: FONT })];
  return new Paragraph({
    children, bullet: { level: 0 },
    spacing: { after: 60 }, alignment: AlignmentType.JUSTIFIED,
  });
}

// ---------- Tables ----------
// Table caption: 8pt SMALL CAPS centered, "TABLE I." style
let tableN = 0;
function resetTables() { tableN = 0; }
function tableCaption(text) {
  tableN += 1;
  const r = ROMANS[tableN - 1] || String(tableN);
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 240, after: 120 },
    keepNext: true,
    children: [new TextRun({ text: `TABLE ${r}. ${text}`, size: SZ_TINY, font: FONT, smallCaps: true })],
  });
}

function cell(text, { header = false, width, align = AlignmentType.LEFT } = {}) {
  return new TableCell({
    width: width ? { size: width, type: WidthType.DXA } : undefined,
    shading: header ? { type: ShadingType.CLEAR, color: "auto", fill: "E8E8E8" } : undefined,
    margins: { top: 30, bottom: 30, left: 50, right: 50 },
    children: [new Paragraph({
      alignment: align,
      spacing: { after: 0 },
      children: [new TextRun({ text: String(text), bold: header, size: SZ_TINY, font: FONT })],
    })],
  });
}

// colWidths must sum to <= COL_WIDTH for a 2-column body table
function table(headerRow, rows, colWidths, aligns) {
  const total = colWidths.reduce((a, b) => a + b, 0);
  const al = aligns || colWidths.map((_, i) => (i === 0 ? AlignmentType.LEFT : AlignmentType.CENTER));
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: colWidths,
    rows: [
      new TableRow({
        tableHeader: true,
        children: headerRow.map((t, i) => cell(t, { header: true, width: colWidths[i], align: AlignmentType.CENTER })),
      }),
      ...rows.map((r) => new TableRow({
        children: r.map((t, i) => cell(t, { width: colWidths[i], align: al[i] })),
      })),
    ],
  });
}

// ---------- Figures ----------
let figN = 0;
function resetFigs() { figN = 0; }
function figure(path, widthPt, origW, origH) {
  const wEmuPx = Math.round(widthPt * (96 / 72));            // px at 96dpi
  const hEmuPx = Math.round(wEmuPx * (origH / origW));
  return new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 120, after: 60 },
    children: [new ImageRun({
      type: path.endsWith(".png") ? "png" : "jpg",
      data: fs.readFileSync(path),
      transformation: { width: wEmuPx, height: hEmuPx },
    })],
  });
}
function figCaption(text) {
  figN += 1;
  return new Paragraph({
    alignment: AlignmentType.JUSTIFIED,
    spacing: { before: 80, after: 200 },
    children: [
      new TextRun({ text: `Fig. ${figN}. `, size: SZ_TINY, font: FONT }),
      new TextRun({ text, size: SZ_TINY, font: FONT }),
    ],
  });
}

// ---------- References: 8pt, hanging indent, [n] ----------
function referenceList(refs) {
  return refs.map((children, i) => new Paragraph({
    spacing: { after: 50 },
    indent: { left: 240, hanging: 240 },
    alignment: AlignmentType.JUSTIFIED,
    children: [
      new TextRun({ text: `[${i + 1}] `, size: SZ_TINY, font: FONT }),
      ...(Array.isArray(children)
        ? children
        : [new TextRun({ text: children, size: SZ_TINY, font: FONT })]),
    ],
  }));
}
function ref(text, opts = {}) { return new TextRun({ text, size: SZ_TINY, font: FONT, ...opts }); }

// ---------- Document ----------
function buildDoc(frontChildren, bodyChildren) {
  return new Document({
    styles: styles(),
    sections: [
      {
        properties: { page: { size: PAGE, margin: TITLE_MARGIN } },
        children: frontChildren,
      },
      {
        properties: {
          type: SectionType.CONTINUOUS,
          page: { size: PAGE, margin: BODY_MARGIN },
          column: { count: 2, space: COL_SPACE },
        },
        children: bodyChildren,
      },
    ],
  });
}

module.exports = {
  Paragraph, TextRun, Packer, AlignmentType,
  COL_WIDTH, SZ_BODY, SZ_TINY,
  title, authorBlock, twoAuthorBlock, abstractBlock,
  h1, h1u, h2, h3, resetNums,
  p, run, bold, ital, bullet,
  table, tableCaption, resetTables,
  figure, figCaption, resetFigs,
  referenceList, ref,
  buildDoc,
};
