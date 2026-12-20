# Security policy

Use [GitHub private vulnerability reporting](https://github.com/AakashMutum/application-preflight/security/advisories/new) for a security issue affecting the live site or current `main` branch. Include the commit or URL, browser version, impact and a description using fictional data. Keep real applicant files, credentials and personal information out of the report. Avoid opening a public issue with vulnerability details. Use the [contribution guide](CONTRIBUTING.md) for ordinary bugs.

## Document handling

The site host serves the application, bundled libraries and fictional samples. Selected documents are read and processed in the browser. The application has no endpoint for uploading applicant documents and does not save the packet between visits. A citation opens the Foundation's site in a separate tab. Ordinary static asset requests still go to the host.

Real Aadhaar cards, bank records and marksheets are sensitive. Use the fictional fixtures for bug reports, screen recordings and screenshots. The checker surfaces findings for review. Its output does not authenticate documents or determine eligibility.

[Architecture and data flow](docs/ARCHITECTURE.md) · [Bundled dependency notices](THIRD-PARTY-NOTICES.md)
