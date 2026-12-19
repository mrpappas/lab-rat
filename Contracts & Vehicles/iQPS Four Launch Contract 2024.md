---
headline: "Four Electron launches for the Japanese radar satellite company iQPS, signed in July 2024 and all flown."
kind: Deal
status: Complete
customer: "[[iQPS]]"
awarded: 2024-07-01
vehicle:
  - "[[Electron]]"
launches: 4
last_checked: 2026-12-18
---
[[Home|🏠]]  <span style="color: LightSlateGray">></span>  <span class="no-hover">[[Contracts & Vehicles]]</span>  <span style="color: LightSlateGray">></span>  iQPS Four Launch Contract 2024

## Summary

A contract for four dedicated [[Electron]] launches for [[iQPS]], a Japanese company building a constellation of 36 radar imaging satellites called [[iQPS#QPS-SAR|QPS-SAR]]. Each launch carried one satellite.

The contract was signed in July 2024 and announced on February 3, 2025. Its value was not disclosed. When it was announced, three launches were planned for 2025 and the fourth for 2026.

## Rocket Lab's part

- Rocket Lab launched all four from [[Launch Complex 1]] in New Zealand. The table below lists them.
- Each satellite was released by a Rocket Lab [[Motorized Lightband]] separation system.
- It followed a single launch for iQPS in December 2023, and iQPS has signed four more deals since, starting with the [[iQPS Four Launch Contract 2025]].

## Timeline

- 2024-07: Contract signed.
- 2025-02-03: Contract announced.

## Launches

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", outcome as "Outcome"
from "Launch/Launches"
where contains(contract, [[]])
sort launch_date desc
```

## News

```dataview
table published as "Published"
from "News"
where contains(contract, [[]])
sort published desc
```

## Links

- [[Rocket Lab Signs Multi-Launch Contract with iQPS for Four Electron Missions]]
