# Verified CLI example

Run the bundled synthetic case from the repository root.

```sh
node replay.mjs --summary
```

## Output

```json
{
  "progress": 1,
  "text": 2,
  "complete": 1,
  "error": 0
}
```

## Automation

`--summary` — Print one terminal summary with event counts and preserve the failure exit status for interrupted reviews.
