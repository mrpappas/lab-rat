---
name: Starcloud
website: https://www.starcloud.com/
headline: "U.S. company that plans to build data centers in orbit. It has booked one launch on Neutron, in 2029."
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> Starcloud

Website: https://www.starcloud.com/

Starcloud is a U.S. company that plans to design, build and operate data centers in space.

In the third quarter of 2026 it signed for one dedicated launch on [[Neutron]], planned for 2029. Rocket Lab announced it on November 9, 2026. Nothing has flown yet, and Neutron itself has not flown.

## Launches

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", target_orbit + " | " + payload_mass as "Orbit & Mass", outcome as "Outcome"
from "Launch/Launches"
where contains(customer, [[]])
sort launch_date desc
```

## Sources

- [Rocket Lab Lands Over \$515M in Neutron Launch Deals from Constellation Operators in Q3](https://investors.rocketlabcorp.com/node/13501/pdf), November 9, 2026
