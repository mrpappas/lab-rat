---
headline: "Two Electron launches for JAXA, Japan's space agency, signed directly with the agency in October 2025. Both have flown."
kind: Deal
status: Complete
customer: "[[JAXA]]"
awarded: 2025-10-10
vehicle:
  - "[[Electron]]"
launches: 2
last_checked: 2026-12-18
---
[[Home|🏠]]  <span style="color: LightSlateGray">></span>  <span class="no-hover">[[Contracts & Vehicles]]</span>  <span style="color: LightSlateGray">></span>  JAXA Two Launch Contract 2025

## Summary

A contract for two dedicated [[Electron]] launches for [[JAXA]], the Japan Aerospace Exploration Agency. It was Rocket Lab's first contract with the agency itself. Its value was not disclosed.

Both launches were for JAXA's Innovative Satellite Technology Demonstration Program. The first carried one satellite, RAISE-4, with eight experiments on board. The second carried eight small satellites.

## Rocket Lab's part

- Rocket Lab launched both from [[Launch Complex 1]] in New Zealand. The table below lists them.

## Timeline

- 2025-10-10: Contract announced.
- 2025-12: Its first launch flies.
- 2026-04: Its second launch flies.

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

- [[Rocket Lab Secures Multiple Launches with Japan Aerospace Exploration Agency (JAXA)]]
