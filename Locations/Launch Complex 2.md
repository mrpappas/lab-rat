---
headline: "Rocket Lab’s pad for Electron and HASTE in the United States, at the Mid-Atlantic Regional Spaceport on Wallops Island, Virginia."
site_type: Launch site
status: Operating
place: "Wallops Island, Virginia, USA"
country: United States
address: "Mid-Atlantic Regional Spaceport, Wallops Island, Virginia"
coordinates: "37.833, -75.488"
timezone: America/New_York
opened: 2019-12-12
picture: "Pasted image 20250117182853.jpg"
launch_pads: 1
key_facts: ["Launch pads", "Launches a year", "Orbits"]
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Locations]] <span style="color: LightSlateGray">></span> Launch Complex 2

Launch Complex 2 (LC-2) is Rocket Lab’s launch site in the United States. It is one pad, Launch Pad 0C, at the Mid-Atlantic Regional Spaceport, which the Virginia Spaceport Authority runs inside [[NASA]]’s [[Wallops Flight Facility]] on Wallops Island, Virginia.

Rocket Lab built it mainly for U.S. government satellites that have to launch from American soil, and at short notice. Every [[HASTE]] flight so far has also lifted off from here. HASTE is the version of [[Electron]] used to test hypersonic technology. Rocket Lab does not own the site: it has an agreement to use the pad, the land and the spaceport’s services until September 28, 2028.

![[Pasted image 20250117182853.jpg]]

Official page: https://rocketlabcorp.com/launch/launch-with-us/
Photos on Flickr: https://www.flickr.com/photos/rocketlab/albums/72157716859992311/
Wikipedia: https://en.wikipedia.org/wiki/Mid-Atlantic_Regional_Spaceport

## Key facts

| Fact | Detail |
| --- | --- |
| Launch pads | 1 (Pad 0C) |
| Launches a year | Up to 12, says Rocket Lab’s website. The 2025 annual report says the site is licensed for 8 |
| Orbits | 38° to 60° |
| Rockets | [[Electron]] and [[HASTE]] |
| Spaceport | Mid-Atlantic Regional Spaceport (Virginia Spaceport Authority) |
| Agreement | To September 28, 2028 |

## Facilities

### Launch Pad 0C
The pad itself, built by Rocket Lab and Virginia Space in 2019. Like the pads at [[Launch Complex 1]], Electron rolls out to it lying down and is lifted upright by a strongback.

- 66-ton launch platform
- 44-foot, 7.6-ton strongback
- Both were built by Steel America in Norfolk, Virginia

Map: [37°49'59.8" N, 75°29'17.6" W](https://www.google.com/maps/place/37%C2%B049'59.8%22N+75%C2%B029'17.6%22W)

### Integration and Control Facility
A separate building in the Wallops Research Park. It holds the launch control center and the rooms where Electrons and customers’ satellites are prepared. Several rockets and payloads can be worked on at once, which lets Rocket Lab run launch campaigns side by side.

## History

- 2018-10-17: Rocket Lab chose Wallops for its first U.S. launch site: [[Rocket Lab selects Wallops Flight Facility for US launch site]].
- 2019-02: Construction began.
- 2019-09: The launch platform was installed: [[Rocket Lab Readies Launch Complex 2 for Electron Launches From U.S. Soil]].
- 2019-12-12: The site opened, ten months after construction began: [[Rocket Lab Opens Launch Complex 2, Confirms U.S. Air Force Payload as First Electron Mission from U.S. Soil]].
- 2020-09-01: The FAA granted a five-year Launch Operator License, so each launch no longer needed its own license: [[Rocket Lab Granted FAA Launch Operator License for Missions from Launch Complex 2]].
- 2023-01-24: First launch, [[033 - Virginia is for Launch Lovers|Virginia is for Launch Lovers]].
- 2023-06-18: First HASTE flight, [[038 - Scout's Arrow|Scout's Arrow]].

## Sources

- [[Rocket Lab selects Wallops Flight Facility for US launch site]]
- [[Rocket Lab Readies Launch Complex 2 for Electron Launches From U.S. Soil]]
- [[Rocket Lab Opens Launch Complex 2, Confirms U.S. Air Force Payload as First Electron Mission from U.S. Soil]]
- [[02-26-26 10-K - Fiscal Year 2025|Rocket Lab’s 2025 annual report]] (agreement, orbits and launches a year)

## Launches from LC-2
```dataview
table customer as "Customer", launch_date as "Date", location as "Location", vehicle as "Vehicle", target_orbit + " | " + payload_mass as "Orbit & Mass", outcome as "Outcome"
from "Launch/Launches"
where location = [[Launch Complex 2#Launch Pad 0C]] or location = [[Launch Complex 2]]
sort launch_date desc
```

## News

```dataview
table title as "Title", published as "Published"
from "News"
where contains(location, [[Launch Complex 2]])
sort published desc
```

## Media

<div class="responsive-video">
<iframe width="750" height="427" src="https://www.youtube.com/embed/vu-ZisFbjFo" title="Rocket Lab Launch Complex 2 Opening" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe>
</div>
