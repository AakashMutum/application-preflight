# Contributing

For an ordinary bug, open a GitHub issue with the browser and version, expected and actual behavior, and the steps to see it. Use a bundled or fictional fixture. Avoid publishing real application files, personal data, or screenshots that contain them. Use the [security policy](SECURITY.md) for a vulnerability or possible data exposure.

## Run the project locally

Use Node.js 20 or newer. From the repo root, run:

```sh
node --test
node serve.mjs
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). Replay the [judge walkthrough](JUDGES.md) for changes to packet selection, OCR, evidence or navigation. The [accessibility guide](docs/accessibility.md) documents the keyboard flow.

## Submit a focused change

- Changes to scholarship rules should cite the exact official requirement and include the expected result for readable, missing or unclear evidence.
- Keep the existing baseline ZIPs frozen so results remain comparable. Use a separate fictional fixture for a new case.
- Summarize how you checked the change in the pull request. For UI changes, include a screenshot using fictional data.

[Code of conduct](CODE_OF_CONDUCT.md)
