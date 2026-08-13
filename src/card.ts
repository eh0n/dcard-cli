import type { DatasetStats } from './stats.ts';

export interface CardOptions {
  name: string;
  source: string;
  top: number;
}

function escapeCell(value: string): string {
  return value.replaceAll('|', '&#124;').replaceAll('\n', ' ').replaceAll('\r', ' ');
}

function percent(count: number, total: number): string {
  if (total === 0) return '0.0%';
  return `${((count / total) * 100).toFixed(1)}%`;
}

export function renderCard(stats: DatasetStats, options: CardOptions): string {
  const lines: string[] = [];
  const top = Math.max(1, options.top);
  lines.push(`# Dataset Card: ${options.name}`, '');
  lines.push(`Source: \`${escapeCell(options.source)}\``, '');
  lines.push('## Summary', '');
  lines.push(`- Rows: ${stats.rows}`);
  lines.push(`- Fields: ${stats.fields.length}`);
  lines.push(`- Labels: ${stats.labels.length}`);
  lines.push(`- Rows without labels: ${stats.rowsWithoutLabels}`);
  lines.push(`- Malformed lines skipped: ${stats.badLines}`, '');
  lines.push('## Schema', '');
  lines.push('| Field | Present | Missing | Types |');
  lines.push('| --- | ---: | ---: | --- |');
  if (stats.fields.length === 0) {
    lines.push('| _none_ | 0 | 0 | - |');
  } else {
    for (const field of stats.fields) {
      lines.push(`| ${escapeCell(field.field)} | ${field.present} | ${field.missing} | ${field.types.join(', ')} |`);
    }
  }
  lines.push('', '## Label Distribution', '');
  if (stats.labels.length === 0) {
    lines.push('No labels detected.');
  } else {
    lines.push('| Label | Count | Share |');
    lines.push('| --- | ---: | ---: |');
    const totalLabels = stats.labels.reduce((sum, item) => sum + item.count, 0);
    for (const item of stats.labels.slice(0, top)) {
      lines.push(`| ${escapeCell(item.label)} | ${item.count} | ${percent(item.count, totalLabels)} |`);
    }
    if (stats.labels.length > top) {
      lines.push('', `_${stats.labels.length - top} more labels omitted by --top._`);
    }
  }
  lines.push('', '## Notes', '');
  lines.push('Counts come from parsed JSON objects. Arrays and null values count as present fields.');
  lines.push('');
  return lines.join('\n');
}
