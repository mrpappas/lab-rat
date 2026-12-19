---
headline: "The National Reconnaissance Office's contract for buying small-rocket launches quickly. Five Electron launches have flown under it, the first in January 2020."
kind: Program
status: Unknown
customer: "[[National Reconnaissance Office (NRO)]]"
vehicle:
  - "[[Electron]]"
last_checked: 2026-12-18
---
[[Home|🏠]]  <span style="color: LightSlateGray">></span>  <span class="no-hover">[[Contracts & Vehicles]]</span>  <span style="color: LightSlateGray">></span>  NRO RASR

## Summary

RASR (Rapid Acquisition of a Small Rocket) is the contract the [[National Reconnaissance Office (NRO)]], the U.S. agency that runs spy satellites, uses to buy launches for small satellites in a quicker, more commercial way than its usual launch contracts.

It is a program, not a single deal. Being on it earns nothing by itself: the NRO awards each launch as an order. Rocket Lab says its first order was won in competition.

No official source gives the program's ceiling, its end date, the day Rocket Lab was added or the price of any order. Whether the NRO can still order launches under it is not confirmed.

## Rocket Lab's part

- Rocket Lab has launched for the NRO five times under RASR, all on [[Electron]] and all successfully. The table below lists them.
- The second flight was shared with NASA and university satellites.
- The third and fourth were ordered together and flown from two pads of [[Launch Complex 1]] three weeks apart, as a show of launching at short notice. Their payloads were built with the Australian Department of Defence.
- The fifth flew from [[Launch Complex 2]] in Virginia. The first four flew from New Zealand.

## Orders

### NROL-151 (RASR-1)

- **Ordered**: Not disclosed
- **Value**: Not disclosed
- **Launches**: [[011 - Birds of a Feather]]
- **Status**: Flown

### RASR-2

- **Ordered**: Not disclosed
- **Value**: Not disclosed
- **Launches**: [[012 - Don't Stop Me Now]]
- **Status**: Flown

### NROL-162 and NROL-199

- **Ordered**: Not disclosed
- **Value**: Not disclosed
- **Launches**: [[028 - Wise One Looks Ahead]] and [[029 - Antipodean Adventure]]
- **Status**: Flown

### NROL-123

- **Ordered**: Not disclosed
- **Value**: Not disclosed
- **Launches**: [[046 - Live And Let Fly]]
- **Status**: Flown

## Timeline

- 2020-01-20: Rocket Lab announces its first NRO launch, awarded under RASR.
- 2020-01-31: NROL-151 flies.
- 2022-07-05: Rocket Lab announces two more launches under RASR, its third and fourth.
- 2024-02-21: Rocket Lab announces a fifth, from Virginia.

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

- [[Rocket Lab To Launch National Reconnaissance Office Mission]]
- [[Rocket Lab to Launch Responsive Space Missions for National Reconnaissance Office]]
- [[Rocket Lab Successfully Launches Fifth National Security Mission for NRO]]
