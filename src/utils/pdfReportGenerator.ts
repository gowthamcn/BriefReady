import { jsPDF } from 'jspdf';
import autoTable, { type RowInput } from 'jspdf-autotable';
import {
  AnalysisResult,
  BriefStatus,
  ClientClarificationResponse,
  DeliverableChecklistItem,
  FinalisedBriefData,
  ProjectBriefSections,
  REQUIREMENT_STATUS_LABELS,
} from '../types/brief';

export type PdfReportType = 'internal' | 'client';

export interface PdfReportOptions {
  reportType: PdfReportType;
  result: AnalysisResult;
  editedBrief: ProjectBriefSections;
  checklist: DeliverableChecklistItem[];
  clarificationResponses?: ClientClarificationResponse[];
  finalisedBrief?: FinalisedBriefData | null;
  status?: BriefStatus;
  versionNumber?: number;
  generatedAt?: string;
}

// BriefReady Bright Editorial palette (RGB)
const COLOR = {
  cobalt: [36, 87, 230] as [number, number, number],
  cobaltDark: [27, 68, 187] as [number, number, number],
  cobaltTint: [234, 242, 254] as [number, number, number],
  ivory: [248, 247, 242] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
  slate: [38, 54, 74] as [number, number, number],
  slateMuted: [82, 100, 120] as [number, number, number],
  slateLight: [102, 120, 141] as [number, number, number],
  border: [220, 226, 235] as [number, number, number],
  mintBg: [235, 247, 241] as [number, number, number],
  mintText: [30, 107, 79] as [number, number, number],
  orangeBg: [255, 245, 232] as [number, number, number],
  orangeText: [138, 74, 0] as [number, number, number],
};

const PAGE_WIDTH = 210; // A4 mm
const PAGE_HEIGHT = 297;
const MARGIN_X = 16;
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2; // 178 mm
const HEADER_BOTTOM_Y = 18;
const FOOTER_TOP_Y = PAGE_HEIGHT - 14;

/**
 * Ensures text renders crisply with standard PDF Helvetica (WinAnsi encoding)
 * while preserving smart punctuation, dashes, currency, and accented Latin letters.
 */
function safeText(raw: unknown, fallback = ''): string {
  const str = typeof raw === 'string' ? raw : raw == null ? fallback : String(raw);
  const cleaned = str
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/\t/g, '  ')
    .replace(/\u20B9/g, 'INR ')
    .replace(/\u2192/g, '->')
    .replace(/\u2190/g, '<-')
    .replace(/\u2713|\u2714|\u2611/g, '[x]')
    .replace(/\u2610/g, '[ ]')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/\u2260/g, '!=')
    // Replace characters outside printable Latin-1 / WinAnsi punctuation cleanly
    .replace(/[^\x0A\x20-\x7E\xA0-\xFF\u2013\u2014\u2018\u2019\u201C\u201D\u2022\u2026\u20AC]/g, '');
  return cleaned.trim() || fallback;
}

function formatDate(iso?: string): string {
  try {
    const date = iso ? new Date(iso) : new Date();
    if (Number.isNaN(date.getTime())) return 'Not specified';
    return new Intl.DateTimeFormat('en-US', {
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  } catch {
    return 'Not specified';
  }
}

function formatShortDateTime(iso?: string): string {
  if (!iso) return '—';
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  } catch {
    return '—';
  }
}

export function buildPdfFilename(title: string, reportType: PdfReportType, versionNumber = 1): string {
  const slug = (title || 'project-brief')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const typeTag = reportType === 'internal' ? 'internal-analysis' : 'client-clarification';
  return `briefready-${slug || 'brief'}-${typeTag}-v${versionNumber}.pdf`;
}

function getLastTableY(doc: jsPDF, fallbackY: number): number {
  const docWithTable = doc as jsPDF & { lastAutoTable?: { finalY?: number } };
  return typeof docWithTable.lastAutoTable?.finalY === 'number'
    ? docWithTable.lastAutoTable.finalY
    : fallbackY;
}

function createCursor(doc: jsPDF) {
  let y = 24;

  const resetY = () => {
    y = 24;
  };

  const addPage = () => {
    doc.addPage();
    resetY();
  };

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > FOOTER_TOP_Y - 4) {
      addPage();
    }
  };

  const drawSectionHeading = (sectionNumber: string, title: string, subtitle?: string) => {
    ensureSpace(subtitle ? 22 : 16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(...COLOR.cobalt);
    doc.text(`SECTION ${sectionNumber}`, MARGIN_X, y);
    y += 5.5;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14.5);
    doc.setTextColor(...COLOR.slate);
    const titleLines = doc.splitTextToSize(safeText(title), CONTENT_WIDTH) as string[];
    doc.text(titleLines, MARGIN_X, y);
    y += titleLines.length * 6;

    doc.setDrawColor(...COLOR.cobalt);
    doc.setLineWidth(0.7);
    doc.line(MARGIN_X, y - 1.5, MARGIN_X + 18, y - 1.5);
    doc.setDrawColor(...COLOR.border);
    doc.setLineWidth(0.25);
    doc.line(MARGIN_X + 18, y - 1.5, PAGE_WIDTH - MARGIN_X, y - 1.5);
    y += 4;

    if (subtitle) {
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.2);
      doc.setTextColor(...COLOR.slateMuted);
      const subLines = doc.splitTextToSize(safeText(subtitle), CONTENT_WIDTH) as string[];
      doc.text(subLines, MARGIN_X, y);
      y += subLines.length * 4.4 + 2.5;
    }
  };

  const drawCalloutBox = (
    label: string,
    bodyText: string,
    bg: [number, number, number],
    borderColor: [number, number, number],
    labelColor: [number, number, number],
  ) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    const lines = doc.splitTextToSize(safeText(bodyText, 'Not specified.'), CONTENT_WIDTH - 10) as string[];
    const lineHeight = 4.4;

    // Split across pages safely if callout is very long
    let idx = 0;
    let firstChunk = true;
    while (idx < lines.length) {
      const available = FOOTER_TOP_Y - 6 - y;
      const headerCost = firstChunk ? 8 : 4;
      const maxLines = Math.max(2, Math.floor((available - headerCost - 5) / lineHeight));
      if (available < headerCost + lineHeight * 2 + 5) {
        addPage();
        continue;
      }

      const chunk = lines.slice(idx, idx + maxLines);
      const boxHeight = headerCost + chunk.length * lineHeight + 5;

      doc.setFillColor(...bg);
      doc.setDrawColor(...borderColor);
      doc.setLineWidth(0.35);
      doc.roundedRect(MARGIN_X, y, CONTENT_WIDTH, boxHeight, 2, 2, 'FD');

      if (firstChunk) {
        doc.setFont('helvetica', 'bold');
        doc.setFontSize(8);
        doc.setTextColor(...labelColor);
        doc.text(safeText(label).toUpperCase(), MARGIN_X + 5, y + 5.5);
      }

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.2);
      doc.setTextColor(...COLOR.slate);
      doc.text(chunk, MARGIN_X + 5, y + headerCost + 2.2);

      y += boxHeight + 5;
      idx += maxLines;
      firstChunk = false;
    }
  };

  const drawParagraphBlock = (heading: string, bodyText: string) => {
    const content = safeText(bodyText, 'Not specified — clarification required.');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    const lines = doc.splitTextToSize(content, CONTENT_WIDTH) as string[];
    ensureSpace(12 + Math.min(lines.length, 3) * 4.4);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(...COLOR.slate);
    doc.text(safeText(heading), MARGIN_X, y);
    y += 4.8;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(...COLOR.slateMuted);

    let idx = 0;
    while (idx < lines.length) {
      const available = FOOTER_TOP_Y - 5 - y;
      const maxLines = Math.max(1, Math.floor(available / 4.4));
      if (available < 6) {
        addPage();
        continue;
      }
      const chunk = lines.slice(idx, idx + maxLines);
      doc.text(chunk, MARGIN_X, y);
      y += chunk.length * 4.4;
      idx += maxLines;
      if (idx < lines.length) {
        addPage();
      }
    }
    y += 4;
  };

  const drawAutoTable = (head: string[], body: RowInput[], columnStyles?: Record<number, object>) => {
    ensureSpace(18);
    autoTable(doc, {
      startY: y,
      head: [head],
      body,
      margin: { left: MARGIN_X, right: MARGIN_X, top: 22, bottom: 20 },
      theme: 'grid',
      showHead: 'everyPage',
      rowPageBreak: 'avoid',
      styles: {
        font: 'helvetica',
        fontSize: 8.3,
        cellPadding: 2.8,
        textColor: COLOR.slate,
        lineColor: COLOR.border,
        lineWidth: 0.2,
        overflow: 'linebreak',
        valign: 'top',
      },
      headStyles: {
        fillColor: COLOR.cobalt,
        textColor: COLOR.white,
        fontStyle: 'bold',
        fontSize: 8.3,
        cellPadding: 3,
      },
      alternateRowStyles: {
        fillColor: COLOR.ivory,
      },
      columnStyles,
    });
    y = getLastTableY(doc, y) + 6;
  };

  return {
    getY: () => y,
    setY: (val: number) => {
      y = val;
    },
    addPage,
    ensureSpace,
    drawSectionHeading,
    drawCalloutBox,
    drawParagraphBlock,
    drawAutoTable,
  };
}

function drawCoverPage(
  doc: jsPDF,
  opts: PdfReportOptions,
  responseMap: Map<string, ClientClarificationResponse>,
) {
  const { reportType, result, status = 'Draft', versionNumber = 1, finalisedBrief, generatedAt } = opts;
  const isInternal = reportType === 'internal';

  // Subtle ivory full-page background
  doc.setFillColor(...COLOR.ivory);
  doc.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT, 'F');

  // Top cobalt accent band
  doc.setFillColor(...COLOR.cobalt);
  doc.rect(0, 0, PAGE_WIDTH, 10, 'F');

  // Editorial corner card framing
  doc.setFillColor(...COLOR.white);
  doc.setDrawColor(...COLOR.border);
  doc.setLineWidth(0.35);
  doc.roundedRect(MARGIN_X, 24, CONTENT_WIDTH, PAGE_HEIGHT - 48, 4, 4, 'FD');

  // Brand mark
  doc.setFillColor(...COLOR.cobalt);
  doc.roundedRect(MARGIN_X + 12, 38, 10, 10, 2, 2, 'F');
  doc.setTextColor(...COLOR.white);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('B', MARGIN_X + 15.2, 44.8);

  doc.setTextColor(...COLOR.slate);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text('BriefReady', MARGIN_X + 26, 44.7);

  // Report Type badge (dynamically sized to measured text width)
  const badgeText = isInternal
    ? 'INTERNAL REQUIREMENT ANALYSIS REPORT'
    : 'CLIENT REQUIREMENT CLARIFICATION REPORT';
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  const badgeW = Math.min(CONTENT_WIDTH - 24, doc.getTextWidth(badgeText) + 9);
  doc.setFillColor(...COLOR.cobaltTint);
  doc.roundedRect(MARGIN_X + 12, 62, badgeW, 8.5, 2, 2, 'F');
  doc.setTextColor(...COLOR.cobaltDark);
  doc.text(badgeText, MARGIN_X + 16.5, 67.5);

  // Project Title
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(26);
  doc.setTextColor(...COLOR.slate);
  const titleLines = doc.splitTextToSize(
    safeText(result.project_overview.title, 'Untitled Project Brief'),
    CONTENT_WIDTH - 24,
  ) as string[];
  doc.text(titleLines, MARGIN_X + 12, 86);

  const afterTitleY = 86 + titleLines.length * 10.5;
  doc.setDrawColor(...COLOR.cobalt);
  doc.setLineWidth(1.2);
  doc.line(MARGIN_X + 12, afterTitleY + 2, MARGIN_X + 46, afterTitleY + 2);

  // Subtitle
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11.5);
  doc.setTextColor(...COLOR.slateMuted);
  const coverSubtitle = isInternal
    ? 'Evidence-linked requirement classification, ambiguity review, clarification tracking, and editable project brief.'
    : 'Structured project scope overview, confirmed requirements, items awaiting clarification, deliverables, and sign-off.';
  const subLines = doc.splitTextToSize(coverSubtitle, CONTENT_WIDTH - 24) as string[];
  doc.text(subLines, MARGIN_X + 12, afterTitleY + 13);

  // Summary metric strip
  const confirmedClientCount = Array.from(responseMap.values()).filter(
    (r) => r.status === 'confirmed_client',
  ).length;
  const pendingCount = result.clarification_questions.filter((q) => {
    const r = responseMap.get(q.id);
    return !r || r.status === 'pending';
  }).length;
  const excludedCount = Array.from(responseMap.values()).filter(
    (r) => r.status === 'excluded',
  ).length;

  const stripY = Math.max(152, afterTitleY + 34);
  const cardW = (CONTENT_WIDTH - 24 - 9) / 4;
  const metrics = isInternal
    ? [
        { label: 'CONFIRMED', value: String(result.confirmed_requirements.length), bg: COLOR.mintBg, color: COLOR.mintText },
        { label: 'UNCLEAR', value: String(result.unclear_requirements.length), bg: COLOR.orangeBg, color: COLOR.orangeText },
        { label: 'MISSING', value: String(result.missing_requirements.length), bg: COLOR.cobaltTint, color: COLOR.cobaltDark },
        { label: 'QUESTIONS', value: String(result.clarification_questions.length), bg: COLOR.ivory, color: COLOR.slate },
      ]
    : [
        { label: 'CONFIRMED', value: String(result.confirmed_requirements.length + confirmedClientCount), bg: COLOR.mintBg, color: COLOR.mintText },
        { label: 'OPEN QUESTIONS', value: String(pendingCount), bg: COLOR.orangeBg, color: COLOR.orangeText },
        { label: 'DELIVERABLES', value: String(opts.checklist.length), bg: COLOR.cobaltTint, color: COLOR.cobaltDark },
        { label: 'EXCLUDED', value: String(excludedCount), bg: COLOR.ivory, color: COLOR.slate },
      ];

  metrics.forEach((m, idx) => {
    const x = MARGIN_X + 12 + idx * (cardW + 3);
    doc.setFillColor(...m.bg);
    doc.setDrawColor(...COLOR.border);
    doc.setLineWidth(0.2);
    doc.roundedRect(x, stripY, cardW, 24, 2, 2, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(...m.color);
    doc.text(m.value, x + 4.5, stripY + 12);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(6.8);
    doc.text(m.label, x + 4.5, stripY + 19);
  });

  // Document Metadata table box at bottom of cover card
  const metaY = PAGE_HEIGHT - 96;
  doc.setFillColor(...COLOR.ivory);
  doc.setDrawColor(...COLOR.border);
  doc.roundedRect(MARGIN_X + 12, metaY, CONTENT_WIDTH - 24, 52, 2.5, 2.5, 'FD');

  const metaRows = [
    ['Project Type', safeText(result.project_overview.project_type, 'Not clearly specified')],
    ['Document Status', safeText(status)],
    ['Version', `v${versionNumber}${finalisedBrief ? ' (Finalised)' : ''}`],
    ['Generated Date', formatDate(generatedAt || new Date().toISOString())],
    ['Client', safeText(finalisedBrief?.client_name, 'Not specified')],
    ['Approval Status', safeText(finalisedBrief?.client_approval_status, 'Pending approval')],
  ];

  metaRows.forEach(([key, value], idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = MARGIN_X + 18 + col * ((CONTENT_WIDTH - 36) / 2);
    const rowY = metaY + 11 + row * 15;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.setTextColor(...COLOR.slateLight);
    doc.text(key.toUpperCase(), x, rowY);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(...COLOR.slate);
    const clippedVal = doc.splitTextToSize(value, (CONTENT_WIDTH - 48) / 2) as string[];
    doc.text(clippedVal[0] || value, x, rowY + 5);
  });

  // Bottom attribution
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(...COLOR.slateLight);
  doc.text(
    isInternal
      ? 'Internal working document — contains original analysis, evidence quotes, and open scope notes.'
      : 'Prepared for client review and requirement confirmation. No assumptions are treated as approved.',
    MARGIN_X + 12,
    PAGE_HEIGHT - 32,
  );
}

function stampHeadersAndFooters(doc: jsPDF, opts: PdfReportOptions) {
  const totalPages = doc.getNumberOfPages();
  const isInternal = opts.reportType === 'internal';
  const reportLabel = isInternal
    ? 'Internal Requirement Analysis Report'
    : 'Client Clarification Report';
  const titleShort = safeText(opts.result.project_overview.title, 'Project Brief').slice(0, 48);
  const dateLabel = formatDate(opts.generatedAt || new Date().toISOString());

  for (let page = 2; page <= totalPages; page += 1) {
    doc.setPage(page);

    // Header
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.6);
    doc.setTextColor(...COLOR.cobalt);
    doc.text('BriefReady', MARGIN_X, 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.6);
    doc.setTextColor(...COLOR.slateLight);
    doc.text(`${reportLabel}  ·  ${titleShort}`, PAGE_WIDTH - MARGIN_X, 12, { align: 'right' });

    doc.setDrawColor(...COLOR.border);
    doc.setLineWidth(0.25);
    doc.line(MARGIN_X, HEADER_BOTTOM_Y - 3, PAGE_WIDTH - MARGIN_X, HEADER_BOTTOM_Y - 3);

    // Footer
    doc.setDrawColor(...COLOR.border);
    doc.setLineWidth(0.25);
    doc.line(MARGIN_X, FOOTER_TOP_Y, PAGE_WIDTH - MARGIN_X, FOOTER_TOP_Y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(...COLOR.slateLight);
    doc.text(
      `${isInternal ? 'Internal Working Document' : 'Client Review Copy'}  ·  v${opts.versionNumber ?? 1}  ·  ${dateLabel}`,
      MARGIN_X,
      FOOTER_TOP_Y + 6,
    );
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...COLOR.slateMuted);
    doc.text(`Page ${page} of ${totalPages}`, PAGE_WIDTH - MARGIN_X, FOOTER_TOP_Y + 6, {
      align: 'right',
    });
  }
}

function buildInternalReport(
  doc: jsPDF,
  opts: PdfReportOptions,
  responseMap: Map<string, ClientClarificationResponse>,
) {
  const { result, editedBrief, checklist, finalisedBrief } = opts;
  const cursor = createCursor(doc);
  cursor.addPage();

  // 01 Executive Summary
  cursor.drawSectionHeading('01', 'Executive Summary');
  const openQuestions = result.clarification_questions.filter((q) => {
    const r = responseMap.get(q.id);
    return !r || r.status === 'pending';
  }).length;
  const clientConfirmed = Array.from(responseMap.values()).filter(
    (r) => r.status === 'confirmed_client',
  ).length;
  const excludedCount = Array.from(responseMap.values()).filter(
    (r) => r.status === 'excluded',
  ).length;

  cursor.drawCalloutBox(
    'Analysis Snapshot',
    `This internal report documents ${result.confirmed_requirements.length} confirmed requirements backed by verbatim client quotes, ${result.unclear_requirements.length} unclear requirements, ${result.missing_requirements.length} missing details, and ${result.ambiguities.length} ambiguous phrases. Client clarification tracking currently records ${clientConfirmed} client-confirmed responses, ${excludedCount} excluded items, and ${openQuestions} open questions awaiting confirmation.`,
    COLOR.cobaltTint,
    COLOR.cobalt,
    COLOR.cobaltDark,
  );

  // 02 Project Overview
  cursor.drawSectionHeading('02', 'Project Overview');
  cursor.drawAutoTable(
    ['Attribute', 'Value'],
    [
      ['Project Title', safeText(result.project_overview.title, 'Untitled')],
      ['Project Type', safeText(result.project_overview.project_type, 'Not clearly specified in the request')],
      ['Type Note', safeText(result.project_overview.project_type_note, '—')],
      ['Summary', safeText(result.project_overview.summary, '—')],
      ['Current Version', `v${opts.versionNumber ?? 1}${finalisedBrief ? ' (Finalised)' : ''}`],
      ['Brief Status', safeText(opts.status, 'Draft')],
    ],
    {
      0: { cellWidth: 42, fontStyle: 'bold' },
      1: { cellWidth: 136 },
    },
  );

  // 03 Original Client Request
  cursor.drawSectionHeading(
    '03',
    'Original Client Request',
    'Preserved verbatim as the single source of truth for all evidence quotations below.',
  );
  cursor.drawCalloutBox(
    'Verbatim Source Request',
    result.source_request,
    COLOR.ivory,
    COLOR.border,
    COLOR.slateLight,
  );

  // 04 Confirmed Requirements
  cursor.drawSectionHeading(
    '04',
    'Confirmed Requirements',
    'Requirements directly supported by verbatim quotations from the original client request.',
  );
  if (result.confirmed_requirements.length === 0) {
    cursor.drawCalloutBox('Notice', 'No confirmed requirements were identified from the source request.', COLOR.ivory, COLOR.border, COLOR.slateMuted);
  } else {
    cursor.drawAutoTable(
      ['ID', 'Requirement', 'Category', 'Verbatim Evidence Quote', 'Notes'],
      result.confirmed_requirements.map((item, idx) => [
        safeText(item.id, `C-${idx + 1}`),
        safeText(item.requirement),
        safeText(item.category),
        `"${safeText(item.evidence_phrase)}"`,
        safeText(item.notes, 'Directly supported by quoted phrase.'),
      ]),
      {
        0: { cellWidth: 16 },
        1: { cellWidth: 44 },
        2: { cellWidth: 24 },
        3: { cellWidth: 52, fontStyle: 'italic' },
        4: { cellWidth: 42 },
      },
    );
  }

  // 05 Unclear Requirements
  cursor.drawSectionHeading(
    '05',
    'Unclear Requirements',
    'Mentioned in the request but requiring further specificity before committing scope.',
  );
  if (result.unclear_requirements.length === 0) {
    cursor.drawCalloutBox('Notice', 'No unclear requirements were flagged.', COLOR.ivory, COLOR.border, COLOR.slateMuted);
  } else {
    cursor.drawAutoTable(
      ['Requirement', 'Evidence Quote', 'Why Unclear', 'Suggested Clarification', 'Category'],
      result.unclear_requirements.map((item) => [
        safeText(item.requirement),
        item.evidence_phrase === 'Not verbatim in client request'
          ? 'Not verbatim in client request'
          : `"${safeText(item.evidence_phrase)}"`,
        safeText(item.reason_unclear),
        safeText(item.suggested_clarification),
        safeText(item.category),
      ]),
      {
        0: { cellWidth: 34 },
        1: { cellWidth: 36, fontStyle: 'italic' },
        2: { cellWidth: 40 },
        3: { cellWidth: 44 },
        4: { cellWidth: 24 },
      },
    );
  }

  // 06 Missing Requirements
  cursor.drawSectionHeading(
    '06',
    'Missing Requirements',
    'Important details absent from the request. No evidence phrases are invented for missing items.',
  );
  if (result.missing_requirements.length === 0) {
    cursor.drawCalloutBox('Notice', 'No missing requirements were flagged.', COLOR.ivory, COLOR.border, COLOR.slateMuted);
  } else {
    cursor.drawAutoTable(
      ['Missing Item', 'Why It Matters', 'Suggested Question', 'Category'],
      result.missing_requirements.map((item) => [
        safeText(item.missing_item),
        safeText(item.why_it_matters),
        safeText(item.suggested_question),
        safeText(item.category),
      ]),
      {
        0: { cellWidth: 38, fontStyle: 'bold' },
        1: { cellWidth: 52 },
        2: { cellWidth: 62 },
        3: { cellWidth: 26 },
      },
    );
  }

  // 07 Ambiguity Analysis
  cursor.drawSectionHeading(
    '07',
    'Ambiguity Analysis',
    'Subjective, open-ended, or contradictory phrases flagged for early scope alignment.',
  );
  if (result.ambiguities.length === 0) {
    cursor.drawCalloutBox('Notice', 'No ambiguous phrases were flagged.', COLOR.ivory, COLOR.border, COLOR.slateMuted);
  } else {
    cursor.drawAutoTable(
      ['Original Phrase', 'Issue', 'Suggested Clarification', 'Impact Area'],
      result.ambiguities.map((item) => [
        `"${safeText(item.original_phrase)}"`,
        safeText(item.issue),
        safeText(item.suggested_clarification),
        safeText(item.impact_area),
      ]),
      {
        0: { cellWidth: 38, fontStyle: 'italic' },
        1: { cellWidth: 52 },
        2: { cellWidth: 60 },
        3: { cellWidth: 28 },
      },
    );
  }

  // 08 Prioritised Clarification Questions & Client Responses
  cursor.drawSectionHeading(
    '08',
    'Prioritised Clarification Questions & Responses',
    'Includes recorded client responses, requirement status, user notes, and update timestamps.',
  );
  cursor.drawAutoTable(
    ['Priority', 'Question', 'Client Response', 'Status', 'Notes / Updated'],
    result.clarification_questions.map((q) => {
      const rec = responseMap.get(q.id);
      const statusLabel = rec ? REQUIREMENT_STATUS_LABELS[rec.status] : 'Still pending';
      const notesMeta = rec
        ? `${safeText(rec.notes, '—')}\nUpdated: ${formatShortDateTime(rec.updated_at)}`
        : '—';
      return [
        safeText(q.priority),
        `${safeText(q.question)}\n(${safeText(q.related_to)})`,
        safeText(rec?.client_response, 'No response recorded yet.'),
        statusLabel,
        notesMeta,
      ];
    }),
    {
      0: { cellWidth: 16, fontStyle: 'bold' },
      1: { cellWidth: 50 },
      2: { cellWidth: 44 },
      3: { cellWidth: 32 },
      4: { cellWidth: 36 },
    },
  );

  // 09 Editable Project Brief Content
  cursor.drawSectionHeading(
    '09',
    finalisedBrief ? 'Finalised Project Brief' : 'Working Project Brief Draft',
  );
  if (finalisedBrief) {
    cursor.drawParagraphBlock('Final Agreed Scope', finalisedBrief.agreed_scope);
    cursor.drawParagraphBlock('Deliverables', finalisedBrief.deliverables);
    cursor.drawParagraphBlock('Exclusions', finalisedBrief.exclusions || 'No explicit exclusions recorded.');
    cursor.drawParagraphBlock('Timeline', finalisedBrief.timeline || 'Not specified — to be agreed.');
    cursor.drawParagraphBlock('Budget', finalisedBrief.budget || 'Not supplied.');
    cursor.drawParagraphBlock('Dependencies', finalisedBrief.dependencies || 'Not specified.');
  } else {
    cursor.drawParagraphBlock('Project Overview', editedBrief.project_overview);
    cursor.drawParagraphBlock('Project Objectives', editedBrief.project_objectives);
    cursor.drawParagraphBlock('Confirmed Scope', editedBrief.confirmed_scope);
    cursor.drawParagraphBlock('Unresolved Requirements', editedBrief.unresolved_requirements);
    cursor.drawParagraphBlock('Deliverables', editedBrief.deliverables);
    cursor.drawParagraphBlock('Constraints and Dependencies', editedBrief.constraints_and_dependencies);
    cursor.drawParagraphBlock('Timeline', editedBrief.timeline);
  }

  // 10 Deliverables Checklist
  cursor.drawSectionHeading('10', 'Deliverables Checklist');
  if (checklist.length === 0) {
    cursor.drawCalloutBox('Notice', 'No deliverables are listed yet.', COLOR.ivory, COLOR.border, COLOR.slateMuted);
  } else {
    cursor.drawAutoTable(
      ['#', 'Deliverable', 'Scope Status', 'Completed'],
      checklist.map((item, idx) => [
        String(idx + 1),
        safeText(item.text),
        safeText(item.status),
        item.checked ? 'Yes' : 'No',
      ]),
      {
        0: { cellWidth: 12 },
        1: { cellWidth: 112 },
        2: { cellWidth: 34 },
        3: { cellWidth: 20 },
      },
    );
  }

  // 11 Pending Decisions & Dependencies
  cursor.drawSectionHeading('11', 'Pending Decisions & Dependencies');
  const pendingItems: RowInput[] = result.clarification_questions
    .filter((q) => {
      const r = responseMap.get(q.id);
      return !r || r.status === 'pending';
    })
    .map((q) => [safeText(q.priority), safeText(q.question), 'Still pending']);

  if (pendingItems.length > 0) {
    cursor.drawAutoTable(
      ['Priority', 'Outstanding Decision / Question', 'Status'],
      pendingItems,
      {
        0: { cellWidth: 20, fontStyle: 'bold' },
        1: { cellWidth: 124 },
        2: { cellWidth: 34 },
      },
    );
  } else {
    cursor.drawCalloutBox(
      'Open Decisions',
      'All tracked clarification questions have been resolved (confirmed or excluded).',
      COLOR.mintBg,
      COLOR.mintText,
      COLOR.mintText,
    );
  }
  cursor.drawParagraphBlock(
    'Constraints & Dependencies',
    finalisedBrief?.dependencies || editedBrief.constraints_and_dependencies,
  );

  // 12 Client Review & Approval
  cursor.drawSectionHeading('12', 'Client Review & Approval');
  drawApprovalBlock(cursor, finalisedBrief);
}

function buildClientReport(
  doc: jsPDF,
  opts: PdfReportOptions,
  responseMap: Map<string, ClientClarificationResponse>,
) {
  const { result, editedBrief, checklist, finalisedBrief } = opts;
  const cursor = createCursor(doc);
  cursor.addPage();

  // 01 Project Overview
  cursor.drawSectionHeading(
    '01',
    'Project Overview',
    'Summary of the requested project prepared for client review and confirmation.',
  );
  cursor.drawCalloutBox(
    'Project Summary',
    finalisedBrief ? editedBrief.project_overview || result.project_overview.summary : result.project_overview.summary,
    COLOR.ivory,
    COLOR.border,
    COLOR.cobaltDark,
  );
  cursor.drawAutoTable(
    ['Field', 'Details'],
    [
      ['Project Title', safeText(result.project_overview.title)],
      ['Project Type', safeText(result.project_overview.project_type, 'To be confirmed')],
      ['Document Version', `v${opts.versionNumber ?? 1}${finalisedBrief ? ' (Finalised)' : ''}`],
      ['Status', safeText(opts.status, 'In Review')],
      ['Budget', safeText(finalisedBrief?.budget, 'Not supplied — to be agreed')],
      ['Timeline', safeText(finalisedBrief?.timeline || editedBrief.timeline, 'To be agreed')],
    ],
    {
      0: { cellWidth: 46, fontStyle: 'bold' },
      1: { cellWidth: 132 },
    },
  );

  // 02 Proposed Project Scope
  cursor.drawSectionHeading('02', 'Proposed Project Scope');
  cursor.drawParagraphBlock(
    'Agreed / Proposed Scope',
    finalisedBrief ? finalisedBrief.agreed_scope : editedBrief.confirmed_scope,
  );
  cursor.drawParagraphBlock('Project Objectives', editedBrief.project_objectives);
  if (finalisedBrief?.exclusions) {
    cursor.drawParagraphBlock('Exclusions (Out of Scope)', finalisedBrief.exclusions);
  }

  // 03 Confirmed Requirements (Original + Client-Confirmed)
  cursor.drawSectionHeading(
    '03',
    'Confirmed Requirements',
    'Requirements confirmed from your original request or explicitly approved during clarification.',
  );
  const confirmedRows: RowInput[] = [
    ...result.confirmed_requirements.map((item) => [
      safeText(item.requirement),
      safeText(item.category),
      `"${safeText(item.evidence_phrase)}"`,
      'Confirmed from original request',
    ]),
    ...Array.from(responseMap.values())
      .filter((r) => r.status === 'confirmed_client' && r.client_response.trim())
      .map((r) => [
        safeText(r.client_response),
        'Clarification',
        safeText(r.original_question),
        'Confirmed by client',
      ]),
  ];

  if (confirmedRows.length === 0) {
    cursor.drawCalloutBox('Notice', 'No requirements have been marked as confirmed yet.', COLOR.ivory, COLOR.border, COLOR.slateMuted);
  } else {
    cursor.drawAutoTable(
      ['Requirement', 'Area', 'Source Reference', 'Confirmation'],
      confirmedRows,
      {
        0: { cellWidth: 56 },
        1: { cellWidth: 26 },
        2: { cellWidth: 58, fontStyle: 'italic' },
        3: { cellWidth: 38 },
      },
    );
  }

  // 04 Items Needing Clarification
  cursor.drawSectionHeading(
    '04',
    'Items Needing Clarification',
    'Points that require your confirmation before final scope and schedule sign-off.',
  );
  const clarificationItems: RowInput[] = [
    ...result.unclear_requirements.map((u) => [
      safeText(u.requirement),
      safeText(u.suggested_clarification),
      'To be confirmed',
    ]),
    ...result.missing_requirements.map((m) => [
      safeText(m.missing_item),
      safeText(m.suggested_question),
      'Details needed',
    ]),
  ];
  if (clarificationItems.length === 0) {
    cursor.drawCalloutBox('Status', 'No open clarification items remain.', COLOR.mintBg, COLOR.mintText, COLOR.mintText);
  } else {
    cursor.drawAutoTable(
      ['Topic', 'Detail Needed', 'Status'],
      clarificationItems,
      {
        0: { cellWidth: 52, fontStyle: 'bold' },
        1: { cellWidth: 96 },
        2: { cellWidth: 30 },
      },
    );
  }

  // 05 Prioritised Questions for the Client
  cursor.drawSectionHeading(
    '05',
    'Questions for Client Review',
    'Please share your preference or confirmation for each open question below.',
  );
  cursor.drawAutoTable(
    ['Priority', 'Question', 'Context', 'Client Response / Status'],
    result.clarification_questions.map((q) => {
      const rec = responseMap.get(q.id);
      const responseText = rec?.client_response?.trim()
        ? `${safeText(rec.client_response)}\n[${REQUIREMENT_STATUS_LABELS[rec.status]}]`
        : 'Response: ________________________\n[Still pending]';
      return [safeText(q.priority), safeText(q.question), safeText(q.context), responseText];
    }),
    {
      0: { cellWidth: 16, fontStyle: 'bold' },
      1: { cellWidth: 58 },
      2: { cellWidth: 50 },
      3: { cellWidth: 54 },
    },
  );

  // 06 Proposed Deliverables
  cursor.drawSectionHeading('06', 'Proposed Deliverables');
  if (checklist.length === 0) {
    cursor.drawParagraphBlock('Deliverables Summary', finalisedBrief?.deliverables || editedBrief.deliverables);
  } else {
    cursor.drawAutoTable(
      ['#', 'Deliverable', 'Agreement Status'],
      checklist.map((item, idx) => [String(idx + 1), safeText(item.text), safeText(item.status)]),
      {
        0: { cellWidth: 12 },
        1: { cellWidth: 126 },
        2: { cellWidth: 40 },
      },
    );
  }

  // 07 Pending Decisions & Dependencies
  cursor.drawSectionHeading('07', 'Pending Decisions & Dependencies');
  const excludedItems = Array.from(responseMap.values()).filter((r) => r.status === 'excluded');
  if (excludedItems.length > 0) {
    cursor.drawAutoTable(
      ['Excluded Item / Question', 'Recorded Reason / Notes'],
      excludedItems.map((item) => [
        safeText(item.original_question),
        safeText(item.client_response || item.notes, 'Marked excluded from scope.'),
      ]),
      {
        0: { cellWidth: 92 },
        1: { cellWidth: 86 },
      },
    );
  }
  cursor.drawParagraphBlock(
    'Dependencies & Inputs Needed',
    finalisedBrief?.dependencies || editedBrief.constraints_and_dependencies,
  );

  // 08 Client Comments & Approval
  cursor.drawSectionHeading(
    '08',
    'Client Comments & Approval',
    'No approval is assumed unless explicitly confirmed and signed below.',
  );
  drawApprovalBlock(cursor, finalisedBrief);
}

function drawApprovalBlock(
  cursor: ReturnType<typeof createCursor>,
  finalisedBrief?: FinalisedBriefData | null,
) {
  cursor.drawAutoTable(
    ['Approval Field', 'Recorded Information'],
    [
      ['Client Name / Organisation', safeText(finalisedBrief?.client_name, '_____________________________')],
      ['Approval Status', safeText(finalisedBrief?.client_approval_status, 'Pending approval')],
      ['Approval Date', safeText(finalisedBrief?.client_approval_date, '_____________________________')],
      ['Signature', '_____________________________'],
      ['Client Comments', safeText(finalisedBrief?.client_comments, ' ')],
    ],
    {
      0: { cellWidth: 56, fontStyle: 'bold' },
      1: { cellWidth: 122, minCellHeight: 10 },
    },
  );
}

export function generateBriefPdfDocument(opts: PdfReportOptions): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    floatPrecision: 2,
    compress: true,
  });

  doc.setProperties({
    title: safeText(
      `${opts.result.project_overview.title} — ${
        opts.reportType === 'internal'
          ? 'Internal Requirement Analysis Report'
          : 'Client Clarification Report'
      }`,
    ),
    subject: 'BriefReady Project Brief & Requirement Clarification',
    creator: 'BriefReady',
    author: 'BriefReady',
  });

  const responseMap = new Map<string, ClientClarificationResponse>();
  for (const r of opts.clarificationResponses || []) {
    responseMap.set(r.question_id, r);
  }

  drawCoverPage(doc, opts, responseMap);

  if (opts.reportType === 'internal') {
    buildInternalReport(doc, opts, responseMap);
  } else {
    buildClientReport(doc, opts, responseMap);
  }

  stampHeadersAndFooters(doc, opts);
  return doc;
}

export function downloadBriefPdf(opts: PdfReportOptions): string {
  const doc = generateBriefPdfDocument(opts);
  const filename = buildPdfFilename(
    opts.result.project_overview.title,
    opts.reportType,
    opts.versionNumber ?? 1,
  );
  doc.save(filename);
  return filename;
}
