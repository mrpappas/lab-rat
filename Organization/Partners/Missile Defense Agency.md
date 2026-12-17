---
name: Missile Defense Agency
website: https://www.mda.mil/
partner_type:
  - Government
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> Missile Defense Agency

**Website**: https://www.mda.mil/

The Missile Defense Agency (MDA) is a U.S. Department of Defense agency responsible for developing and fielding a layered Ballistic Missile Defense System (BMDS) to protect the U.S., its forces, allies, and friends from missile attacks in all flight phases. Formed in 2002, the MDA researches, develops, tests, and acquires systems that detect, track, intercept, and destroy incoming missiles, working to counter evolving threats from short-range to intercontinental ballistic missiles. 

![[Pasted image 20251211021925.png|300]]

## ## Launches

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", target_orbit + " | " + payload_mass as "Orbit & Mass", outcome as "Outcome"
from "Launch/Launches"
where contains(customer, [[]])
sort launch_date desc
```

## News
```dataview
table published as "Published"
from "News"
where contains(customer, [[]])
sort published desc
```