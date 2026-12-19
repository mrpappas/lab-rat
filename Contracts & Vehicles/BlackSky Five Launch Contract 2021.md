---
headline: "Five Electron launches in 2021 and 2022 that carried nine satellites for BlackSky, arranged through the launch broker Spaceflight. One of the five failed."
kind: Deal
status: Complete
customer:
  - "[[BlackSky]]"
  - "[[Spaceflight]]"
awarded: 2021-03-25
vehicle:
  - "[[Electron]]"
launches: 5
last_checked: 2026-12-18
---
[[Home|🏠]]  <span style="color: LightSlateGray">></span>  <span class="no-hover">[[Contracts & Vehicles]]</span>  <span style="color: LightSlateGray">></span>  BlackSky Five Launch Contract 2021

## Summary

A deal for five [[Electron]] launches for [[BlackSky]], an American company that sells images of the Earth from its own satellites. Rocket Lab signed it with [[Spaceflight]], a company that arranges launches, which handled the satellites for BlackSky. Its value was not disclosed.

The plan was nine satellites: one on a launch shared with other customers, and eight on four launches of two each. The deal also gave BlackSky the choice of two more launches.

## Rocket Lab's part

- Rocket Lab launched all five from [[Launch Complex 1]] in New Zealand. The table below lists them.
- One failed: on [[020 - Running Out Of Toes]] the second stage's engine shut down early and two satellites were lost.
- In January 2022 Rocket Lab said Spaceflight had ordered one more launch for BlackSky, on top of the five. The next BlackSky launch after the five was [[035 - The Beat Goes On]].

## Timeline

- 2021-03-25: Deal announced, three days after its first launch.
- 2022-01-18: Rocket Lab says a sixth launch has been added.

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

- [[Rocket Lab Inks Deal to Launch Five Missions for BlackSky Constellation]]
- [[Rocket Lab Readies First 2022 Electron Launch, BlackSky Adds Another Mission to Manifest]]
