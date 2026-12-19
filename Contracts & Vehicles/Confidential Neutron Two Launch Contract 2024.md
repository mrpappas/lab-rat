---
headline: "The first Neutron launches ever sold: two for a satellite constellation operator Rocket Lab has not named, signed in November 2024."
kind: Deal
status: Active
customer: "Confidential customer"
awarded: 2024-11-12
period: "Launches from mid-2026, as announced"
vehicle:
  - "[[Neutron]]"
launches: 2
last_checked: 2026-12-18
---
[[Home|🏠]]  <span style="color: LightSlateGray">></span>  <span class="no-hover">[[Contracts & Vehicles]]</span>  <span style="color: LightSlateGray">></span>  Confidential Neutron Two Launch Contract 2024

## Summary

A contract for two dedicated [[Neutron]] launches from [[Launch Complex 3]] in Virginia. Rocket Lab has not named the customer, only described it as a commercial operator of a satellite constellation. Its value was not disclosed.

Rocket Lab said the deal could lead to Neutron launching the customer's whole constellation. Nothing more has been announced about that.

## Rocket Lab's part

- These were the first Neutron launches Rocket Lab sold.
- The launches were to start from mid-2026. That was said when Neutron's first flight was expected in 2025. The first flight is now due no earlier than 2027, and Rocket Lab has not given new dates for this contract.
- Neutron has not flown, so neither launch has.

## Timeline

- 2024-11-12: Contract announced.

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

- [[Rocket Lab Signs Multi-Launch Contract for Neutron with Confidential Commercial Satellite Constellation Operator]]
- [[Neutron#Launch contracts|Every Neutron launch deal]]
