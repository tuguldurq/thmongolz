# Region model

Initial region identifiers use stable public slugs rather than provider-specific names:

| Region ID    | Launch role                      | Example coverage             |
| ------------ | -------------------------------- | ---------------------------- |
| `ea-seoul-1` | Initial East Asia candidate      | South Korea                  |
| `ea-tokyo-1` | Initial East Asia candidate      | Japan                        |
| `sea-sin-1`  | Initial Southeast Asia candidate | Singapore and nearby markets |

Identifiers never expose infrastructure account numbers. Each game selects enabled regions
explicitly. A session allocator requires an enabled region, registered healthy server, compatible
game version, sufficient capacity, and acceptable age/health. Player region is a preference and may
be changed; fallback behavior is server latency, availability, policy, then no allocation.

Data residency follows the control-plane and storage map approved for each launch country. Phase 1
does not claim that any region is production-compliant until legal and provider review is signed off
in the [compliance checklist](compliance-retention.md).
