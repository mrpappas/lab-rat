---

name: Care Weather
website: https://careweather.com/
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> Care Weather

**Website:** https://careweather.com/

Care Weather is a technology company focused on deploying **small satellite-based weather observation systems**. The company specializes in **CubeSat platforms** equipped with **[microwave radiometers](https://en.wikipedia.org/wiki/Microwave_radiometer#:~:text=Microwave%20radiometers%20are%20very%20sensitive,atmospheres%2C%20surfaces%20or%20extraterrestrial%20objects.)** to provide real-time and global weather data, particularly for **storm tracking** and **climate monitoring**. Care Weather’s approach leverages low-cost, scalable satellite technology to enhance **weather forecasting capabilities** and provide critical data for industries affected by severe weather conditions.

![[Pasted image 20251211030337.jpg|300]]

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