# Fastest Nested JSON Flattener to Dotted CSV

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/marzukymavlogig-cloud/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/marzukymavlogig-cloud/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Bounty: https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce

## How it works

`main.ts` (plain JavaScript, Node 22 standard library only) reads the
JSON array of objects from the only file in `/input` and writes the
deterministic CSV table to `/output/<id>.out`. Nested plain objects
flatten to dotted keys (`a.b.c`), arrays stay compact JSON strings,
null and missing fields are empty cells, the header is every unique
column name in JavaScript's default (UTF-16) sort order, input row
order is preserved, and a field is quoted exactly when it holds a
comma, a double quote, LF or CR, with inner quotes doubled. Every
line, header included, ends with one LF.

Speed comes from letting native `JSON.parse` do the parsing, then a
segment trie that interns each dotted column once (so repeated paths
never rebuild their dotted name, while a dotted key and the same
nested path still share one column), null-prototype maps so
`__proto__` and `constructor` are ordinary keys, flat parallel cell
arrays, quote checks skipped for numbers and booleans, and one dense
joined write.

## Run

```sh
node main.ts            # reads /input/<id>.in, writes /output/<id>.out
node main.ts < sample.txt   # no /input: stdin -> stdout (public sample)
```

The public sample produces, byte for byte:

```text
active,id,user.age,user.name
,1,30,Ada
true,2,,"Bob, Jr."
```

## Verification and timing

Checked against an independent slow reference implementation on the
official sample (byte-exact), hand-written edges (empty input and
rows, empty nested objects, arrays of objects, exponent numbers,
booleans, null, unicode/emoji keys, `__proto__`/`constructor` keys,
dotted-key collisions, quotes/newlines/CR/tabs, 30-deep nesting, JSON
escapes, mixed shapes, missing columns) and 300 seeded fuzz cases:
313/313 identical.

Local timing, median of 5 whole-process runs including Node start-up
on this machine:

| dataset | input | output | median |
| --- | ---: | ---: | ---: |
| log, 5,000 rows | 656,781 B | 306,831 B | 194.4 ms |
| wide sparse, 1,100 rows / ~300 columns | 106,886 B | 102,725 B | 151.3 ms |
| arrays, 400 rows | 94,571 B | 94,576 B | 132.5 ms |
| deep nesting, 1,100 rows | 367,381 B | 65,447 B | 159.0 ms |
