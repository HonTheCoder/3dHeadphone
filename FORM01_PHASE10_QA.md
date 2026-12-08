# FORM/01 — Phase 10 Production QA

This is a verification checklist, not a claim that production is ready. No deployment is performed by this patch.

## Automated checks (PowerShell in D:\3DHeadphoneWeb)

```powershell
npm run build
npm run lint
node scripts/form01-audit.cjs
```

## Manual browser checks

1. Test opening/reload at the top, middle of the page, and near the finale.
2. Verify 360° Inspection opens from the finale, pauses scroll, supports dragging, wheel/pinch zoom, keyboard Escape and Close, resets, and restores scroll.
3. Confirm all Graphite/Titanium/Champagne finishes change both in the page and in the inspector.
4. Watch Chapter 06: parts stagger outward and reassemble in reverse without drifting after several passes.
5. Audio must be **OFF by default**. Click SOUND ON, hear a quiet original cue, turn it OFF and verify silence. Test browser autoplay blocking and muted devices.
6. Test with Windows `prefers-reduced-motion`, iOS Reduce Motion, Chrome emulation, and keyboard-only controls.
7. Test at 320, 375, 390, 430, 768, 820, 1024, 1194, 1366 and 1920 CSS px, portrait and landscape.
8. Check on at least one real Android, iPhone/iPad, and modest GPU computer. Touch must not scroll the underlying page while the inspector is open.
9. Chrome DevTools Performance: check for long frames while scrubbing Chapter 04 and exploding Chapter 06. Confirm DPR drops on low-spec devices.
10. Chrome DevTools Network: V4 GLB should fetch successfully; test offline / throttled network loading UI.
11. Lighthouse audits: Performance, Accessibility, Best Practices, SEO on both mobile and desktop. Review LCP, INP, CLS, and total JS before release.
12. Verify there are no hard-coded secrets, unexpected requests, missing licenses, or browser console errors. Review any outdated npm packages separately; do not run `npm audit fix --force` automatically.

## Deployment readiness

- Keep release changes on your established Git branch and review `git status`, `git diff`.
- Check Vercel preview deployment and environment variables before production promotion.
- Keep V4 GLB and previous backup packages available for rollback.
- Do not publish or force-push until the owner explicitly approves deployment.
