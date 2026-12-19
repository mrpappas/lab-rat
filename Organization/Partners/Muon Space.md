---
name: Muon Space
website: https://www.muonspace.com/
headline: "U.S. company that builds and operates satellite constellations. It has booked two launches on Neutron, in 2029 and 2030."
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> Muon Space

Website: https://www.muonspace.com/

Muon Space is a U.S. satellite manufacturer and constellation operator.

In the third quarter of 2026 it signed for two dedicated launches on [[Neutron]], one in 2029 and one in 2030. Rocket Lab announced it on November 9, 2026. Nothing has flown yet, and Neutron itself has not flown.

## Launches

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", target_orbit + " | " + payload_mass as "Orbit & Mass", outcome as "Outcome"
from "Launch/Launches"
where contains(customer, [[]])
sort launch_date desc
```

## Sources

- [Rocket Lab Lands Over \$515M in Neutron Launch Deals from Constellation Operators in Q3](https://investors.rocketlabcorp.com/node/13501/pdf), November 9, 2026
