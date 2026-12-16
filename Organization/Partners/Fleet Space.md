---

name: Fleet Space
website: https://www.fleetspace.com/
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> Fleet Space

**Website:** https://www.fleetspace.com/

Fleet Space Technologies is an Australian company specializing in satellite-based connectivity solutions, focusing on Internet of Things (IoT) applications. Fleet operates a constellation of small low Earth orbit ([[Orbits#LEO|LEO]]) satellites that provide global, low-power, and cost-effective communications for industries such as mining, energy, agriculture, and defense. Their [ExoSphere](https://www.fleetspace.com/mineral-exploration) service combines satellite technology with geophysical sensors to support exploration and resource management. Fleet Space emphasizes innovation in nanosatellite design and rapid deployment to enable scalable IoT solutions.

![[fleet.webp|300]]

## Launches

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", target_orbit + " | " + payload_mass as "Orbit & Mass", outcome as "Outcome"
from "Launch/Launches"
where contains(customer, [[Fleet Space]])
sort launch_date desc
```

## News
```dataview
table published as "Published"
from "News"
where contains(customer, [[Fleet Space]])
sort published desc
```