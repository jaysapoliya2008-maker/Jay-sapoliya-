import {
  Category,
  CsvImportResult,
  CsvRejectedRow,
  EXPENSE_CATEGORIES,
  Subscription,
  Transaction,
  TransactionType,
} from '../types/finance';
import { isValidYMD } from './dates';
import { minorToCsvString, parseAmountToMinor } from './money';

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Prevents spreadsheet formula injection (=, +, -, @, tab, CR) on CSV export.
 */
export function sanitizeCsvCell(value: string): string {
  const str = String(value ?? '');
  const trimmedLeading = str.replace(/^[ ]+/, '');
  let safe = str;
  if (
    trimmedLeading.length > 0 &&
    ['=', '+', '-', '@', '\t', '\r'].includes(trimmedLeading[0])
  ) {
    safe = `'${str}`;
  } else if (str.length > 0 && ['=', '+', '-', '@', '\t', '\r'].includes(str[0])) {
    safe = `'${str}`;
  }
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

function formatNumericCell(numStr: string): string {
  // Numeric amounts from integer minor units are strictly positive digits/dot.
  if (/[",\r\n]/.test(numStr)) {
    return `"${numStr.replace(/"/g, '""')}"`;
  }
  return numStr;
}

export function exportTransactionsToCsv(transactions: Transaction[]): string {
  const header = ['date', 'type', 'category', 'amount', 'note'].join(',');
  const sorted = [...transactions].sort((a, b) =>
    a.date === b.date ? a.id.localeCompare(b.id) : b.date.localeCompare(a.date)
  );
  const lines = sorted.map((t) =>
    [
      sanitizeCsvCell(t.date),
      sanitizeCsvCell(t.type),
      sanitizeCsvCell(t.category),
      formatNumericCell(minorToCsvString(t.amount)),
      sanitizeCsvCell(t.note),
    ].join(',')
  );
  return [header, ...lines].join('\r\n');
}

export function exportSubscriptionsToCsv(subscriptions: Subscription[]): string {
  const header = ['name', 'amount', 'cycle', 'category', 'nextRenewalDate', 'status'].join(',');
  const sorted = [...subscriptions].sort((a, b) =>
    a.nextRenewalDate.localeCompare(b.nextRenewalDate)
  );
  const lines = sorted.map((s) =>
    [
      sanitizeCsvCell(s.name),
      formatNumericCell(minorToCsvString(s.amount)),
      sanitizeCsvCell(s.cycle),
      sanitizeCsvCell(s.category),
      sanitizeCsvCell(s.nextRenewalDate),
      sanitizeCsvCell(s.status),
    ].join(',')
  );
  return [header, ...lines].join('\r\n');
}

export function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Full RFC 4180 CSV parser supporting quotes, escaped quotes, commas in quotes,
 * and CRLF/LF newlines inside or outside quoted cells.
 */
export function parseCsvRows(input: string): { rowNumber: number; cells: string[]; raw: string }[] {
  const clean = input.replace(/^\uFEFF/, '');
  const rows: { rowNumber: number; cells: string[]; raw: string }[] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  let rowStartLine = 1;
  let currentLine = 1;
  let rawLine = '';

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      rawLine += ch;
      if (ch === '"') {
        if (next === '"') {
          field += '"';
          rawLine += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        if (ch === '\n') currentLine += 1;
        field += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
        rawLine += ch;
      } else if (ch === ',') {
        row.push(field);
        field = '';
        rawLine += ch;
      } else if (ch === '\r' && next === '\n') {
        row.push(field);
        field = '';
        if (row.some((c) => c.trim().length > 0)) {
          rows.push({ rowNumber: rowStartLine, cells: row, raw: rawLine });
        }
        row = [];
        rawLine = '';
        i += 1;
        currentLine += 1;
        rowStartLine = currentLine;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field);
        field = '';
        if (row.some((c) => c.trim().length > 0)) {
          rows.push({ rowNumber: rowStartLine, cells: row, raw: rawLine });
        }
        row = [];
        rawLine = '';
        currentLine += 1;
        rowStartLine = currentLine;
      } else {
        field += ch;
        rawLine += ch;
      }
    }
  }

  // Final row
  if (field.length > 0 || row.length > 0 || inQuotes) {
    row.push(field);
    if (row.some((c) => c.trim().length > 0)) {
      rows.push({ rowNumber: rowStartLine, cells: row, raw: rawLine });
    }
  }

  return rows;
}

function transactionSignature(
  date: string,
  type: TransactionType,
  category: Category,
  amountMinor: number,
  note: string
): string {
  return [date.trim(), type, category, String(amountMinor), note.trim()].join('\u0000');
}

function normalizeCategory(raw: string): Category | null {
  const lower = raw.trim().toLowerCase();
  if (lower === 'income') return 'Income';
  for (const cat of EXPENSE_CATEGORIES) {
    if (cat.toLowerCase() === lower) return cat;
  }
  return null;
}

export function importTransactionsFromCsv(
  csvText: string,
  existingTransactions: Transaction[]
): CsvImportResult {
  const parsed = parseCsvRows(csvText);
  if (parsed.length === 0) {
    return {
      importedTransactions: [],
      importedCount: 0,
      skippedCount: 0,
      rejectedRows: [{ rowNumber: 1, raw: '', reason: 'CSV file is empty.' }],
    };
  }

  const headerCells = parsed[0].cells.map((c) => c.trim().toLowerCase());
  const required = ['date', 'type', 'category', 'amount', 'note'] as const;
  const colIdx: Record<(typeof required)[number], number> = {
    date: headerCells.indexOf('date'),
    type: headerCells.indexOf('type'),
    category: headerCells.indexOf('category'),
    amount: headerCells.indexOf('amount'),
    note: headerCells.indexOf('note'),
  };

  const missing = required.filter((col) => colIdx[col] === -1);
  if (missing.length > 0) {
    return {
      importedTransactions: [],
      importedCount: 0,
      skippedCount: 0,
      rejectedRows: [
        {
          rowNumber: parsed[0].rowNumber,
          raw: parsed[0].raw,
          reason: `Missing required header column(s): ${missing.join(', ')}. Expected: date, type, category, amount, note.`,
        },
      ],
    };
  }

  const existingSet = new Set<string>(
    existingTransactions.map((t) =>
      transactionSignature(t.date, t.type, t.category, t.amount, t.note)
    )
  );
  const importedTransactions: Transaction[] = [];
  const rejectedRows: CsvRejectedRow[] = [];
  let skippedCount = 0;

  for (let i = 1; i < parsed.length; i += 1) {
    const entry = parsed[i];
    const getCell = (col: (typeof required)[number]) => (entry.cells[colIdx[col]] ?? '').trim();

    const dateVal = getCell('date');
    const typeRaw = getCell('type').toLowerCase();
    const categoryRaw = getCell('category');
    const amountRaw = getCell('amount');
    // Unescape formula-protection leading quote only if it came from safe export?
    // Keep note faithful to the CSV cell so importing the same CSV twice matches exactly.
    const noteVal = getCell('note');

    const reasons: string[] = [];

    if (!isValidYMD(dateVal)) {
      reasons.push(`Invalid date "${dateVal || '(empty)'}" (expected real YYYY-MM-DD)`);
    }

    let txType: TransactionType | null = null;
    if (typeRaw === 'expense' || typeRaw === 'income') {
      txType = typeRaw;
    } else {
      reasons.push(`Invalid type "${typeRaw || '(empty)'}" (must be expense or income)`);
    }

    const cat = normalizeCategory(categoryRaw);
    if (!cat) {
      reasons.push(
        `Invalid category "${categoryRaw || '(empty)'}" (allowed: Food, Travel, Rent, Shopping, Bills, Other, Income)`
      );
    } else if (txType === 'income' && cat !== 'Income') {
      reasons.push(`Income transactions must use category "Income" (got "${cat}")`);
    } else if (txType === 'expense' && cat === 'Income') {
      reasons.push('Expense transactions cannot use category "Income"');
    }

    const amountMinor = parseAmountToMinor(amountRaw);
    if (amountMinor === null || amountMinor <= 0) {
      reasons.push(`Invalid amount "${amountRaw || '(empty)'}" (must be a number > 0 with at most 2 decimals)`);
    }

    if (reasons.length > 0 || !txType || !cat || amountMinor === null) {
      rejectedRows.push({
        rowNumber: entry.rowNumber,
        raw: entry.raw,
        reason: reasons.join('; '),
      });
      continue;
    }

    const sig = transactionSignature(dateVal, txType, cat, amountMinor, noteVal);
    if (existingSet.has(sig)) {
      skippedCount += 1;
      continue;
    }

    existingSet.add(sig);
    importedTransactions.push({
      id: createId('tx'),
      date: dateVal,
      type: txType,
      category: cat,
      amount: amountMinor,
      note: noteVal,
      recurring: false,
    });
  }

  return {
    importedTransactions,
    importedCount: importedTransactions.length,
    skippedCount,
    rejectedRows,
  };
}
