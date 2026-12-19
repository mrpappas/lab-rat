---
headline: "Three Electron launches for iQPS from 2028, signed in April 2026, which brought its Electron launches to 15."
kind: Deal
status: Active
customer: "[[iQPS]]"
awarded: 2026-04-09
period: "Launches from 2028"
vehicle:
  - "[[Electron]]"
launches: 3
last_checked: 2026-12-18
---
[[Home|🏠]]  <span style="color: LightSlateGray">></span>  <span class="no-hover">[[Contracts & Vehicles]]</span>  <span style="color: LightSlateGray">></span>  iQPS Three Launch Contract April 2026

## Summary

A contract for three dedicated [[Electron]] launches for [[iQPS]], a Japanese company building a constellation of radar imaging satellites called [[iQPS#QPS-SAR|QPS-SAR]], starting in 2028. Its value was not disclosed.

Rocket Lab said it brought iQPS's Electron launches, flown and still to come, to 15, and that it was the second multi-launch order from iQPS in six months. Seven had flown by then.

## Rocket Lab's part

- Rocket Lab will launch from [[Launch Complex 1]] in New Zealand.
- Each satellite is released by a Rocket Lab [[Motorized Lightband]] separation system.
- None of these launches is due before 2028.

## Timeline

- 2026-04-09: Contract announced.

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

- [Rocket Lab: three new launches for iQPS](https://investors.rocketlabcorp.com/news-releases/news-release-details/iqps-books-three-new-launches-electron-extending-multi-year)
