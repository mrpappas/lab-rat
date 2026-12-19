---
headline: "The U.S. Space Force's contract for ordering small launches at short notice. Rocket Lab has been on it since it began in 2019 and has flown one order, STP-S30."
kind: Program
status: Open
customer: "[[U.S. Space Force]]"
ceiling: "$986 million"
awarded: 2019-10-10
period: "Orders through October 2028"
vehicle:
  - "[[Electron]]"
  - "[[Neutron]]"
ordered: 1
last_checked: 2026-12-18
---
[[Home|🏠]]  <span style="color: LightSlateGray">></span>  <span class="no-hover">[[Contracts]]</span>  <span style="color: LightSlateGray">></span>  OSP-4

[[OSP-4_Starts_Here (2).pdf|The request for proposals (PDF)]]

![[Pasted image 20250803155409.png|300]]

## Summary

Orbital Services Program-4 (OSP-4) is the contract the [[U.S. Space Force]] uses to buy launches for payloads of about 400 pounds (180 kg) or more, with the launch 12 to 24 months after the order. It can be used faster than that for Tactically Responsive Space missions. The Rocket Systems Launch Program, an office of Space Systems Command at Kirtland Air Force Base in New Mexico, runs it.

It is a program, not a single deal. The companies on it compete for each launch, and all the orders together can be worth at most \$986 million. When it began, the Air Force expected to buy about 20 launches over nine years.

Eight companies were chosen on October 10, 2019: Rocket Lab, SpaceX, United Launch Alliance, Northrop Grumman, Firefly, VOX Space, X-Bow and Aevum. ABL Space Systems, Astra and Relativity Space were added in August 2021, and Blue Origin and Stoke Space in July 2024.

## Rocket Lab's part

- [[Electron]] has been on the contract since it began.
- [[Neutron]] is also on it: Rocket Lab said so in January 2025. The date it was added is not confirmed.
- Rocket Lab has won one order that it has named, [[STP-S30]].

The same office awarded Rocket Lab a separate \$266 million contract for suborbital launches in July 2026: see [[Space Force Suborbital Launch Contract 2026]]. It is not confirmed whether that is an order under OSP-4.

## Orders

### STP-S30

- **Ordered**: 2024-04-08
- **Value**: \$14.49 million
- **Launches**: [[078 - Don't Be Such A Square]]
- **Status**: Complete

One Electron launch from [[Launch Complex 2]] in December 2025 for the Space Test Program. See [[STP-S30]].

## Timeline

- 2019-10-10: Rocket Lab chosen for OSP-4 with Electron.
- 2024-04-08: The Space Force orders the STP-S30 launch.
- 2025-01-09: Rocket Lab says Neutron is on the contract too.
- 2025-12-18: STP-S30 launches.

## Launches

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", outcome as "Outcome"
from "Launch/Launches"
where contains(contract, [[]])
sort launch_date desc
```

## Missions

```dataview
table status as "Status", announced as "Announced"
from "Missions"
where contains(contract, [[]])
sort announced desc
```

## News

```dataview
table published as "Published"
from "News"
where contains(contract, [[]])
sort published desc
```

## Links

- [Space Force: the 2019 award](https://www.losangeles.spaceforce.mil/News/Article-Display/Article/1990400/space-and-missile-systems-center-awards-orbital-services-program-osp-4-contracts/)
- [SpaceNews: the three companies added in 2021](https://spacenews.com/?p=117616)
- [GovCon Wire: Blue Origin and Stoke Space added in 2024](https://www.govconwire.com/2024/07/space-force-selects-blue-origin-stoke-space-as-additional-launch-providers-under-2nd-on-ramp-to-osp-4-contract/)
- [[U.S. Space Force Awards Rocket Lab Launch Contract for Space Test Program (STP)-S30]]
