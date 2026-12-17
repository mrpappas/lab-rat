---

name: National Reconnaissance Office (NRO)
website: https://www.nro.gov/
partner_type:
  - Government
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> National Reconnaissance Office (NRO)

**Website:** https://www.nro.gov/

The National Reconnaissance Office (NRO) is a U.S. government agency responsible for designing, building, and operating reconnaissance satellites to support national security. Established in 1961, the NRO plays a critical role in collecting intelligence for the Department of Defense, intelligence community, and policymakers, focusing on areas like threat assessment, military operations, and disaster response. It develops and manages cutting-edge satellite systems, leveraging advanced technologies to provide geospatial intelligence (GEOINT) and signals intelligence (SIGINT). The NRO works closely with agencies like the CIA, NSA, and U.S. Space Force, as well as commercial and international partners, ensuring the United States maintains a strategic advantage in space-based reconnaissance.

![[720801-F-RQ659-0315.avif|300]]

## Launches

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", target_orbit + " | " + payload_mass as "Orbit & Mass", outcome as "Outcome"
from "Launch/Launches"
where contains(customer, [[National Reconnaissance Office (NRO)]])
sort launch_date desc
```

## News
```dataview
table published as "Published"
from "News"
where contains(customer, [[National Reconnaissance Office (NRO)]])
sort published desc
```