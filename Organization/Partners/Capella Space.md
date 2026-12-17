---
name: Capella Space
website: https://www.capellaspace.com/
headline: "Takes radar pictures of Earth from space, day and night and through clouds. The quantum computing company IonQ bought it in July 2025."
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> Capella Space

**Website:** https://www.capellaspace.com/

Capella Space is an American space tech company with data and satellite solutions for government and commercial use. A pioneer in the Earth observation industry, Capella is the first U.S. company with a constellation of [[📦 Payload Types#Synthetic Aperture Radar (SAR)|Synthetic Aperture Radar (SAR)]] satellites, delivering the best quality, highest resolution SAR imagery commercially available. Capella provides easy access to frequent and timely information affecting dozens of industries worldwide, including defense and intelligence, supply chain, insurance, maritime and others. 

Its market-leading SAR satellites are matched with unparalleled data infrastructure to quickly deliver reliable global insights that sharpen our understanding of the changing world – improving decisions about commerce, conservation, and security on Earth. Headquartered in San Francisco, California with additional locations in Denver, Colorado and Washington, D.C., Capella's satellites are operated, designed, and manufactured in the USA.

IonQ completed the purchase on July 15, 2025. [Source](https://www.businesswire.com/news/home/20250715219783/en/IonQ-Completes-Acquisition-of-Capella-Space-Advancing-Vision-for-Space-Based-Quantum-Communications)

![[Pasted image 20251211030513.png]]

## Launches

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", target_orbit + " | " + payload_mass as "Orbit & Mass", outcome as "Outcome"
from "Launch/Launches"
where contains(customer, [[]])
sort launch_date desc
```

## Space Systems

### Acadia

The Acadia satellites are part of [[Capella Space]]'s [[📦 Payload Types#Synthetic Aperture Radar (SAR)|Synthetic Aperture Radar (SAR)]] satellite constellation, designed for high-resolution Earth observation. These satellites provide detailed imaging capabilities regardless of weather or lighting conditions, supporting applications in defense, agriculture, infrastructure monitoring, and environmental analysis.

Features: 
- 3.5-meter mesh-based reflector antenna and 1000 W amplifier ensure high-contrast, low-noise imagery.
- 1.2 Gbps Data Downlink
- Up to 10 minutes of imaging time per orbit

[Capella Space SAR](https://www.capellaspace.com/technology)

[eoPortal Link](https://www.eoportal.org/satellite-missions/capella-x-sar)

| Specification    | Value              |
| ---------------- | ------------------ |
| Mass             | 165 kg             |
| Antenna Size     | 3.5m Diameter      |
| Propulsion       | Yes                |
| Mission Life     | 3 Years            |
| Center Frequency | 9.65 GHz (X-band)  |
| Chirp Bandwidth  | 500 MHz to 700 MHz |
| RF Peak Power    | Unknown            |
| Polarization     | VV or HH (single)  |

![[Pasted image 20241225001756.jpg]]

## 📰 News
```dataview
table published as "Published"
from "News"
where contains(customer, [[]])
sort published desc
```