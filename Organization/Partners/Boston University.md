---
name: Boston University
website: https://www.bu.edu/
headline: "Students and professors at the university built ANDESITE, a small satellite that flew on Electron."
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> Boston University

**Website:** https://www.bu.edu/

Boston University (BU) is a significant player in space technology through its Center for Space Physics (CSP), fostering interdisciplinary research in space science, engineering, and instrumentation, with projects ranging from building sensors for NASA missions (like the LEXI Moon Telescope) to studying heliophysics and planetary atmospheres, involving collaborations across Astronomy, Engineering (Mech & Elec/Comp), and developing both large-scale and small satellite tech. 

![[Pasted image 20251211030744.png|300]]

## Launches

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", target_orbit + " | " + payload_mass as "Orbit & Mass", outcome as "Outcome"
from "Launch/Launches"
where contains(customer, [[]])
sort launch_date desc
```


## 📰 News
```dataview
table published as "Published"
from "News"
where contains(customer, [[]])
sort published desc
```