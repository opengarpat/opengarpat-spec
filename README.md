# OpenGarPat — Open Garment Pattern

**Status: private working draft, version 0.1. Nothing here is stable yet.**

OpenGarPat is an open, vendor-neutral file format for garment patterns. One JSON
file (extension `.ogp`) carries the pieces of a style with real curves, grading, notches, internal
marks, seam allowance and the seams that join the pieces, each with an explicit
meaning.

## Why

Pattern data moves between programs today either in closed formats that only
their own program opens, or in exchange formats that flatten curves into short
lines, keep grading in a separate file and carry no meaning ("a line on layer
14" instead of "a notch"). OpenGarPat aims to be:

- **Complete:** geometry, grading, marks, seam allowance and seams in one file.
- **Explicit:** every element says what it is. Software and AI tools can read
  a pattern without guessing.
- **Simple:** plain JSON, millimetres, one small schema.
- **Neutral:** no vendor owns it; vendor-specific data goes in a namespaced
  `extensions` object and never changes the meaning of the standard fields.

## Contents

| Path | What it is |
|---|---|
| [spec/opengarpat-0.1.md](spec/opengarpat-0.1.md) | The specification |
| [schema/opengarpat-0.1.schema.json](schema/opengarpat-0.1.schema.json) | JSON Schema for a file |
| [examples/](examples/) | Small files, each one showing a single feature |
| [conformance/](conformance/README.md) | The reference set and how to build a converter from any other format |
| [conformance/AI-GUIDE.md](conformance/AI-GUIDE.md) | Instructions to hand to an AI assistant that will write a converter |
| [conformance/redraw/](conformance/redraw/README.md) | Sheets, pictures and plotter files to redraw the reference set in another program |
| [tools/validate.js](tools/validate.js) | Validator: is this a correct file? (Node.js, no dependencies) |
| [tools/compare.js](tools/compare.js) | Comparator: do two files hold the same pattern? Differences in mm |
| [OPEN-QUESTIONS.md](OPEN-QUESTIONS.md) | Decisions still to be made |

## Quick look

```json
{
  "opengarpat": "0.1",
  "unit": "mm",
  "style": { "name": "Square" },
  "sizeSets": [{ "id": "main", "sizes": ["M"], "base": "M" }],
  "pieces": [{
    "id": "p1",
    "name": "SQUARE",
    "sizeSet": "main",
    "quantity": 1,
    "outline": {
      "nodes": [
        { "id": "n1", "x": 0,   "y": 0 },
        { "id": "n2", "x": 100, "y": 0 },
        { "id": "n3", "x": 100, "y": 100 },
        { "id": "n4", "x": 0,   "y": 100 }
      ]
    }
  }]
}
```

## Validate a file

```
node tools/validate.js examples/*.ogp
```

The validator checks the file against the schema and then checks the rules a
schema cannot express (references between elements, sizes, geometry).

## Compare two files

```
node tools/compare.js reference.ogp candidate.ogp
```

The comparator reports every difference between a candidate file (for example
the output of a converter) and a reference file, with the deviation in
millimetres. Ids, the position of each piece, the number of nodes and their
direction (clockwise or not) are free;
shapes, sizes, marks, segments and seams must match within 0.01 mm.

## License

Not chosen yet. See [OPEN-QUESTIONS.md](OPEN-QUESTIONS.md).
