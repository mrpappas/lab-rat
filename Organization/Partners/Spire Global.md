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

(add Lemur-2 data here)

## News
```dataview
table published as "Published"
from "News"
where contains(customer, [[]])
sort published desc
```