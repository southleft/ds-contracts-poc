1. 2026-12-03 — Broken: five-component functional round-trip acceptance is incomplete. Button, TextField and AccordionItem behavior retention remain unproved; outside-user completion is also unverified. PR #649 merged the bounded control repairs, #650 native Button input transport, and #651 explicit spinner capture, #652 state-preview retention and #653 disabled drawing without duplicate cases, and #654 observed SVG paint/alignment after independent review and exact-candidate gates. The owner expanded the trial to Checkbox, Switch, Button, TextField and AccordionItem before tester handoff.
2. Outside users: zero in this rehearsal; the historical total was not reverified. Original browser interactions were exercised for all five practice components. The generated six-state Checkbox retained native keyboard, controlled/uncontrolled state, mixed state and callbacks with both glyph dependencies. The source TextField's missing native disabled/required attributes were repaired; that is not generated TextField acceptance.
3. Coverage / in-grammar first pass / raw first pass / font-blocked: no held-out reading in either direction. Prepared Checkbox image/content/font checks passed 6/6; these are regression checks, not accuracy progress. Switch passed both prepared variants and actual-package keyboard/state checks after native role, zero-height spacer and hidden fill sizing repairs; hidden template fields remain explicitly unobserved in source.
4. Spend against cap: provider spend is unavailable here; totals against the $2,400 project cap and $400 weekly limit remain owner-supplied.
5. Top three named misses: Button public behavior retention; TextField input/placeholder retention; AccordionItem trigger/state/child-slot retention. The frozen checker and its thresholds are unchanged. The expanded examples require explicit behavior conventions; appearance checks alone do not prove interaction equivalence.

Current step: November 25's signed one-component approach and the owner's December 3 request for five working component round trips. GOAL.md is unchanged; no held-out material was accessed.

- [x] Complete same-Mac new-tester setup rehearsal and merge onboarding repairs (#648).
- [x] Exercise original Checkbox, Switch, Button, TextField and AccordionItem interactions in the browser.
- [x] Generate Checkbox from a fresh six-state native set and exercise its actual package, including controlled mixed state.
- [x] Repair native disabled/required behavior in the source TextField and verify keyboard skip and enabled typing.
- [x] Complete live Switch generation and actual-package interactions.
- [x] Complete #649 exact-candidate gates and installed CLI validation.
- [ ] Prove Button, TextField and AccordionItem behavior and dependencies after the round trip; repair or report each refusal.
- [x] Land #649 after independent review and CI-invoked gates.
- [x] Land native Button declaration retention (#650); its installed fixture is a foundation, not a third accepted component.
- [ ] Qualify original Button spinner capture and installed round trip, including its declared style/state limits. Initial-phase sampling and centered text capture passed source and installed checks (#651); full native return remains pending.
- [ ] Obtain outside-user feedback; this rehearsal is not independent usability evidence.
- [x] Retain measured Button hover/focus/disabled previews and declared click target through native import (#652); fixture/browser proof is separate from original-component qualification.
- [x] Draw disabled appearance through its real Boolean input without duplicate preview cases (#653); preserve the original declaration and verify installed output. Optional caller-label baseline checks and the full original SVG return remain unresolved.
- [x] Qualify per-variant original SVG paint and observed text alignment through installed source capture/native readback (#654). All 48 base inputs, deterministic repeat and alias edit/restore passed; derived width differences remain explicit. This is not full Button acceptance.
- [ ] Qualify original Button states and spinner through installed return. Working source capture creates 56 native rows; actual returned React passes 48 input combinations for keyboard, focus, hover, disabled state and SVG animation. Independent review, exact-candidate gates, appearance checks and edit/restore recovery remain pending.
