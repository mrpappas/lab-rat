---
name: Kepler Communications
website: https://kepler.space/
headline: "Canadian satellite communications company. It has booked one launch on Neutron."
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> Kepler Communications

Website: https://kepler.space/

Kepler Communications is a Canadian company that provides communications by satellite.

Rocket Lab announced on August 10, 2026 that Kepler had booked one dedicated launch on [[Neutron]] from [[Launch Complex 3]] in Virginia, no earlier than 2028. It will carry several Kepler satellites. Nothing has flown yet, and Neutron itself has not flown.

## Launches

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", target_orbit + " | " + payload_mass as "Orbit & Mass", outcome as "Outcome"
from "Launch/Launches"
where contains(customer, [[]])
sort launch_date desc
```

## Sources

- [Rocket Lab Lands Over \$515M in Neutron Launch Deals from Constellation Operators in Q3](https://investors.rocketlabcorp.com/node/13501/pdf), November 9, 2026
