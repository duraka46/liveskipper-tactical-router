# 7.18.54 — Race strategy menu cleanup

- Removed the unused Adaptive Beta strategy from the Race strategy dropdown and global header subtitle. Existing Race and Endurance settings and selections are preserved; an old saved Adaptive selection migrates to Race at restore rather than leaving an empty selector. The separate Turbo adaptive calculation quality is unchanged.
- Routing engine, worker entrypoints, forecast, polars, all steering and coast/land masks are identical to 7.18.53. The combined Race/Endurance research prototype is not part of this release.
- Checked both visible strategy choices, Turbo quality, saved-settings migration source, versioned HTML/JS links and JavaScript syntax. Cloudflare rollout is separate from the GitHub update.
