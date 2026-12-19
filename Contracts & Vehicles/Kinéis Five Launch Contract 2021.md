---
headline: "Five Electron launches that put the whole 25-satellite network of the French company Kinéis into orbit, signed in September 2021 and flown in nine months from June 2024."
kind: Deal
status: Complete
customer: "[[Kinéis]]"
awarded: 2021-09-08
vehicle:
  - "[[Electron]]"
launches: 5
last_checked: 2026-12-18
---
[[Home|🏠]]  <span style="color: LightSlateGray">></span>  <span class="no-hover">[[Contracts & Vehicles]]</span>  <span style="color: LightSlateGray">></span>  Kinéis Five Launch Contract 2021

## Summary

A contract for five dedicated [[Electron]] launches for [[Kinéis]], a French company whose satellites connect small devices on the ground and track ships. Each launch carried five satellites. Its value was not disclosed.

When it was signed, the launches were due to begin in the second quarter of 2023. They began in June 2024.

## Rocket Lab's part

- Rocket Lab launched all five from [[Launch Complex 1]] in New Zealand. The table below lists them.

## Timeline

- 2021-09-08: Contract announced.
- 2024-06: Its first launch flies.
- 2025-03: Its fifth launch completes the network.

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

- [[Rocket Lab Lands Multi-Launch Deal to Deploy Entire IoT Satellite Constellation for Kinéis]]
