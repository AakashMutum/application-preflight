# Fixture verification

Each delivered ZIP contains seven files. The fourteen files have distinct SHA-256 digests. They use separate fictional identities, different document layouts and scan treatments, and matching defect categories. Browser verification used the extracted ZIP entries rather than the sample files for the judge demo.

| Keyed issue | Packet A checker result | Packet B checker result |
| --- | --- | --- |
| File size | Flagged the 29.6 KB photograph | Flagged the 29.8 KB signature |
| Wrong class | Asked for class review. The evidence panel says OCR could not verify a heading. | Flagged the Class 10 heading in the Class 12 slot and showed the OCR line |
| Applicant name | Grouped the wrong marksheet separately from the documents that agreed | Grouped the wrong marksheet separately from the documents that agreed |
| Academic year | Flagged the missing year on the tuition receipt and labeled the receipt heading as context | Sent the conflict to manual review and quoted both year lines from page 1 |
| Bank proof | Reported too little reliable text | Recognized some text and left the bank fields for review |

The expected marksheet in the other class slot passed in both packets. Each document result had an official-source link. These observations describe the checker, not participant performance. No participant times, hit rates, or false flags were recorded.
