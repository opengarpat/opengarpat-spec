# OpenGarPat 0.1 — Specification (working draft)

The key words MUST, MUST NOT, SHOULD and MAY are used as in RFC 2119.

## 1. Scope

An OpenGarPat file describes the flat pattern of one garment style: its pieces,
how each piece changes from size to size, the marks on each piece, the seam
allowance and which edges are sewn together.

Out of scope for 0.1: markers (nesting layouts), 3D simulation data, fabric
physics, costing, and parametric construction (formulas that generate the
pattern). A file stores the result of the pattern work, not the steps.

## 2. File

- A file is a single JSON document (RFC 8259), encoded in UTF-8 without BOM.
- The root is an object. Its first member SHOULD be `"opengarpat"`.
- File extension: **`.ogp`** (Open Garment Pattern).
- Member names are in English, in `camelCase`.
- A reader MUST ignore members it does not know. A writer MUST NOT invent
  members outside `extensions` (section 12).

## 3. Units, axes and numbers

- All lengths are in **millimetres**. `"unit"` MUST be `"mm"`; it exists so a
  file states its unit explicitly.
- Coordinates are Cartesian: **x grows to the right, y grows upward**.
- Angles are in degrees, counter-clockwise, 0° along +x.
- Numbers SHOULD be written with at most 3 decimal places (1 µm).
- Each piece has its own coordinate system. The position of one piece relative
  to another has no meaning.

## 4. Root object

| Member | Type | Required | Meaning |
|---|---|---|---|
| `opengarpat` | string | yes | Version of this specification, `"0.1"` |
| `unit` | string | yes | Always `"mm"` |
| `style` | object | yes | Identification of the style (section 5) |
| `sizeSets` | array | yes | One or more size sets (section 6) |
| `materials` | array | no | Fabrics used by the pieces (section 7) |
| `pieces` | array | yes | The pattern pieces (section 8) |
| `seams` | array | no | Edges sewn together (section 11) |
| `extensions` | object | no | Vendor data (section 12) |

## 5. Style

| Member | Type | Required | Meaning |
|---|---|---|---|
| `name` | string | yes | Style name or reference |
| `description` | string | no | Free text |
| `created` | string | no | ISO 8601 date-time |
| `software` | string | no | Program that wrote the file |

## 6. Size sets

A size set is an ordered list of size names and the base size. A file MAY have
more than one size set, so that pieces of the same style can be graded on
different size ranges (for example a body in S–XL and a collar in two sizes).

| Member | Type | Required | Meaning |
|---|---|---|---|
| `id` | string | yes | Unique among size sets |
| `name` | string | no | Label for people |
| `sizes` | array of string | yes | Size names, from smallest to largest, no repeats |
| `base` | string | yes | The size the geometry is drawn in; MUST be in `sizes` |

A style with no grading has one size set with a single size.

## 7. Materials

| Member | Type | Required | Meaning |
|---|---|---|---|
| `id` | string | yes | Unique among materials |
| `name` | string | yes | Fabric name |
| `color` | string | no | Display colour, `#rrggbb` |

## 8. Pieces

| Member | Type | Required | Meaning |
|---|---|---|---|
| `id` | string | yes | Unique among pieces |
| `name` | string | yes | Piece name |
| `sizeSet` | string | yes | `id` of the size set this piece is graded on |
| `material` | string | no | `id` of a material |
| `quantity` | integer ≥ 1 | no | How many times the piece is cut per garment (default 1) |
| `pair` | boolean | no | `true`: each unit of `quantity` is a left/right pair, the second one mirrored (default `false`) |
| `flipAllowed` | boolean | no | The piece MAY be mirrored when laid on the fabric (default `false`) |
| `rotations` | array of number | no | Rotations allowed when laid on the fabric, in degrees (default `[0]`) |
| `grain` | object | no | Grain line (8.4) |
| `outline` | object | yes | The cut line or the sewing line (8.1) |
| `outlineIs` | string | no | `"sewLine"` (default) or `"cutLine"` (8.3) |
| `segments` | array | no | Division of the outline into edges, with seam allowance and hems (8.3) |
| `seamAllowance` | object | no | Default seam allowance (8.3) |
| `notches` | array | no | Notches on the outline (section 9) |
| `internals` | array | no | Marks inside the piece (section 10) |

### 8.1 Outline

The outline is one closed path:

```json
"outline": { "nodes": [ … ] }
```

- `nodes` has at least 3 nodes. The path runs from each node to the next and
  from the last node back to the first.
- Nodes MAY be listed **clockwise or counter-clockwise**: different programs
  number their points differently, and a file keeps the order of its source.
  A reader MUST accept both. The direction of a given outline is found from
  the sign of its area.
- Everything that refers to "the direction of the outline" (notch distances,
  segments, seams) follows the order of the nodes of that outline, whichever
  way it runs. Everything that refers to a side ("outside", "into the piece")
  is geometric and does not depend on the order.
- A program that needs one particular direction reverses a piece by reversing
  the order of the nodes, swapping `in` and `out` of each node, reversing the
  control points and knots of each spline, swapping `from`/`to` and
  `cornerStart`/`cornerEnd` of each segment and of each seam side, and
  changing the sign of every distance measured along the outline.
- The outline MUST NOT cross itself.

### 8.2 Nodes

| Member | Type | Required | Meaning |
|---|---|---|---|
| `id` | string | yes | Unique inside the piece |
| `x`, `y` | number | yes | Position in the base size |
| `out` | [number, number] | no | Control point leaving this node, **relative to the node** |
| `in` | [number, number] | no | Control point arriving at this node, **relative to the node** |
| `spline` | object | no | Makes the segment leaving this node a B-spline curve (8.2.1) |
| `corner` | boolean | no | `true`: the node is a corner even if the handles are aligned (default: a node is a corner unless it has both `in` and `out`) |
| `grade` | object | no | Movement of the node per size (8.5) |

The segment from node A to the next node B is:

- a **straight line** when A has no `out` and B has no `in`;
- a **cubic Bézier curve** otherwise, with control points `A + A.out` and
  `B + B.in`. A missing handle counts as `[0, 0]`.

- a **B-spline curve** when A has `spline` (8.2.1). A then MUST NOT have `out`
  and B MUST NOT have `in`.

Other curve types (arcs, conics, rational splines) MUST be converted by the
writer to one of the forms above.

#### 8.2.1 B-spline segments

Some CAD systems store curves as B-splines. They can be written as they are,
without conversion:

```json
{ "id": "n1", "x": 0, "y": 0,
  "spline": { "degree": 3, "points": [[20, -15], [50, -25], [80, -15]], "knots": [0.5] } }
```

The segment from this node A to the next node B is a non-rational B-spline,
**clamped** at both ends (it starts exactly at A and ends exactly at B).

| Member | Type | Required | Meaning |
|---|---|---|---|
| `degree` | integer, 2 or 3 | yes | Degree of the curve |
| `points` | array of [x, y] | yes | Interior control points, in **absolute piece coordinates**, in order from A to B. The full control polygon is A, `points`…, B |
| `knots` | array of number | no | Interior knots, each strictly between 0 and 1, in non-decreasing order |
| `grade` | object | no | Offsets of the interior control points per size (below) |

- With `n` control points in total (`points` plus the two end nodes), `n` MUST
  be at least `degree + 1`, and the number of interior knots is
  `n − degree − 1`. The full knot vector is `degree + 1` zeros, the interior
  knots, and `degree + 1` ones.
- When `knots` is omitted the interior knots are uniform: `k / (m + 1)` for
  `k = 1 … m`, with `m = n − degree − 1`.
- A spline with no interior knot (`n = degree + 1`) is a single Bézier curve
  of that degree.
- Curves of degree higher than 3 MUST be converted by the writer.
- **Grading.** The end nodes move by their own `grade`. The interior control
  points of size `s` are, when `spline.grade[s]` is present, the base points
  plus the offsets listed there (one `[dx, dy]` per point). Otherwise they
  follow the end nodes by the similarity transform (translation, rotation and
  uniform scale) that takes the base positions of A and B to their positions
  in size `s`. If A and B coincide in the base size, the points move by A's
  offset.
- A reader that only draws cubic Béziers can convert a clamped B-spline of
  degree 2 or 3 exactly, by knot insertion.

### 8.3 Segments, seam allowance and hems

The outline of a piece is divided into **segments**. A segment is a stretch of
the outline, from one node to another, that is treated as one edge of the
garment: it is sewn to another edge, turned up as a hem, placed on the fold of
the fabric or left as it is. Seam allowance, hems and seams (section 11) are
all stated per segment.

```json
"segments": [
  { "id": "side",   "from": "n2", "to": "n3", "kind": "seam", "allowance": 10 },
  { "id": "top",    "from": "n3", "to": "n4", "kind": "seam", "allowance": 10 },
  { "id": "centre", "from": "n4", "to": "n1", "kind": "fold" },
  { "id": "bottom", "from": "n1", "to": "n2", "kind": "hem",  "allowance": 20, "folds": 2,
    "cornerStart": "mirror", "cornerEnd": "mirror" }
]
```

| Member | Type | Required | Meaning |
|---|---|---|---|
| `id` | string | yes | Unique inside the piece |
| `name` | string | no | Label for people ("side seam", "armhole") |
| `from`, `to` | string | yes | Node ids; the segment runs from `from` to `to` in the direction of the outline. `from` equal to `to` means the whole outline |
| `kind` | string | no | `"seam"` (default), `"hem"`, `"fold"` or `"raw"` (below) |
| `allowance` | number ≥ 0 | no | Width added outside the sewing line, in mm. For a hem, the depth of one turn. Default: `seamAllowance.default`, or 0 |
| `folds` | integer ≥ 1 | no | Hems only: how many times the edge is turned (default 1). The fabric added is `allowance × folds` |
| `cornerStart`, `cornerEnd` | string | no | How the allowance of this segment is finished at its first and at its last node (below) |

Kinds:

- `"seam"`: the edge is sewn to another edge. `allowance` is the seam
  allowance.
- `"hem"`: the edge is turned to the inside of the garment and stitched.
- `"fold"`: the edge lies on the fold of the fabric. It has no allowance; the
  cut piece is the outline mirrored across this segment, which MUST be a
  straight line.
- `"raw"`: the edge is cut exactly on the outline and gets no allowance
  (bound, overlocked or left raw).

Corners (`cornerStart`, `cornerEnd`). Each segment states how its own allowance
ends at each of its two ends, so the meaning does not depend on the direction
of the outline:

- `"sharp"` (default): the allowance line is extended until it meets the
  allowance line of the neighbouring segment.
- `"bevel"`: as `"sharp"`, with the point cut off.
- `"square"`: each allowance ends perpendicular to its own edge.
- `"mirror"`: the end of the allowance mirrors the outline across this
  segment's sewing line, so that it matches the piece when turned (used on
  hems).

Rules:

- When `segments` is present it MUST cover the whole outline: listed in the
  order of the outline, each segment starting at the node where the previous
  one ends, the last one ending where the first one starts.
- A piece without `segments` is a single segment of kind `"seam"` with the
  default allowance.
- `"seamAllowance": { "default": 10 }` gives the allowance of segments that do
  not state their own.
- `outlineIs` says what the outline represents: `"sewLine"` (default; the cut
  line is the outline plus the allowances) or `"cutLine"` (the outline already
  includes the allowances, which then tell how far inside the sewing line
  runs).

### 8.4 Grain line

```json
"grain": { "from": [50, 20], "to": [50, 80] }
```

A straight segment in piece coordinates. The direction `from` → `to` is the
direction of the fabric length (warp).

### 8.5 Grading

Grading is stored on the nodes. `grade` maps a size name to the node's
**offset from its base-size position**, in millimetres:

```json
{ "id": "n2", "x": 100, "y": 0, "grade": { "S": [-5, 0], "L": [5, 0], "XL": [10, 0] } }
```

- The position of the node in size `s` is `(x + grade[s][0], y + grade[s][1])`.
- Offsets are absolute from the base size, **not** steps between neighbouring
  sizes. `"XL": [10, 0]` above means 10 mm from the base, not 10 mm from L.
- A size missing from `grade` (and the base size, always) has offset `[0, 0]`.
- Size names in `grade` MUST belong to the piece's size set.
- Handles keep their relative value in every size unless the node also has
  `gradeHandles`, with the same shape: `{ "L": { "in": [dx, dy], "out": [dx, dy] } }`,
  giving the handle value for that size.

To obtain a piece in size `s`, a reader moves every node by its offset and
rebuilds the segments. Elements positioned by reference to the outline
(notches, section 9) follow it.

## 9. Notches

A notch is a mark on the outline.

| Member | Type | Required | Meaning |
|---|---|---|---|
| `id` | string | yes | Unique inside the piece |
| `shape` | string | no | `"slit"` (default), `"v"`, `"t"`, `"u"`, `"box"` |
| `depth` | number | no | Depth into the piece, mm (default 5) |
| `width` | number | no | Width at the outline, for shapes that have one, mm |
| `angle` | number | no | Rotation away from perpendicular to the outline, degrees, counter-clockwise (default 0) |
| `at` | object | yes | Where the notch is (below) |

Position (`at`):

```json
"at": { "node": "n1", "distance": 30 }
```

- `node`: the reference node.
- `distance`: length measured **along the outline** from the reference node, in
  the direction of the outline. A negative value measures against it. `0` puts
  the notch on the node.
- `mode`: how the notch behaves when the piece is graded:
  - `"fixed"` (default): the same distance in every size;
  - `"proportional"`: the distance keeps the same proportion of the length
    between `node` and `toNode` (`toNode` is then required);
  - `"perSize"`: the distance of each size is given in `distances`, a map from
    size name to distance; sizes not listed use `distance`.

## 10. Internal marks

Each entry of `internals` has an `id`, unique inside the piece, and a `type`:

| `type` | Extra members | Meaning |
|---|---|---|
| `"drill"` | `x`, `y`, `diameter`? | Drill hole |
| `"button"` | `x`, `y`, `diameter` | Button position |
| `"buttonhole"` | `x`, `y`, `length`, `angle`? | Buttonhole, centred on x, y |
| `"line"` | `nodes`, `closed`?, `purpose`?, `lineStyle`? | Internal line, same node rules as 8.2 |
| `"fold"` | `from`, `to`, `lineStyle`? | Fold line inside the piece: the fabric is folded along it when the garment is made. For an edge placed on the fold of the fabric when cutting, use a segment of kind `"fold"` (8.3) |
| `"text"` | `x`, `y`, `text`, `height`?, `angle`? | Annotation |

- `purpose` of a `"line"` is one of `"sew"`, `"cut"`, `"mark"` (default),
  `"dart"`, `"pleat"`.
- `lineStyle` says how a `"line"` or `"fold"` is drawn: `"solid"` (default),
  `"dashed"`, `"dotted"` or `"dashDot"`. It is a drawing convention only: the
  meaning of the line comes from `purpose`, never from its style. Dash lengths
  are left to the program that draws.
- Marks with `x`, `y` MAY carry `grade`, with the same meaning as on nodes.
  Nodes of an internal line carry their own `grade`.

## 11. Seams

A seam joins a stretch of one outline to a stretch of another (or of the same
piece). Each side is either a whole segment or a stretch between two nodes:

```json
{
  "id": "s1",
  "a": { "piece": "front", "segment": "side" },
  "b": { "piece": "back",  "from": "n5", "to": "n4", "reversed": true },
  "type": "plain"
}
```

- A side has `piece` and either `segment` (a segment id of that piece) or
  `from` and `to` (node ids, running in the direction of the outline).
- The start of side `a` is sewn to the start of side `b`. To match a side from
  its end to its start, set `"reversed": true` on it.
- `type` is free text in 0.1 (`"plain"`, `"overlock"`, …).
- The two sides MAY have different lengths (ease, gathering).
- A segment of kind `"hem"`, `"fold"` or `"raw"` SHOULD NOT take part in a
  seam.

## 12. Extensions

```json
"extensions": { "com.example.cad": { "anything": true } }
```

- `extensions` MAY appear on the root, on a piece, on a node, on a notch, on
  an internal mark and on a seam.
- Each key is a name controlled by whoever defines it, in reverse domain form.
- An extension MUST NOT change the meaning of standard members. A file MUST
  remain correct when every `extensions` object is removed.
- A reader SHOULD keep the extensions it does not understand when it writes
  the file back.

## 13. Conformance

- A **file** conforms when it passes the JSON Schema of this version and the
  rules in this document.
- A **reader** conforms when it loads every file of the reference set
  (see `conformance/`) and reports the expected values.
- A **writer** conforms when the files it writes conform and, for the reference
  set, a load-then-save round trip yields the same values within 0.01 mm.

## 14. Versioning

`opengarpat` is `"major.minor"`. A minor version only adds optional members. A
reader of version `x.y` MUST accept any file `x.z`, ignoring what it does not
know. A change that breaks older readers increments the major number.
