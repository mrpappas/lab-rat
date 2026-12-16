---
name: Open Cosmos
website: https://www.open-cosmos.com/
---

[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> Open Cosmos

Open Cosmos is a satellite mission provider and microsatellite manufacturer, focusing on Earth Observation and satellite communication missions.

![[Pasted image 20260122000357.png]]

## Launches

## Launches

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", target_orbit + " | " + payload_mass as "Orbit & Mass", outcome as "Outcome"
from "Launch/Launches"
where contains(customer, [[]])
sort launch_date desc
```