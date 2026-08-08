export interface DatasetRow {
  [key: string]: unknown;
}

export interface LabelCount {
  label: string;
  count: number;
}

export interface FieldStat {
  field: string;
  present: number;
  missing: number;
  types: string[];
}

export interface DatasetStats {
  rows: number;
  fields: FieldStat[];
  labels: LabelCount[];
  rowsWithoutLabels: number;
  badLines: number;
}

const LABEL_KEYS = ['label', 'labels', 'target', 'class'];

export function parseJsonl(text: string): { rows: DatasetRow[]; badLines: number } {
  const rows: DatasetRow[] = [];
  let badLines = 0;
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
    if (line.length === 0) continue;
    try {
      const value: unknown = JSON.parse(line);
      if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
        rows.push(value as DatasetRow);
      } else {
        badLines += 1;
      }
    } catch {
      badLines += 1;
    }
  }
  return { rows, badLines };
}

export function labelsFromRow(row: DatasetRow): string[] {
  for (const key of LABEL_KEYS) {
    const value = row[key];
    if (typeof value === 'string') {
      const label = value.trim();
      if (label.length > 0) return [label];
    }
    if (Array.isArray(value)) {
      const labels = value
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.trim())
        .filter((item) => item.length > 0);
      if (labels.length > 0) return labels;
    }
  }
  return [];
}

function valueType(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

export function summarize(rows: DatasetRow[], badLines = 0): DatasetStats {
  const fieldMap = new Map<string, { present: number; types: Set<string> }>();
  const labelMap = new Map<string, number>();
  let rowsWithoutLabels = 0;

  for (const row of rows) {
    for (const [field, value] of Object.entries(row)) {
      if (value === undefined) continue;
      const entry = fieldMap.get(field) ?? { present: 0, types: new Set<string>() };
      entry.present += 1;
      entry.types.add(valueType(value));
      fieldMap.set(field, entry);
    }

    const labels = labelsFromRow(row);
    if (labels.length === 0) {
      rowsWithoutLabels += 1;
      continue;
    }
    for (const label of labels) {
      labelMap.set(label, (labelMap.get(label) ?? 0) + 1);
    }
  }

  const fields = [...fieldMap.entries()]
    .map(([field, entry]) => ({
      field,
      present: entry.present,
      missing: rows.length - entry.present,
      types: [...entry.types].sort(),
    }))
    .sort((a, b) => b.present - a.present || a.field.localeCompare(b.field));

  const labels = [...labelMap.entries()]
    .map(([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));

  return { rows: rows.length, fields, labels, rowsWithoutLabels, badLines };
}
