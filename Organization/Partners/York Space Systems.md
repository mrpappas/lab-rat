---
name: York Space
website: https://www.yorkspacesystems.com/
headline: "Denver company that builds satellites, many of them for the U.S. military. It has been listed in New York since January 2026."
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> York Space Systems

**Website:** https://www.yorkspacesystems.com/

York Space Systems is a U.S.-based satellite manufacturer specializing in the design and production of small and medium-sized satellites for commercial and government applications. Known for its standardized spacecraft platforms, such as the S-CLASS, York aims to reduce costs and streamline production timelines. The company provides end-to-end satellite solutions, including mission planning, satellite integration, and operations support, catering to industries like Earth observation, communications, and defense.

York began trading on the New York Stock Exchange on January 29, 2026 under the symbol YSS. [Source](https://satnews.com/2026/01/29/york-space-systems-raises-629m-in-upsized-ipo-to-scale-defense-production/)

![[York.webp|300]]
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