---
name: ICEYE
website: https://www.iceye.com/
headline: "European company that builds and operates radar imaging satellites. It has booked three launches on Neutron, starting in late 2028."
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> ICEYE

Website: https://www.iceye.com/

ICEYE builds and operates a constellation of [[📦 Payload Types#Synthetic Aperture Radar (SAR)|synthetic aperture radar (SAR)]] satellites, which image the ground through cloud and at night. Rocket Lab describes it as a European manufacturer and operator.

In the third quarter of 2026 ICEYE signed a contract for three dedicated launches on [[Neutron]], starting in late 2028. Rocket Lab announced it on November 9, 2026. Nothing has flown yet, and Neutron itself has not flown.

## Launches

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", target_orbit + " | " + payload_mass as "Orbit & Mass", outcome as "Outcome"
from "Launch/Launches"
where contains(customer, [[]])
sort launch_date desc
```

## Sources

- [Rocket Lab Lands Over \$515M in Neutron Launch Deals from Constellation Operators in Q3](https://investors.rocketlabcorp.com/node/13501/pdf), November 9, 2026
