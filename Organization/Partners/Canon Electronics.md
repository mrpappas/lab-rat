---

name: Canon Electronics
website: https://en.canon-elec.co.jp/
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> Canon Electronics

**Website:** https://en.canon-elec.co.jp/

Canon Electronics is a **Japan-based technology company** that specializes in **precision instruments and imaging solutions**. As a subsidiary of [Canon Inc](https://en.wikipedia.org/wiki/Canon_Inc.)., it is known for developing **small satellite technology** and **Earth observation systems**. Canon Electronics leverages its expertise in optics and miniaturization to produce **compact, cost-effective satellites** equipped with high-resolution imaging capabilities. The company aims to contribute to the growing demand for **commercial satellite imaging** and **remote sensing applications**, offering solutions for industries such as agriculture, infrastructure monitoring, and environmental assessment. Canon’s initiatives align with the expansion of low-cost, high-quality space technologies.

![[Pasted image 20251211030604.jpg]]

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