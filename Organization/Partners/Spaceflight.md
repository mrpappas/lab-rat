---
name: Spaceflight
headline: "Booked rides to space for small satellites, including several on Electron. Firefly Aerospace bought it in June 2023."
website: https://en.wikipedia.org/wiki/Spaceflight,_Inc.
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> Spaceflight

**Website:** https://en.wikipedia.org/wiki/Spaceflight,_Inc.

Spaceflight Inc. was known as a leader in arranging launches of small satellites on small launch vehicles or as secondary payloads on larger launch vehicles, deploying more than 460 payloads. Spaceflight had also developed its own series of orbital transfer vehicles called Sherpa, using a mix of chemical and electric propulsion systems.

![[spaceflight.webp|300]]

## Launches

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", target_orbit + " | " + payload_mass as "Orbit & Mass", outcome as "Outcome"
from "Launch/Launches"
where contains(customer, [[Spaceflight]])
sort launch_date desc
```

## News
```dataview
table published as "Published"
from "News"
where contains(customer, [[Spaceflight]])
sort published desc
```

## Notes

- Acquired by [[Firefly Aerospace]] June 8 2023. [Source](https://www.satellitetoday.com/finance/2023/06/12/firefly-aerospace-to-acquire-rideshare-provider-spaceflight/)