---

name: Aurora Propulsion Technologies
website: https://aurorapt.space/
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> Aurora Propulsion Technologies

**Website:** https://aurorapt.space/

Aurora Propulsion Technologies is a Finnish company specializing in spacecraft propulsion and satellite deorbiting solutions. Focused on sustainable space operations, the company develops small-scale electric propulsion systems and tools to enable satellite maneuvering and controlled deorbiting at the end of mission lifecycles. Aurora’s products, such as water-based resistojet thrusters and plasma brake technologies, are designed to support small satellite missions and reduce space debris.

![[aurora.webp|300]]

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