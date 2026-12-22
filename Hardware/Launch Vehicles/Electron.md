---
headline: "Rocket Lab’s small-lift launch vehicle: two stages and a kick stage, LOX/kerosene, all carbon composite, 300 kg to LEO. Flying since 2017."
key_specs: ["Payload to LEO", "Height", "Wet Mass", "Stages"]
last_checked: 2026-12-21
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Hardware]] <span style="color: LightSlateGray">></span> Electron
## Summary

Electron is Rocket Lab’s small-lift orbital launch vehicle, built to give a small satellite a launch of its own instead of a shared ride to someone else’s orbit. It has two stages and a [[#Kick Stage]], and carries up to 300 kg to LEO or 200 kg to a 500 km sun-synchronous orbit. The structure is carbon composite throughout. All ten main engines are [[Rutherford]], the first electric-pump-fed engine to fly on an orbital rocket.

It first flew in May 2017, reached orbit on its second flight in January 2018, and passed 100 launches in November 2026. Rocket Lab says no other commercially developed rocket has reached 50 or 100 launches faster, and that Electron was the second most frequently launched orbital rocket in 2025.

Electron flies as an expendable vehicle. Rocket Lab brought nine first stages back from the ocean between 2020 and 2024 and flew one recovered engine again, but it has never reflown a stage, and the recovery team moved to [[Neutron]].

Rocket Lab’s own launch numbers include [[HASTE]], the suborbital version. The launch count and success rate at the top of this page are for orbital Electron only, and the flight record below shows both.

https://rocketlabcorp.com/launch/electron/
[Payload User’s Guide](https://rocketlabcorp.com/assets/Rocket-Lab-Electron-Payload-User-Guide-8.0.pdf)
https://en.wikipedia.org/wiki/Rocket_Lab_Electron

![[Pasted image 20250104035021.jpg]]

## Specifications

| Specification | Value |
| --- | --- |
| Height | 18 m / 59 ft |
| Diameter | 1.2 m / 3.9 ft |
| Stages | 2 + kick stage |
| Wet Mass | 13,000 kg / 28,660 lb |
| Payload to LEO | 300 kg / 661 lb |
| Payload to 500 km SSO | 200 kg / 440 lb |
| Structure | Carbon composite |
| Propellant | LOX / kerosene |
| First Stage Propulsion | 9 sea-level [[Rutherford]] |
| First Stage Thrust | 190 kN at lift-off, 224 kN peak |
| Second Stage Propulsion | 1 vacuum [[Rutherford]] |
| Second Stage Thrust | 25.8 kN (vacuum) |
| Specific impulse | 311 s first stage, 343 s second stage |
| Fairing | 1.2 m diameter, 2.5 m tall (standard) |
| Launch sites | [[Launch Complex 1]] and [[Launch Complex 2]] |
| Revenue per launch | \$8.7 million (average, January to September 2026) |

Notes on these numbers:

- **Mass.** 13,000 kg is the lift-off mass in Rocket Lab’s payload guide. Its [[02-26-26 10-K - Fiscal Year 2025|annual report for 2025]] says approximately 14,000 kg.
- **Payload.** Electron was introduced at 150 kg to a 500 km SSO and 225 kg to lower orbits. In August 2020 Rocket Lab raised that to 200 kg and 300 kg, mainly through better batteries for the engine pumps ([[Rocket Lab Increases Electron Payload Capacity, Enabling Interplanetary Missions and Reusability|release]]).
- **Thrust.** 224 kN is nine engines at 5,600 lbf (24.9 kN) each, the rating Rocket Lab gives for the sea-level Rutherford.
- **Price.** Rocket Lab publishes no list price. The figure is its reported average, and it includes HASTE. See [[#Price and cost]].

### Inside Electron

![[Pasted image 20250818181800.png|wide]]

## Design

### First stage
Nine sea-level Rutherfords, each on its own gimbal, burn for about two and a half minutes. The batteries that drive their pumps sit just above them in the power pack. The stage separates at around 80 km, and a pneumatic pusher parts it from the second stage.

![[Pasted image 20241229161524.jpg]]

### Second stage
One Rutherford with a longer nozzle takes the payload to orbit. Its pumps run on three battery packs, and two of them are dropped in flight as they run down, so the stage does not carry dead weight to orbit. All three in-flight failures since the first launch happened on this stage (see [[#Launch failures]]).

### Carbon composite structure
The tanks, stages and fairing are carbon composite, which Rocket Lab says cuts mass by as much as 40 percent against other materials. [[Peter Beck]] has said the whole vehicle is built in-house, from tanks and engines to software ([[Sourcery - Neutron Engine Tour#The Electron Rocket (14:03)|Sourcery, 15:08]]). Electron was Rocket Lab’s apprenticeship for the much larger composite structures of [[Neutron]].

![[Pasted image 20241229134729.jpg]]

### Autonomous flight termination
A computer on board, not a person on the ground, ends the flight if the rocket leaves its safe corridor. It flew alone for the first time in December 2019 on [[010 - Running Out Of Fingers|flight 10]], after four flights in shadow mode. Beck says the project started the day the first Electron was lost to a ground tracking fault ([[Rocket Lab - Working at Rocket Lab Factory Tour#Flight One's Bad Day (12:05)|factory tour, 13:13]]). It shortens the time between launches, because no ground crew or tracking equipment is needed for it.

## Propulsion

**First stage**: 9 [[Rutherford]]
**Second stage**: 1 [[Rutherford]] (vacuum version)

Rutherford replaces the gas generator and turbine of a conventional engine with electric motors and lithium polymer batteries. That trades battery mass for a much simpler engine. Its combustion chamber, injector, pumps and main propellant valves are 3D printed. By August 2026 more than 930 of them had been to space ([[Sourcery - Neutron Engine Tour#The Rutherford Engine (25:43)|Sourcery, 25:43]]).

![[Rutherford]]

## Performance

What Electron can carry depends on the altitude and the inclination of the orbit. This chart from Rocket Lab shows the limits for circular orbits. The kick stage is what makes the higher ones reachable, by firing again at the top of the climb.

![[Pasted image 20250711223143.png|wide]]

## Kick Stage

The kick stage is a small third stage under the payload, powered by one [[Curie]] engine that can restart. The second stage drops it off in an elliptical orbit. It coasts to the high point, fires to make the orbit circular, and points each satellite the right way before letting it go. It can then move to another orbit for the next customer, and finally lowers its own orbit so that it burns up.

Rocket Lab flew it unannounced on Electron’s second flight in January 2018. Since then it has shown:

- **Two orbits in one launch**: 400 km and then 385 km on [[010 - Running Out Of Fingers]] in December 2019.
- **A change of inclination**, on [[015 - In Focus]] in October 2020.
- **A climb to 1,200 km**, on [[018 - Another One Leaves the Crust]] in January 2021, with eight propellant tanks instead of four and 267 seconds of burn time.

[[Photon]], Rocket Lab’s first spacecraft, grew out of the kick stage. [[Pioneer]], [[Lightning]] and [[Explorer]] followed from it.

[Rocket Lab on the kick stage](https://rocketlabcorp.com/updates/the-kick-stage-responsible-orbital-deployment/)

![[Pasted image 20250112153620.jpg]]

### Kick Stage specifications

| Specification      | Value                  |
| ------------------ | ---------------------- |
| Height             | 405 mm                 |
| Diameter           | 1.2 m                  |
| Dry Mass           | 40 kg                  |
| Material           | Carbon Composite       |
| Engine             | [[Curie]]              |
| Propellant         | Liquid Bi-Propellant   |
| Propellant Storage | Carbon Composite Tanks |
| Thrusters          | 6 RCS                  |
| Thrust             | 120 N                  |

## Fairing and payload configurations

Most launches carry one customer. Electron can also carry a stack of CubeSats, two microsatellites side by side, or satellites on two kick stages, one above the other. The photo shows two Electrons with their fairings on, in the hangar at [[Launch Complex 1]].

![[Pasted image 20241221010138.png]]

![[Pasted image 20250818181556.png|wide]]

The fairing comes in more than one length. The two longest in this picture are for [[HASTE]]. It gives the standard one as 2.6 m, and the payload guide as 2.5 m.

![[Pasted image 20250218222249.png|wide]]

## Recovery and reuse

Rocket Lab first said it would not try to reuse Electron, because so small a rocket has little mass to spare for recovery hardware. In August 2019 it changed course and set out a plan in two steps: first bring a stage back from the ocean, then catch one in the air with a helicopter ([[Rocket Lab Announces Reusability Plans For Electron Rocket|release]]).

Landing on its engines was never an option at this size. Beck said that would use up 30 to 50 percent of the payload margin, so the atmosphere and a parachute had to do the braking ([[SpaceXCentric - Full Interview with Peter Beck#Electron Rocket Recovery and Parachute Systems|SpaceXCentric interview]]).

### Splashdown
The first stage turned itself around after separation, came back through the atmosphere, and opened a drogue and then a main parachute. A ship lifted it out of the sea. Rocket Lab says the stage slowed from more than 2,300 meters per second to about 10, and that its crew could have it out of the water in less than an hour.

![[Pasted image 20241229142906.jpg]]

### Helicopter catch
A Sikorsky S-92 hooked the parachute line of a returning stage at about 6,500 ft (2,000 m) in May 2022. The pilot felt the load behave differently from the practice runs and let it go, and the stage came down in the ocean. A second try that November was called off when contact with the stage dropped out. Rocket Lab went back to ocean landings after that and worked on waterproofing the stage.

![[Pasted image 20241230012346.jpg]]

### Every recovery flight

| Launch | Method | What happened |
| --- | --- | --- |
| [[010 - Running Out Of Fingers]] | Guided re-entry | The stage reached the sea in one piece and broke up on impact, as planned |
| [[011 - Birds of a Feather]] | Guided re-entry | Second test of the descent |
| [[016 - Return to Sender]] | Parachute, ocean | First booster recovered |
| [[020 - Running Out Of Toes]] | Parachute, ocean | Booster recovered, although the launch itself failed |
| [[022 - Love At First Insight]] | Parachute, ocean | Recovered, with a helicopter following it down for practice |
| [[026 - There And Back Again]] | Helicopter | Caught, then released. Recovered from the ocean |
| [[032 - Catch Me If You Can]] | Helicopter | Catch called off. Recovered from the ocean |
| [[035 - The Beat Goes On]] | Parachute, ocean | Splashed down |
| [[039 - Baby Come Back]] | Parachute, ocean | Recovered |
| [[040 - We Love The Nightlife]] | Parachute, ocean | Splashed down. One of its engines had already flown on flight 26 |
| [[043 - Four Of A Kind]] | Parachute, ocean | Recovered. Its tank went back to the production line in April 2024 |

### Why it stopped
No booster has been recovered since January 2024. In September 2025 Beck said the last one was sitting in the factory, ready to go down the line, but that he needed the recovery team on [[Neutron]] ([[NSF - Why is Rocket Lab So Interested in Mars#Electron Recovery Status (3:00)|NSF, 3:00]]). By November 2026 the case had gone too: production had become so much cheaper that he called the saving “negligible” ([[Scott O Q3 2026 Interview#Reusing Electron (30:22)|Scott O interview, 30:41]]).

What carried over is the knowledge. Beck says the flights gave Rocket Lab real re-entry data for Neutron’s heating and trajectory models, and that Electron still carries test materials, software and hardware for Neutron ([[Motley Fool - A 10 Year Plan to Win Space#Neutron and the Carbon Fiber Composite Advantage (11:54)|Motley Fool]]).

## Launch failures

Four Electron launches have failed to reach orbit. Each launch page has the full account.

| Launch | What went wrong | What changed |
| --- | --- | --- |
| [[001 - It's a Test]], May 2017 | Nothing on the rocket. A contractor’s ground equipment, set up wrongly, lost contact and safety officials ended the flight at 224 km | The contractor’s procedures were corrected. Rocket Lab began work on its own autonomous flight termination system |
| [[013 - Pics Or It Didn't Happen]], July 2020 | One electrical connection in the second stage was loose, heated up and came apart | New tests to find such faults on the ground |
| [[020 - Running Out Of Toes]], May 2021 | An igniter fault disturbed the engine computer, which steered the second-stage engine off course and shut it down | Backups added to the igniter system |
| [[041 - We Will Never Desert You]], September 2023 | An electrical arc shorted the second-stage batteries, and all power was lost in under a second | Harsher tests on the ground, and a battery section kept under pressure so that an arc is far less likely to form |

## Launch rate

Rocket Lab reached 50 launches seven years after the first, and 100 less than two and a half years later. Both counts include [[HASTE]].

![[Pasted image 20250818181326.png|wide]]

*Electron and other rockets, up to Electron’s 50th launch: flight number against years since the first launch.*

- **Shortest gap between two launches**: 21 hours 55 minutes in November 2024, from Virginia ([[055 - HASTE A La Vista]]) and then New Zealand ([[056 - Ice AIS Baby]]).
- **Shortest gap from one site**: less than 48 hours at [[Launch Complex 1]] in June 2025, between [[067 - Get The Hawk Outta Here]] and [[068 - Symphony In The Stars]].
- **Shortest notice**: 16 hours 42 minutes from the order to liftoff on [[090 - VICTUS HAZE|VICTUS HAZE]], for the U.S. Space Force in June 2026. Rocket Lab says that beat the previous record by more than 10 hours.

## Production

Engines are built in [[Long Beach Complex|Long Beach]], California. The tanks, fairings, batteries, wiring and kick stages come together at the [[Production Facility - Auckland, NZ|Auckland Production Complex]], where the rocket is also assembled. Engines and whole stages are fired at [[Propulsion Test Complex - Kopuku, NZ|Kopuku]] before they fly.

Rocket Lab built about 14 Electrons in 2024, 24 in 2025 and 17 in the first nine months of 2026. Beck says the factory was laid out for 52 a year, and that going past 50 would take a second line costing tens of millions of dollars. [[Adam Spice]] put the wait for a rate of 100 a year at about two years ([[Scott O Q3 2026 Interview#How Many Electrons a Year (25:20)|Scott O interview, 26:20]]).

![[Auckland Production Complex Electron line.jpg]]

## Price and cost

Rocket Lab reports what it earns and spends on an average launch. The averages include [[HASTE]].

| Period | Revenue per launch | Cost per launch |
| --- | --- | --- |
| 2023 | \$7.1 million | \$7.0 million |
| 2024 | \$7.8 million | \$5.7 million |
| 2025 | \$8.5 million | \$4.8 million |
| January to September 2026 | \$8.7 million | \$4.9 million |

The 2023 cost leaves out two one-off benefits that Rocket Lab lists separately. It puts the falling cost down to scale. [[Adam Spice]] said in December 2025 that Electron’s fixed costs, such as launch sites and production overhead, come to about \$40 million a year however often it flies ([[Goldman Sachs Industrials & Materials Conference 2025 - Adam Spice Interview#Margins: Electron Today and Neutron’s Path with Reusability (11:04)|Goldman Sachs conference, 11:22]]).

Beck says developing Electron took less than \$100 million, and that 80 people put the first one into orbit ([[Sourcery - Rocket Lab Headquarters Tour#What "Number 8 Wire" Means (5:45)|Sourcery, 6:19]]).

## Launch sites

### Launch Complex 1, New Zealand
[[Launch Complex 1]] on the Māhia Peninsula is Rocket Lab’s own, with two pads and room for up to 120 launches a year. Most Electrons fly from here, to inclinations from 38 to 120 degrees.

![[Pasted image 20250103012200.jpg]]

### Launch Complex 2, Virginia
[[Launch Complex 2]] on Wallops Island is for U.S. government customers that need to launch from American soil, and for every [[HASTE]] flight so far. It covers 38 to 60 degrees and is licensed for 8 launches a year. Electron first flew from here in January 2023.

![[Pasted image 20250117182853.jpg]]

## Notable flights

### It’s a Test
[[001 - It's a Test|The first Electron]] lifted off on May 25, 2017 with no customers on board. It reached space, which Rocket Lab says no orbital-class rocket had done from a private launch site before, but not orbit.

![[Pasted image 20250104212151.jpg]]

### CAPSTONE
In June 2022 [[027 - CAPSTONE|Electron sent a NASA satellite toward the Moon]]. The rocket is too small to do that alone, so a [[Photon]] spacecraft raised the orbit step by step over six days and released CAPSTONE on its way.

![[Pasted image 20250103003034.jpg]]

## Videos

### First launch, May 2017
![](https://www.youtube.com/watch?v=5Nyf035NKy4)

### Helicopter catch, May 2022
![](https://www.youtube.com/watch?v=6nODVPGHQcc)

### Moon mission, June 2022
![](https://www.youtube.com/watch?v=HptHSdDYHrU)

### 100th launch, November 2026
![](https://www.youtube.com/watch?v=kyR8kZ2XlhQ)

## Timeline

- 2013: Development of the [[Rutherford]] engine begins, and the first one is fired the same year.
- 2014-07-29: Electron is unveiled: [[Rocket Lab Unveils Electron|release]].
- 2016-03-31: Rutherford is qualified for flight after more than 200 hot fires: [[Rutherford Engine Qualified for Flight|release]].
- 2016-04-30: The second stage is qualified: [[Rocket Lab Qualifies Second Stage of Electron Launch Vehicle|release]].
- 2016-09-27: Launch Complex 1 is complete: [[Rocket Lab Launch Complex 1 Complete|release]].
- 2017-02-16: The first Electron arrives at the launch site: [[Electron Arrives at Rocket Lab Launch Complex 1|release]].
- 2017-05-25: First launch. Electron reaches space but not orbit: [[001 - It's a Test|launch]].
- 2018-01-21: First orbit, with a kick stage that had not been announced: [[002 - Still Testing|launch]].
- 2018-10-12: The Auckland factory opens, laid out for one Electron a week: [[The future of rocket manufacturing Rocket Lab unveils new high-volume production facility|release]].
- 2018-11-11: First commercial launch: [[003 - It's Business Time|launch]].
- 2019-08-06: Rocket Lab says it will try to recover and reuse the first stage: [[Rocket Lab Announces Reusability Plans For Electron Rocket|release]].
- 2019-12-06: First guided re-entry of a first stage, and first flight with autonomous flight termination alone: [[Rocket Lab Debuts Fully Autonomous Flight Termination System|release]].
- 2020-08-04: Payload rises to 300 kg: [[Rocket Lab Increases Electron Payload Capacity, Enabling Interplanetary Missions and Reusability|release]].
- 2020-11-20: First booster recovered: [[016 - Return to Sender|launch]].
- 2022-02-28: First launch from Pad B at Launch Complex 1: [[024 - The Owl's Night Continues|launch]].
- 2022-05-02: A helicopter catches a returning booster, and lets it go: [[026 - There And Back Again|launch]].
- 2022-06-28: Electron launches CAPSTONE toward the Moon: [[027 - CAPSTONE|launch]].
- 2023-01-24: First launch from Virginia: [[033 - Virginia is for Launch Lovers|launch]].
- 2023-06-18: First flight of [[HASTE]]: [[038 - Scout's Arrow|launch]].
- 2023-08-23: A recovered Rutherford engine flies again: [[Rocket Lab Launches 40th Electron Mission, Successfully Flies Reused Engine|release]].
- 2024-01-31: The last booster recovery so far: [[043 - Four Of A Kind|launch]].
- 2024-06-20: 50th launch: [[050 - No Time Toulouse|launch]].
- 2026-06-19: VICTUS HAZE lifts off 16 hours 42 minutes after the order: [[Rocket Lab Shatters Responsive Space Record Launches U.S. Space Force VICTUS HAZE Mission in 16 Hours 42 Minutes|release]].
- 2026-11-14: 100th launch: [[Rocket Lab Hits 100 Electron Launches, Fastest Commercial Rocket to Reach the Milestone|release]].

## Sources

Rocket Lab’s own pages, releases and filings come first. Where the archive has a page for one, it is linked in the text above.

- Rocket Lab’s Electron Payload User’s Guide (specifications, cutaway, performance chart and payload configurations)
- [[02-26-26 10-K - Fiscal Year 2025|Annual report for 2025]] (lift-off mass, composite structure, launch sites, 2025 ranking, revenue and cost per launch for 2023 to 2025)
- [[11-09-26 10-Q - Q3 2026|Quarterly report for Q3 2026]] (Electrons built, revenue and cost per launch for 2026)
- [[Rocket Lab Returns Previously Flown Electron to Production Line in Preparation for First Reflight]], April 11, 2024, and [[Rocket Lab Launches 16th Mission, Completes Booster Recovery]], November 22, 2020 (how recovery worked, stage separation)
- [[Rocket Lab Successfully Deploys 34 Satellites and Catches Rocket Booster Returning from Space with Helicopter]], May 2, 2022
- [[Rocket Lab successfully circularizes orbit with new Electron kick stage]], January 23, 2018, and [[Rocket Lab Demonstrates New Orbital Maneuvering Capability with Most Complex Kick Stage Mission Yet]], January 26, 2021
- [[Rocket Lab Successfully Launches 50th Electron Mission, Deploys Satellites for Kinéis]], June 21, 2024, and [[Rocket Lab Successfully Launches Two Missions in Less Than 24 Hours]], November 25, 2024
