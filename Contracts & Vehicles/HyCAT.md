---
headline: "The Defense Innovation Unit's program for cheaper and more frequent hypersonic flight tests. Rocket Lab was chosen in 2023, and two HASTE launches have flown under it."
kind: Program
status: Unknown
customer: "[[Defense Innovation Unit]]"
awarded: 2023-04-17
vehicle:
  - "[[HASTE]]"
last_checked: 2026-12-18
---
[[Home|🏠]]  <span style="color: LightSlateGray">></span>  <span class="no-hover">[[Contracts & Vehicles]]</span>  <span style="color: LightSlateGray">></span>  HyCAT

DIU's announcement: https://www.diu.mil/latest/diu-awards-first-contracts-for-prototyping-low-cost-high-cadence-long

## Summary

HyCAT (Hypersonic and High-Cadence Airborne Testing Capabilities) is a program of the [[Defense Innovation Unit]], the part of the U.S. military that works with commercial technology companies. It looks for ways to test hypersonic technology in flight more often and for less money than traditional tests.

It is a program, not a single deal. Being chosen earns nothing by itself: each launch is a separate agreement.

No official source gives the program's ceiling, its end date or the price of either launch. Whether more launches can be ordered under it is not confirmed.

## Rocket Lab's part

- Rocket Lab announced on April 17, 2023, the day it introduced [[HASTE]], that the unit had chosen it to prototype hypersonic launches on HASTE. The day the unit made the choice is not confirmed.
- The work is done by Rocket Lab National Security, its subsidiary for U.S. defense and intelligence customers.
- Two HASTE launches have flown under the program, both from [[Launch Complex 2]] in Virginia and both successfully. The table below lists them.

## Orders

### DART AE

- **Ordered**: 2023-11-08
- **Value**: Not disclosed
- **Launches**: [[082 - That's Not A Knife]]
- **Status**: Flown. It carried DART AE, a scramjet-powered test aircraft built by [[Hypersonix]] of Australia. It was planned for early 2025 and flew in February 2026.

### Missile Defense Agency test

- **Ordered**: Not announced at the time. Rocket Lab said the launch came within 14 months of signing.
- **Value**: Not disclosed
- **Launches**: [[075 - Prometheus Run]]
- **Status**: Flown. The [[Missile Defense Agency]] led the mission.

## Timeline

- 2023-04-17: Rocket Lab says it has been chosen for the program.
- 2023-11-08: A HASTE launch for the DART AE aircraft is signed.
- 2025-11-18: The first launch under the program flies, for the Missile Defense Agency.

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

- [[Rocket Lab Introduces Suborbital Testbed Rocket, Selected for Hypersonic Test Flights]]
- [[Rocket Lab Adds New HASTE Launch from Virginia for the Department of Defense’s Defense Innovation Unit]]
- [[Rocket Lab Successfully Launches HASTE Mission for Defense Innovation Unit, Missile Defense Agency]]
