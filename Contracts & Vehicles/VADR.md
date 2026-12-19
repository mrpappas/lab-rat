---
headline: "NASA's contract for buying low-cost launches of small science satellites. Electron has been on it since 2022 and Neutron since 2025, and NASA has ordered eight Electron launches through it."
kind: Program
status: Open
customer: "[[NASA]]"
ceiling: "$300 million"
awarded: 2022-01-27
period: "NASA gave a 10-year ordering period in June 2026; the end date is not confirmed"
vehicle:
  - "[[Electron]]"
  - "[[Neutron]]"
last_checked: 2026-12-18
---
[[Home|🏠]]  <span style="color: LightSlateGray">></span>  <span class="no-hover">[[Contracts & Vehicles]]</span>  <span style="color: LightSlateGray">></span>  VADR

NASA's VADR page: https://www.nasa.gov/vadr-venture-class-acquisition-of-dedicated-and-rideshare-launch-services/

![[Pasted image 20250803101356.png|300]]

## Summary

VADR (Venture-Class Acquisition of Dedicated and Rideshare) is the contract [[NASA]] uses to buy launches for small satellites, from CubeSats up to its lower-cost "Class D" science missions. NASA accepts more risk on these launches and asks for less paperwork than on its larger missions, which keeps the price down.

It is a program, not a single deal. NASA chose 13 launch companies in 2022, Rocket Lab among them, and added three more in 2024. Being on the contract earns nothing by itself: NASA puts each launch out to those companies, and the winner gets a fixed-price order. All the orders together can be worth at most \$300 million.

The contract started with a five-year ordering period, which NASA gave as running to February 3, 2027. In June 2026 NASA described the ordering period as 10 years. It has not published the new end date.

On November 7, 2026 NASA gave six VADR orders worth about \$1.3 billion together, for Moon cargo, to other companies (none to Rocket Lab). That is more than \$300 million, so the ceiling has been raised. Trade press gives the new ceiling as \$5 billion (unofficial). NASA's own VADR page still said \$300 million on December 18, 2026.

## Rocket Lab's part

- [[Electron]] was one of the rockets chosen when the contract began in January 2022.
- [[Neutron]] was added in January 2025, so Rocket Lab can also bid for larger NASA payloads. NASA has not ordered a Neutron launch under VADR.
- NASA has ordered eight Electron launches in four orders. Four have flown, all successfully.

## Orders

### TROPICS

- **Ordered**: 2022-11-23
- **Value**: Not disclosed. \$12.99 million according to procurement databases quoted by SpaceNews (unofficial)
- **Launches**: [[036 - Rocket Like A Hurricane]] and [[037 - Coming To A Storm Near You]]
- **Status**: Complete

Two Electron launches put four small storm-watching satellites into orbit in May 2023. NASA moved the mission to Rocket Lab after the first TROPICS launch, on another company's rocket, failed.

### PREFIRE

- **Ordered**: 2023-08-14
- **Value**: Not disclosed
- **Launches**: [[048 - Ready, Aim, Prefire]] and [[049 - PREFIRE and ICE]]
- **Status**: Complete

Two Electron launches, each with one satellite that measures the heat the Arctic and Antarctic give off.

### Aspera

- **Ordered**: 2025-05-14
- **Value**: Not disclosed
- **Launches**: One, not flown yet. See [[Aspera]]
- **Status**: Awaiting launch

One Electron launch of a small ultraviolet telescope.

### PolSIR and TSIS-2

- **Ordered**: 2026-06-25
- **Value**: Not disclosed
- **Launches**: Three, not flown yet. See [[Upcoming Launches]]
- **Status**: Awaiting launch

Two orders announced together. PolSIR is two small satellites that study ice clouds, each on its own Electron, no earlier than June 2027. TSIS-2 measures the energy the Sun sends to Earth and has one Electron launch in early 2027. All three launch from [[Launch Complex 1]].

## Timeline

- 2022-01-27: Rocket Lab chosen for VADR with Electron.
- 2022-11-23: NASA orders the two TROPICS launches.
- 2023-05: Both TROPICS launches fly.
- 2023-08-14: NASA orders the two PREFIRE launches.
- 2024-05: First PREFIRE launch.
- 2024-06: Second PREFIRE launch.
- 2025-01-09: Neutron added to VADR.
- 2025-05-14: NASA orders the Aspera launch.
- 2026-06-25: NASA orders three launches for PolSIR and TSIS-2.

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

- [NASA: 13 companies to provide Venture Class launch services](https://www.nasa.gov/news-release/13-companies-to-provide-venture-class-launch-services-for-nasa)
- [NASA: the TROPICS order](https://www.nasa.gov/news-release/nasa-awards-launch-services-task-order-for-tropics-cubesats-mission/)
- [SpaceNews on the PREFIRE order, with the TROPICS value](https://spacenews.com/rocket-lab-to-launch-pair-of-nasa-earth-science-cubesats)
- [NASA: the Aspera order](https://www.nasa.gov/news-release/nasa-awards-launch-service-task-order-for-asperas-galaxy-mission/)
- [NASA: the PolSIR and TSIS-2 orders](https://www.nasa.gov/missions/tsis-2/nasa-selects-rocket-lab-to-launch-sun-earth-science-missions)
- [[NASA Selects Rocket Lab to Launch Sun, Earth Sciences Missions]]
- [[Rocket Lab Selected to Provide Venture Class Launch Services for NASA]]
- [[Rocket Lab Selected by NASA to Provide Neutron Launch Services Under VADR Launch Contract]]
