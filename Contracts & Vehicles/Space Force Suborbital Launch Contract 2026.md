---
headline: "Rocket Lab's largest launch contract: $266 million from the U.S. Space Force for 12 suborbital launches that support missile defense, with up to six more. Most will fly from a new site in Kodiak, Alaska."
kind: Award
status: Active
customer: "[[U.S. Space Force]]"
value: "$266 million"
awarded: 2026-07-27
period: "Through 2028, according to press reports of the Defense Department's contract notice (unofficial)"
vehicle:
  - "[[HASTE]]"
launches: 12
last_checked: 2026-12-18
---
[[Home|🏠]]  <span style="color: LightSlateGray">></span>  <span class="no-hover">[[Contracts & Vehicles]]</span>  <span style="color: LightSlateGray">></span>  Space Force Suborbital Launch Contract 2026

## Summary

In July 2026 the [[U.S. Space Force]] gave Rocket Lab a \$266 million contract for 12 suborbital launches, with the choice of ordering up to six more. A suborbital launch goes up to space and comes back down without circling the Earth. These ones support missile defense. Rocket Lab calls it its largest launch contract so far.

The contract came from the Rocket Systems Launch Program, an office of Space Systems Command at Kirtland Air Force Base in New Mexico. The same office runs [[Orbital Services Program 4]]. It is not confirmed whether this contract is an order under that program or stands alone.

Rocket Lab's release does not name the rocket or say what the launches carry. Its website lists the launches under [[HASTE]].

## Rocket Lab's part

- Rocket Lab is the only contractor. Press reports of the Defense Department's notice say it is a fixed-price contract, won against two other offers (unofficial).
- Most of the launches are to fly from a new Rocket Lab site at the Pacific Spaceport Complex in Kodiak, Alaska: see [[Launch Complex 4]]. Rocket Lab said "primarily", so some may fly from elsewhere.
- The first launch flew from [[Launch Complex 2]] in Virginia in December 2026, less than six months after the award. The table below lists the launches as they fly.
- Whether the six extra launches have been ordered is not confirmed.

## Timeline

- 2026-07-27: Contract announced. First launch expected no earlier than the end of 2026.
- 2026-12-16: First launch, from Virginia.

## Launches

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", outcome as "Outcome"
from "Launch/Launches"
where contains(contract, [[]])
sort launch_date desc
```

## News

```dataview
table published as "Published"
from "News"
where contains(contract, [[]])
sort published desc
```

## Links

- [Rocket Lab: the award](https://investors.rocketlabcorp.com/news-releases/news-release-details/rocket-lab-awarded-record-266m-missile-defense-contract-us-space)
- [Air & Space Forces Magazine on the contract](https://www.airandspaceforces.com/space-force-rocket-lab-suborbital-launches-alaska-spaceport/)
- [Rocket Lab's page for the launches](https://rocketlabcorp.com/missions/launches/rslp/)
