---
customer: "[[iQPS]]"
---
[[Home|🏠]] > [[Contracts & Vehicles]] > iQPS Four Launch Contract 2024

>[!success] Contract Complete

Four Launch [[Electron]] contract for [[iQPS]] to deploy four (one per launch) of the 36 [[iQPS#QPS-SAR|QPS-SAR]] Synthetic Aperture Radar satellites for its earth observation constellation.
- **Customer**: [[iQPS]]
- **Contract Value**: Unknown
- **Launches**: 4
- **Date**: July 2024
- **Vehicle**: [[Electron]]

## Launches

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", target_orbit + " | " + payload_mass as "Orbit & Mass", outcome as "Outcome"
from "Launch/Launches"
where contains(contract, [[]])
sort launch_date desc
```

## 📰 News
```dataview
table published as "Published"
from "News"
where contains(contract, [[]])
sort published desc
```