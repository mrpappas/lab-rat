---
headline: "A U.S. Department of Defense program that tests hypersonic technology on commercial rockets. Rocket Lab's HASTE has flown for it since 2023, and in March 2026 won a $190 million order for 20 more flights."
kind: Program
status: Open
customer: "[[U.S. Department of Defense]]"
ceiling: "$1.45 billion"
awarded: 2023-04-17
period: "MACH-TB 2.0 runs for five years from January 2025"
vehicle:
  - "[[HASTE]]"
ordered: 26
ordered_unconfirmed: 24
last_checked: 2026-12-18
---
[[Home|🏠]]  <span style="color: LightSlateGray">></span>  <span class="no-hover">[[Contracts]]</span>  <span style="color: LightSlateGray">></span>  MACH-TB

## Summary

MACH-TB (Multi-Service Advanced Capability Hypersonic Test Bed) is a [[U.S. Department of Defense]] program for testing hypersonic technology in real flight, more often and for less money than the military's own test flights. It is run by the department's Test Resource Management Center with the Naval Surface Warfare Center, Crane Division. Instead of building its own rockets, it buys flights on commercial ones.

Rocket Lab does not hold a contract with the government here. A lead contractor runs each round and buys the flights:

- **MACH-TB (the first round)**: led by Dynetics, a part of [[Leidos]], from 2022.
- **MACH-TB 2.0**: [[Kratos]] won the lead role for flight testing (Task Area 1) in January 2025, a five-year contract worth up to \$1.45 billion in total. That figure is the limit of Kratos's contract, not money promised to Rocket Lab.

## Rocket Lab's part

- Rocket Lab flies the tests on [[HASTE]], a version of Electron that does not go to orbit, from [[Launch Complex 2]] in Virginia.
- It flew the program's first test in June 2023 and has won four orders, listed below. The largest, \$190 million for 20 flights, was Rocket Lab's biggest launch contract when it was signed.
- Rocket Lab names the customer of some HASTE launches and not others. Four HASTE launches in 2025 and 2026 were for customers it has not named ([[071 - JENNA]], [[072 - JUSTIN]], [[086 - Bubbles]] and [[089 - Curveball]]). It is not confirmed whether any of them were MACH-TB flights. The tracker Next Spaceflight lists 086 as one (unofficial).

## Orders

### First flight for Leidos

- **Ordered**: Announced 2023-04-17
- **Value**: Not disclosed
- **Launches**: [[038 - Scout's Arrow]]
- **Status**: Complete

Dynetics chose Rocket Lab to fly for MACH-TB. This was also the first HASTE launch.

### Four more launches for Leidos

- **Ordered**: 2023-09-12
- **Value**: Not disclosed
- **Launches**: [[055 - HASTE A La Vista]] is confirmed. [[057 - Stonehenge]] matches a MACH-TB flight that Rocket Lab's website dates to December 2024, but Rocket Lab has not named it. The others are not confirmed
- **Status**: Not confirmed how many of the four have flown

The four were planned for 2024 and 2025. In April 2025 Rocket Lab said the deal was still under way.

### First full-scale flight for MACH-TB 2.0

- **Ordered**: 2025-04-23
- **Value**: Not disclosed
- **Launches**: One. Not confirmed whether it has flown
- **Status**: Not confirmed

[[Kratos]] chose HASTE for the first full-scale test flight of the second round. It was planned for no earlier than the first quarter of 2026. Rocket Lab had joined the Kratos team in January 2025.

### Block buy of 20 flights

- **Ordered**: 2026-03-18
- **Value**: \$190 million
- **Launches**: 20 over four years. Not confirmed how many have flown. See [[Upcoming Launches]]
- **Status**: Active

Twenty hypersonic test flights under the part of MACH-TB 2.0 that Kratos leads. Rocket Lab expected the first within months of signing.

## Timeline

- 2023-04-17: Rocket Lab introduces HASTE and says Dynetics has chosen it for MACH-TB.
- 2023-06: First HASTE launch, for Leidos.
- 2023-09-12: Leidos orders four more launches.
- 2024-11: A MACH-TB test flies on HASTE (launch 055).
- 2025-01-07: Rocket Lab joins the Kratos team for MACH-TB 2.0.
- 2025-04-23: Kratos orders the first full-scale MACH-TB 2.0 flight.
- 2026-03-18: The \$190 million order for 20 flights.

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

- [Rocket Lab: the \$190 million order](https://investors.rocketlabcorp.com/news-releases/news-release-details/rocket-lab-secures-190m-contract-20x-haste-launches-cements)
- [Rocket Lab's page for HASTE and MACH-TB 2.0](https://rocketlabcorp.com/missions/upcoming-missions/haste-for-mach-tb-2-0/)
- [Dynetics: the first MACH-TB contract](https://www.prnewswire.com/news-releases/dynetics-awarded-new-contract-to-increase-hypersonic-flight-testing-tempo-301654753.html)
- [DefenseScoop: Kratos wins MACH-TB 2.0](https://defensescoop.com/2025/01/06/kratos-mach-tb-2-award-hypersonic-test-bed-program/)
- [[Rocket Lab Secures $190M Contract for 20x HASTE Launches, Cements Hypersonics Leadership with Department of War Partnership]]
- [[Rocket Lab Signs Deal with Leidos to Launch Four HASTE Missions]]
- [[Rocket Lab Selected by Kratos to Deliver Hypersonic Test Launches for DoD with HASTE Rocket]]
- [[Rocket Lab Awarded New HASTE Launch Contract for the DOD by Kratos]]
