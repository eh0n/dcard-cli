# dcard-cli

Dataset cards from JSONL, without a notebook detour. The CLI reads local files or HTTP(S) URLs, counts fields and labels, then writes a Markdown card.

## Behavior

- Parses one JSON object per line; blank lines are ignored.
- Skips malformed or non-object lines and reports the count.
- Detects labels from `label`, `labels`, `target`, or `class`.
- Accepts string labels and string arrays; other label types are ignored.
- Counts `null` and arrays as present fields.
- `--top` limits label rows; the rest are summarized as omitted.
- Escapes pipes and newlines inside Markdown table cells.

## Usage

```sh
node --experimental-strip-types src/cli.ts data.jsonl --out CARD.md
node --experimental-strip-types src/cli.ts https://host/data.jsonl --out CARD.md --name reviews --top 5
```

Output starts like this:

```md
# Dataset Card: reviews

Source: `data.jsonl`

## Summary

- Rows: 128
- Fields: 4
- Labels: 2
- Rows without labels: 3
- Malformed lines skipped: 1
```

## Caveats

- Remote sources are buffered in memory before parsing.
- Label detection is heuristic, not schema-driven.
- Field types are JSON-level types only.
- The card is deterministic except for the source text you pass.

## Tests

```sh
npm test
```
