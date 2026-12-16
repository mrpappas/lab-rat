---

name: UNSW Canberra Space
website: https://www.unsw.edu.au/canberra/our-research/research-centres-institutes/unsw-canberra-space
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> UNSW Canberra Space

**Website:** https://www.unsw.edu.au/canberra/our-research/research-centres-institutes/unsw-canberra-space

UNSW Canberra Space is a leading Australian space research and development center, based at the [University of New South Wales in Canberra](https://www.unsw.edu.au/canberra). Specializing in the design, development, and operation of small satellites, UNSW Canberra Space focuses on advancing space technology for Earth observation, defense, and scientific research. The center collaborates with government agencies, including the Australian Defence Force, and industry partners to deliver innovative and resilient space systems. With a strong emphasis on space situational awareness, satellite communications, and autonomous systems, UNSW Canberra Space plays a pivotal role in supporting Australia's growing presence in the global space industry.

![[Pasted image 20251211014209.png|300]]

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