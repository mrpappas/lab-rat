---

name: Spire Global
website: https://spire.com/
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> Spire Global

**Website:** https://spire.com/

**Spire Global** is a leading provider of **space-based data, analytics, and services**. The company operates a constellation of **CubeSats** that collect data for global maritime, aviation, and weather tracking. By leveraging its extensive satellite network, Spire delivers real-time insights and predictive analytics to industries like logistics, climate monitoring, defense, and telecommunications. Its **multi-purpose satellites** enable businesses and governments to make informed decisions through data on **ship movements, flight paths, atmospheric conditions, and asset tracking**. 

![[Pasted image 20251211020426.png]]

## Launches

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", target_orbit + " | " + payload_mass as "Orbit & Mass", outcome as "Outcome"
from "Launch/Launches"
where contains(customer, [[]])
sort launch_date desc
```

## Space Systems

### Lemur-2

Lemur-2 is the small satellite behind most of Spire's constellation. It listens to radio signals to follow ships and aircraft, and measures how navigation signals bend through the atmosphere to help forecast the weather.

[Lemur on Spire's site](https://www.spire.com/spirepedia/lemur)
[Spire at ESA](https://earth.esa.int/eogateway/missions/Spire)

| Specification | Value                                                         |
| ------------- | ------------------------------------------------------------- |
| Size          | 3U CubeSat, 10 x 10 x 34.5 cm                                 |
| Mass          | Up to 6 kg                                                    |
| Power         | Deployable solar panels                                       |
| Altitude      | 400 to 650 km                                                 |
| Sensors       | AIS (ships), ADS-B (aircraft), GNSS radio occultation (weather) |

## News
```dataview
table published as "Published"
from "News"
where contains(customer, [[]])
sort published desc
```