---
name: HawkEye 360
website: https://www.he360.com/
headline: "Finds and locates radio signals from space, such as ships that hide their position. It has been listed in New York since May 2026."
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> HawkEye 360

**Website:** https://www.he360.com/

HawkEye 360 is a geospatial analytics company that operates a constellation of satellites to detect, characterize, and geolocate radio frequency (RF) signals. Their services provide insights for applications such as maritime domain awareness, spectrum monitoring, and national security. By analyzing RF data, HawkEye 360 helps identify illegal activities like maritime piracy, smuggling, and unlicensed spectrum usage.

HawkEye 360 began trading on the New York Stock Exchange on May 7, 2026 under the symbol HAWK. [Source](https://www.satellitetoday.com/finance/2026/05/07/hawkeye-360-raises-416m-pricing-at-high-end-for-ipo/)

![[hawkeye360.webp|300]]

## Launches

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", target_orbit + " | " + payload_mass as "Orbit & Mass", outcome as "Outcome"
from "Launch/Launches"
where contains(customer, [[]])
sort launch_date desc
```
## Space Systems

### Hawk Satellite

Each HawkEye microsatellite carries two instruments, a software defined radio (SDR) and an RF front-end module. SDR consists of two components, an embedded processor, and three baseband signal processors. The onboard instruments process radio signals from various sources, enabling HawkEye 360 to detect and analyze RF signals across different frequencies. These instruments capture, filter, and convert the signals into usable data. The system allows for monitoring multiple frequencies at once, covering a wide range of applications.

Customers are primarily paying for the ability to track and analyze RF signals, which can be used for applications such as monitoring maritime activity, managing spectrum usage, and detecting illegal transmissions. This data provides valuable insights for government agencies, telecommunications, and defense sectors.

Source: https://www.eoportal.org/satellite-missions/hawkeye-360#eop-quick-facts-section

| Specification | Value         |
| ------------- | ------------- |
| Mass          | 30kg          |
| Mission Life  | 3 Years       |
| Waveband      | 70 MHz - 6GHz |


![[Pasted image 20250403032519.png]]



## News
```dataview
table published as "Published"
from "News"
where contains(customer, [[]])
sort published desc
```