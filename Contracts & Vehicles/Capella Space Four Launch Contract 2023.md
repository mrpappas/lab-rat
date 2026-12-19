---
headline: "Four Electron launches for Capella Space's Acadia radar satellites, signed in February 2023. Three have flown, and one of those failed."
kind: Deal
status: Unknown
customer: "[[Capella Space]]"
awarded: 2023-02-28
period: "Launches from the second half of 2023"
vehicle:
  - "[[Electron]]"
launches: 4
last_checked: 2026-12-18
---
[[Home|🏠]]  <span style="color: LightSlateGray">></span>  <span class="no-hover">[[Contracts & Vehicles]]</span>  <span style="color: LightSlateGray">></span>  Capella Space Four Launch Contract 2023

## Summary

A contract for four dedicated [[Electron]] launches for [[Capella Space]], an American company that takes radar images of the Earth. Each launch carries one Acadia satellite, Capella's newer design. Its value was not disclosed.

## Rocket Lab's part

- The table below lists the three launches flown under it. Rocket Lab's releases tie the first and the third to this contract by name.
- One failed: on [[041 - We Will Never Desert You]] the rocket lost power and the satellite was lost. See that page for the investigation.
- The archive has no fourth launch. Whether it is still planned is not confirmed.
- Rocket Lab had launched for Capella twice before this contract.

## Timeline

- 2023-02-28: Contract announced.
- 2023-08: Its first launch flies.
- 2023-09: Its second launch fails.
- 2024-08: Its third launch flies.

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

- [[Rocket Lab Signs Multi-Launch Deal to Deploy Satellite Constellation for Capella Space]]
- [[Rocket Lab Announces Launch Window for Next Mission in Multi-Launch Contract for Capella Space]]
