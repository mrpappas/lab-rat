---
headline: "Five Neutron and three Electron launches for a customer Rocket Lab has not named, announced in May 2026. Rocket Lab called it the largest launch contract in its history."
kind: Deal
status: Active
customer: "Confidential customer"
awarded: 2026-05-07
period: "Launches planned from 2026 to 2029, as announced"
vehicle:
  - "[[Neutron]]"
  - "[[Electron]]"
launches: 8
last_checked: 2026-12-18
---
[[Home|🏠]]  <span style="color: LightSlateGray">></span>  <span class="no-hover">[[Contracts & Vehicles]]</span>  <span style="color: LightSlateGray">></span>  Confidential Neutron and Electron Launch Contract 2026

## Summary

A contract for five dedicated [[Neutron]] launches and three dedicated [[Electron]] launches, from [[Launch Complex 3]] in Virginia and [[Launch Complex 1]] in New Zealand. Rocket Lab has not named the customer or said what it will launch.

No value was given. Rocket Lab said the prices were in line with its average selling prices for the two rockets, and called it the largest launch contract in its history. The largest before it was the \$190 million order for 20 [[HASTE]] launches under [[MACH-TB]].

## Rocket Lab's part

- The launches were planned for 2026 to 2029. Neutron's first flight has since moved to no earlier than 2027, and Rocket Lab has not given new dates for this contract.
- Whether any of the three Electron launches has flown is not confirmed: Rocket Lab has not tied a launch to this contract, so none is linked to it.
- Neutron has not flown, so none of the five Neutron launches has.

## Timeline

- 2026-05-07: Contract announced, with the results for the first quarter of 2026.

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

- [[Rocket Lab's Biggest Launch Deal Yet Confidential Customer Books Multiple Neutron and Electron Launches]]
- [[Neutron#Launch contracts|Every Neutron launch deal]]
