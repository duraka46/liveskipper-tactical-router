# 7.18.2 – Xmas Whale: a common first gate

Both routing scopes use the same existing verified single-gate optimizer, command history and exact-start cache before choosing the first leg. The unchecked scope extends that exact prefix; the continuation must physically clear all intermediate gate lines and pass complete command replay. Independent 20/30 minute corridor profiles and the existing smart/basic route searches compete, with an Endurance suffix challenger for complete paths. Partial results compare actual marks and progress at the available forecast horizon, not invented finish ETAs.

The first-gate plan is also the alert comparison reference in both scopes. Other classes continue using their prior workers. No polar, wind, navigation kernel, or land dataset changed.

Tests: archived real GFS replay with two verified continuations and legacy suffix challengers, exact prefix equality, horizon boundary, small complete race, cancellation, whale-only scope, all three worker variants, nested workers, one-gate history and alert replay, and existing horizon/storage migration checks.

Tradeoff: prioritizing the first gate by design can differ from a globally finish-optimal race plan. The full search may take longer; there is no reduction of available candidates based on runtime.
