---
tags: [contracts, vehicles, rocket-lab]
aliases: ["Contract Vehicles", "IDIQs"]
---
[[Home|🏠]]  <span style="color: LightSlateGray">></span>  Contracts & Vehicles

Every program Rocket Lab can win orders from, every government award and every customer deal for more than one launch, newest first. A launch bought on its own stays on its launch page, and a spacecraft award is on its mission page.

## Programs

Contracts that several companies are on. Being on one earns nothing by itself: the customer orders from it launch by launch.

```dataview
table customer as "Customer", status as "Status", ceiling as "Ceiling"
from "Contracts & Vehicles"
where kind = "Program"
sort awarded desc
```

## Awards

Government contracts given to Rocket Lab for work that is not a single mission.

```dataview
table customer as "Customer", status as "Status", value as "Value"
from "Contracts & Vehicles"
where kind = "Award"
sort awarded desc
```

## Launch deals

Customer contracts for more than one launch.

```dataview
table customer as "Customer", launches as "Launches", status as "Status"
from "Contracts & Vehicles"
where kind = "Deal"
sort awarded desc
```

## Funding

Grants. They pay Rocket Lab to build something for itself, and are not contracts for work.

```dataview
table customer as "From", status as "Status", value as "Value"
from "Contracts & Vehicles"
where kind = "Funding"
sort awarded desc
```

## Spacecraft awards

Contracts to build spacecraft or parts are on their mission pages. These are the ones with a published value.

```dataview
table customer as "Customer", contract_value as "Value", status as "Status"
from "Missions"
where contract_value
sort announced desc
```
