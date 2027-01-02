# 7.18.33

Whale background route alerts now share their saved candidate command plans with both the manual and background Whale searches. New alert seeds invalidate an otherwise identical memoized calculation once. Candidate commands are re-anchored and revalidated by the existing solver against the current fix, forecast, gate scope and coast; an earlier ETA is not blindly reused. Other class solvers, worker selection, coastline, polar data and steering rules are unchanged.

Regression: candidate prioritization, deduplication, scope and cache behavior, physical replay, and land rejection. The 31 Dec 2026 archived Galapagos fix (13:33:50 CET) produced ETA 1 Jan 17:44:34 instead of 18:03:27 in a local replay with historical seeds. This is a fixed-snapshot result, not a guarantee of current live ETA or a reconstruction of the unexported alert candidate.
