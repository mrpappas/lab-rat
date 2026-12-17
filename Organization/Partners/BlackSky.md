---

name: BlackSky
website: https://www.blacksky.com/
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> BlackSky

**Website:** https://www.blacksky.com/

BlackSky is a **U.S.-based geospatial intelligence company** that specializes in providing **real-time Earth observation data** and **analytics**. The company operates a constellation of **low Earth orbit (LEO) satellites** designed to capture high-resolution imagery multiple times per day. BlackSky integrates satellite imagery with **artificial intelligence (AI)** and other data sources to deliver **actionable insights** for applications such as **defense, disaster response, supply chain monitoring, and infrastructure management**. BlackSky's subscription-based platform offers near real-time access to **global monitoring** capabilities, enabling rapid decision-making for commercial and government clients.

![[Pasted image 20251211030829.jpg|300]]

## Launches

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", target_orbit + " | " + payload_mass as "Orbit & Mass", outcome as "Outcome"
from "Launch/Launches"
where contains(customer, [[]])
sort launch_date desc
```

## 🛰️ Space Systems

### BlackSky Gen-2

https://space.skyrocket.de/doc_sdat/blacksky-global.htm

The satellites feature the SpaceView-24 imaging system built by Harris Corp.'s Exelis with an aperture of 24 cm It has a ground resolution of 0.9 - 1.1 m from an orbital height of 500 km. They have a onboard propulsion for a 3 year orbital life. The satellites are built by[ Spaceflight Services](https://www.spaceflightservices.com/) based on their [SCOUT](https://space.skyrocket.de/doc_sdat/scout.htm) bus.

![[Pasted image 20250303200134.jpg]]

| Specification                       | Value                                                |
| ----------------------------------- | ---------------------------------------------------- |
| Spatial resolution (at nadir), cm   | from 80 to 110 cm                                    |
| Dynamic range, bits per pixel       | 12-bit (often 16-bit in products).                   |
| Launch date                         | 2018–2022                                            |
| Mass                                | 56 kg                                                |
| Orbit type                          | Sun-synchronous and mid-inclination                  |
| Orbit height                        | ~430–500 km                                          |
| Inclination                         | sun-synchronous (~98°) and mid-inclination (~42–53°) |
| Spectral range, panchromatic, in nm | 450–700                                              |
| Sensor bands, multispectral, nm     | Blue: 450–520 nm; Green: 520–590 nm; Red: 590–700 nm |
| Geolocation accuracy, m             | <10–20 m CE90                                        |
| Scene image area at nadir           | 26–33 km²                                            |


### BlackSky Gen-3

🔗 https://www.blacksky.com/gen-3/
[🔧 Data Sheet](https://www.blacksky.com/wp-content/uploads/2025/02/BlackSky-Gen-3-Data-Sheet.pdf)

BlackSky's latest generation Earth Observation satellite featuring 35 cm resolution, multispectral capabilities, AI-enabled analytics, low-latency communications, and a highly agile attitude control system. 

![[Pasted image 20250303195116.png|400]]


| Parameter                              | Value                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------- |
| Spatial resolution (at nadir), cm      | 35 cm                                                                     |
| Radiometric resolution, bit/pixel      | 12 bit                                                                    |
| Placement in orbit                     | March 2025                                                                |
| Mass                                   | 138 kg fueled, 134 kg empty ([source](https://forum.nasaspaceflight.com/index.php?topic=62279.0)) |
| Orbit type                             | Mid-inclination (can also fly sun-synchronous)                            |
| Orbital altitude                       | 470                                                                       |
| Orbital inclination                    | 59 °                                                                      |
| Spectral range, panchromatic, in nm    | 450–700                                                                   |
| Spectral resolution, multispectral, nm | Blue: 440 - 540 nm; Green: 450-650nm; Red: 570-700 nm; SWIR: 910-1700 nm. |
| Geolocation accuracy, m                | <10 m CE90 in the US and Australia, <20 m elsewhere                       |
| Nadir scene image surface              | 18 km²                                                                    |


## 📰 News
```dataview
table published as "Published"
from "News"
where contains(customer, [[]])
sort published desc
```