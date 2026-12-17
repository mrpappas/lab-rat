---
name: Tyvak Nano-Satellite Systems
website: https://tyvak.eu/
headline: "Builds small satellites. Its parent company, Terran Orbital, has belonged to Lockheed Martin since October 2024."
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> Tyvak Nano-Satellite Systems

**Website:** https://tyvak.eu/
Absorbed by [[Terran Orbital]]

Tyvak Nano-Satellite Systems designs and builds advanced small satellites, offering end-to-end solutions for commercial, government, and defense missions. With expertise in nano-satellite technology and rapid deployment, Tyvak delivers cost-effective, high-performance spacecraft tailored to meet specific mission needs, enabling operations in low Earth orbit and beyond. As part of Terran Orbital, Tyvak drives innovation in the growing small satellite market, supporting critical applications for clients like NASA and the Department of Defense.

Lockheed Martin completed its purchase of Terran Orbital on October 30, 2024. [Source](https://news.lockheedmartin.com/2024-10-30-Lockheed-Martin-Advances-Space-Capabilities-through-Strategic-Terran-Orbital-Acquisition)

![[Pasted image 20251211015135.jpg|300]]

## Launches

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", target_orbit + " | " + payload_mass as "Orbit & Mass", outcome as "Outcome"
from "Launch/Launches"
where contains(customer, [[]])
sort launch_date desc
```

## News
```dataview
table published as "Published"
from "News"
where contains(customer, [[]])
sort published desc
```
## Notes

- "Before it became a publicly traded company in March, [[Terran Orbital]], headquartered in Boca Raton, Florida, reorganized and announced it would phase out the name Tyvak as it transitioned from nanosats and cubesats to larger satellites. " [Source](https://spacenews.com/terran-orbital-sees-staff-departures-as-it-turns-focus-to-military-satellites/)