# Accessibility verification

This review covers the judge demo with synthetic documents. It checks keyboard operation, focus, a narrow touch layout, and the accessibility tree around evidence. It is not a full conformance audit.

## Replay the keyboard flow

1. Open the site or run `node serve.mjs` and open the local URL.
2. Press **Tab** to **Run judge demo** and **Space** to load the packet. When the checks finish, focus moves to the packet status if you stayed on the demo button.
3. Tab to **See document evidence for Class 10 marksheet** and press **Enter**. The evidence disclosure opens and receives focus.
4. Tab to **Open original image** and press **Space**. Check that the extracted text remains visible beside the preview. Press **Shift+Tab** to return to the evidence summary.
5. Follow **Back to demo findings**. Focus returns to the matching evidence link.
6. Repeat for college admission proof. Select **Try the corrected receipt** and check that focus reaches the updated evidence if you stayed on that action. Open page 1 and verify the quoted academic year.
7. Return to the findings, confirm the bank scan still asks for review and has an official-source link, then select **Clear packet**. The previews and sample results are removed.

## Checks used in this review

- Sequential keyboard navigation, reverse tabbing, focus visibility, and keeping focus when status changes.
- Touch navigation at narrow Firefox and Pixel 7 emulation widths.
- Accessible names for evidence and citations, a text excerpt alongside the image, and status messages for rendering and packet progress.
- Automated axe checks in the populated judge flow. A clean scan applies only to the tested states and rules.

The Firefox desktop keyboard run and the 360 px Firefox touch run used Firefox 146.0.1 through Playwright. The Pixel 7 profile used Edge. Each run checked the source links, both evidence previews, receipt replacement, and reset. The desktop run also checked reverse tabbing and the focus indicator. The automated scan found zero violations in the tested states.

The touch checks used browser emulation on Windows. A physical phone and a spoken screen reader session were outside this verification.

[WCAG focus order](https://www.w3.org/WAI/WCAG22/Understanding/focus-order.html) · [WCAG status messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)
