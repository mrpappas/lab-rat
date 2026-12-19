---
headline: "Three Electron launches for iQPS from late 2027, signed in July 2026, which brought its booked launches to 18."
kind: Deal
status: Active
customer: "[[iQPS]]"
awarded: 2026-07-30
period: "Launches from late 2027"
vehicle:
  - "[[Electron]]"
launches: 3
last_checked: 2026-12-18
---
[[Home|🏠]]  <span style="color: LightSlateGray">></span>  <span class="no-hover">[[Contracts & Vehicles]]</span>  <span style="color: LightSlateGray">></span>  iQPS Three Launch Contract July 2026

## Summary

A contract for three dedicated [[Electron]] launches for [[iQPS]], a Japanese company building a constellation of radar imaging satellites called [[iQPS#QPS-SAR|QPS-SAR]], starting in late 2027. Its value was not disclosed.

Rocket Lab said it brought iQPS's booked launches to 18, and that it was iQPS's third multi-launch booking in under a year.

## Rocket Lab's part

- Rocket Lab will launch from [[Launch Complex 1]] in New Zealand. Each launch carries one satellite to an orbit 575 km up.
- iQPS also bought a Rocket Lab [[Motorized Lightband]] separation system for each of the three.
- None of these launches is due before late 2027.

## Timeline

- 2026-07-30: Contract announced.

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

- [Rocket Lab: three dedicated missions for iQPS](https://investors.rocketlabcorp.com/news-releases/news-release-details/rocket-lab-secures-multi-launch-deal-iqps-three-dedicated)
