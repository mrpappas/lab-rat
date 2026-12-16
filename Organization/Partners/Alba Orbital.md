---
name: Alba Orbital
website: https://www.albaorbital.com/

---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> Alba Orbital

**Website:** https://www.albaorbital.com/

Alba Orbital is a Scottish aerospace company specializing in the development and launch of PocketQube satellites, which are ultra-small satellites designed for cost-effective space access. The company provides end-to-end solutions, including satellite design, manufacturing, and integration, as well as launch services through partnerships with various rocket providers, including Rocket Lab. Alba Orbital has enabled a variety of missions, such as Earth observation, IoT connectivity, and technology demonstrations, leveraging its expertise in miniaturized satellite technology to democratize access to space for startups, universities, and research organizations.

![[Pasted image 20251211031512.png]]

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