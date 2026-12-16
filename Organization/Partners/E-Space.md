---

name: E-Space
website: https://e-space.com/
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> E-Space

**Website:** https://e-space.com/

E-Space is a low Earth orbit ([[Orbits#LEO|LEO]]) satellite communications company focused on building a sustainable satellite network. The company aims to deploy low-cost, small satellites that offer global connectivity while minimizing space debris through collision avoidance and deorbiting technologies. E-Space emphasizes modular satellite design, efficient manufacturing, and a focus on sustainability to enable scalable and responsible space-based communications solutions for commercial, government, and IoT applications.

![[e-pace.webp|300]]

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

## ✏️ Notes

- [[054 - Changes In Latitudes, Changes In Attitudes]] Rocket Lab did not publicly disclose the customer but New Zealand government filings indicated E-Space was likely the customer. [Source](https://x.com/SpaceEquities/status/1846992995419333052)