---
headline: "A suborbital version of Electron that flies hypersonic test payloads for the U.S. government and its allies."
key_specs: ["Payload Mass", "Payload Separation Velocity", "Payload Separation Altitude"]
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Hardware]] <span style="color: LightSlateGray">></span> HASTE
## Summary 

Hypersonic Accelerator Suborbital Test Electron (HASTE) is a modified suborbital variant of orbital [[Electron]], specifically designed to provide high-cadence, affordable test opportunities for the field of hypersonic technology (flight at speeds of Mach 5, or five times the speed of sound, or greater). The primary purpose of these suborbital flights is to test advanced hardware, such as air-breathing engines, thermal protection systems, and guidance components for the development of U.S. military hypersonic weapons, including cruise missiles and glide vehicles.

Because HASTE is liquid-fueled, it offers a major advantage over older solid-fueled test rockets, which only provide brief moments of relevant test time. HASTE can have its engine power precisely throttled and the engine nozzle actively steered. This flexibility allows engineers to custom-design complex flight paths such as a direct injection trajectory (continuous burn), a controlled glide, or a steep re-entry, all tailored to simulate a real weapon’s flight profile. HASTE can deliver payloads weighing up to 1,543 lbs (700 kg) into these custom high-speed paths, preparing them for the intense heat of atmospheric re-entry. 

🚀 https://rocketlabcorp.com/launch/haste/

![[Pasted image 20250119002432.png]]

## Specifications

| Specification                   | Value                  |
| ------------------------------- | ---------------------- |
| **Payload Mass**                | ~700kg / 1540 lbs      |
| **Payload Separation Velocity** | 3 km/s to 7.5+ km/s    |
| **Payload Separation Altitude** | 80 km and up           |
| **Launch Site**                 | [[Launch Complex 2]], Wallops Island, Virginia |
| **Idea to Launch**              | Within 12 months       |
## Payload Configurations

### Air-Breathing Applications
This configuration supports payloads such as scramjet or ramjet engines that operate by ingesting atmospheric air during flight. HASTE can deploy these payloads at specific altitudes and velocities to facilitate testing of air-breathing propulsion systems under realistic flight conditions.

### Ballistic Re-Entry Applications
In this setup, HASTE delivers payloads on a suborbital trajectory that re-enters the Earth's atmosphere following a ballistic path. This is ideal for testing re-entry vehicles, heat shields, and other technologies that must withstand the high temperatures and pressures encountered during atmospheric re-entry.

### Boost Glide Applications
This configuration involves deploying payloads that glide unpowered after an initial boost phase, covering long distances at hypersonic speeds within the atmosphere. It's particularly useful for testing hypersonic glide vehicles and related technologies that require sustained high-speed atmospheric flight.

### Space-Based Applications
HASTE can also accommodate payloads intended for space-based experiments or technology demonstrations. While primarily a suborbital vehicle, its flexible design allows it to support missions that require brief exposure to space environments, enabling testing of space technologies without the need for full orbital insertion.

## 🚀 Launches
```dataview
table launch_date, outcome
from "Launch/Launches"
where contains(vehicle, [[HASTE]])
sort launch_date desc
```

## 📰 News
```dataview
table title as "Title", published as "Published"
from "News"
where contains(tags, "HASTE")
sort published desc
```
