---
title: Electron upgrade simulator
headline: "A parametric performance model of Electron: tank stretch, thrust, specific impulse, dry mass and battery specific energy against payload to LEO and SSO. Rocket Lab has a Mass to Orbit project to raise Electron's payload capacity and has published no configuration for it, so the numbers here are our own estimates."
last_checked: 2026-12-27
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Hardware]] <span style="color: LightSlateGray">></span> [[Electron]] <span style="color: LightSlateGray">></span> Upgrade simulator

On the website this page is interactive: https://rklb.wiki/hardware/launch-vehicles/electron-upgrade-simulator

It has a slider for each parameter, a side view of [[Electron]] to scale that lengthens with the tanks, and the resulting payload, lift-off mass and thrust-to-weight ratio. The website builds it from the table under "Starting numbers" and shows the sections after it as they are written.

## Summary

Electron has been upgraded in blocks before: a stage 2 tank stretch in 2018, a first stage block upgrade in 2019, and a battery upgrade in 2020 that took the LEO payload from 225 kg to 300 kg. In 2026 Rocket Lab was recruiting for a "Mass to Orbit" project aimed at increasing Electron's payload capacity. It has published no configuration or performance figures for it, so this page estimates what each candidate change would yield. The model is a two-stage rocket-equation model calibrated to the published payload, with a linear gravity-loss correction: treat its outputs as accurate to roughly ±15% of the payload change. The sources are under "What Rocket Lab has changed so far".

## Starting numbers

The baseline vehicle. The website reads the first number in each value, so a figure corrected here is corrected in the simulator. Keep the names in the first column.

Rocket Lab publishes vehicle-level figures but no stage mass breakdown. The stage masses are community figures that sum to the published lift-off mass, and the battery masses are our own estimates. Both are marked.

| Quantity | Value | Source |
| --- | --- | --- |
| Height | 18 m | [[Electron#Specifications\|Electron]], from Rocket Lab's page |
| Diameter | 1.2 m | [[Electron#Specifications\|Electron]], from Rocket Lab's page |
| Payload to LEO | 300 kg | [[Electron#Specifications\|Electron]], from Rocket Lab's page |
| Payload to 500 km SSO | 200 kg | [[Electron#Specifications\|Electron]], from the Payload User's Guide |
| Lift-off thrust | 190 kN | [[Electron#Specifications\|Electron]], from Rocket Lab's page |
| Second stage thrust | 25.8 kN | [[Electron#Specifications\|Electron]], from Rocket Lab's page |
| First stage specific impulse | 300 s | Our estimate of the trajectory-averaged value. Rocket Lab gives 311 s, a vacuum figure for a LOX/kerosene engine of this class |
| Second stage specific impulse | 343 s | [[Electron#Specifications\|Electron]], from Rocket Lab's page |
| First stage burn time | 150 s | "About two and a half minutes" ([[Electron#First stage\|Electron]]) |
| Second stage burn time | 300 s | "Approximately five minutes" (Payload User's Guide 8.0) |
| First stage engines | 9 | [[Electron#Specifications\|Electron]] |
| Engine mass | 35 kg | [[Rutherford#Specifications\|Rutherford]], from Wikipedia. Used for the vacuum engine too |
| First stage propellant | 9,250 kg | Community figure (unofficial) |
| First stage dry mass | 950 kg | Community figure (unofficial) |
| First stage batteries | 250 kg | Our estimate, included in the dry mass: about 670 kW of pump power for 150 s at 100 to 110 Wh/kg, pack level |
| Second stage propellant | 2,150 kg | Community figure of 2,050 kg (unofficial), raised so that the total is the published 13,000 kg |
| Second stage dry mass | 250 kg | Community figure (unofficial) |
| Second stage batteries | 60 kg | Our estimate, included in the dry mass: 74 kW of pump power for 300 s. Three packs, two jettisoned in flight |
| Fairing | 44 kg | Wikipedia, citing the Payload User's Guide |
| Kick stage dry mass | 40 kg | [[Electron#Kick Stage specifications\|Electron]] |
| Propellant per metre of tank | 1,150 kg | Derived: 1.13 m³ per metre of 1.2 m barrel, at a bulk density of about 1,020 kg/m³ for LOX/RP-1 at O/F 2.6 |
| First stage structure per metre of tank | 25 kg | Our estimate: composite barrel, feedlines and harness |
| Second stage structure per metre of tank | 20 kg | Our estimate |
| First stage gravity loss | 0.5 | Our estimate: gravity loss per added second of burn, as a fraction of g₀ |
| Second stage gravity loss | 0.08 | Our estimate: the same for stage 2, which burns at a shallow flight path angle |
| Engine mass per thrust | 0.3 | Our estimate: % engine mass per 1% of thrust |

The masses sum to 12,984 kg with a 300 kg payload. Rocket Lab gives the lift-off mass as 13,000 kg in its payload guide and as approximately 14,000 kg in its [[02-26-26 10-K - Fiscal Year 2025|annual report for 2025]]. Lift-off T/W is 190 kN ÷ (12,984 kg × g₀) = 1.49.

## How the model works

**Calibration.** Ideal Δv per stage is from the Tsiolkovsky equation, Δv = Isp × g₀ × ln(m₀ ÷ m₁), with g₀ = 9.80665 m/s². For the baseline with 300 kg on board, stage 1 gives 3,666 m/s and stage 2 gives 5,315 m/s, 8,982 m/s in total (unrounded). That total is taken as the Δv required for LEO including gravity, drag and steering losses, because it is what the flight vehicle achieves. The 500 km SSO case is calibrated the same way with 200 kg.

**Solution.** The sliders change masses, thrust and specific impulse. The model solves for the payload at which the modified vehicle's ideal Δv, less the added gravity loss, equals the calibrated requirement. The result is a difference from the baseline, so errors in the absolute stage masses largely cancel.

**Tank stretch.** Propellant scales at 1,150 kg per metre of barrel, and structure at 25 kg/m on stage 1 and 20 kg/m on stage 2. Rutherford is electric-pump-fed, so pump energy scales with propellant mass and battery mass is scaled in proportion. A gas-generator engine has no equivalent penalty.

**Gravity loss.** Burn time scales with propellant mass over thrust, from 150 s and 300 s at baseline. Each added second of burn costs 0.5 g₀ on stage 1 and 0.08 g₀ on stage 2. A thrust increase shortens the burn and recovers loss at the same rates.

**Stage 2 battery jettison.** Stage 2 carries three battery packs and jettisons two as they deplete. The burn is split into three equal propellant fractions, with one pack dropped after the first and after the second.

**Engine mass.** Engine mass grows 0.3% per 1% of thrust. The engine mass slider applies to all ten engines.

**Limits flagged.** Lift-off T/W below 1.25 (caution) and below 1.15 (outside the model's range), stage 2 T/W at ignition below 0.7, and a fineness ratio above 17.5 (baseline 15.0).

## What it leaves out

- **Trajectory.** No ascent simulation. Drag loss, steering loss and max-q are not computed, and the gravity-loss term is linear in burn time.
- **Throttling.** Rocket Lab gives 190 kN at lift-off and 224 kN at peak. The model uses one thrust level per stage.
- **Structural loads.** Mass is added for the new barrel only. Higher bending moments on a longer vehicle and higher axial load on the lower tank are not sized.
- **Battery power.** Higher thrust raises pump power, and usable specific energy falls at higher discharge rates. The model scales battery mass with energy only.
- **Kick stage propellant** and its circularization burn. The kick stage's dry mass is carried as inert mass on stage 2.
- **Fairing.** Held at 44 kg and jettisoned at stage 2 ignition. A heavier payload may need a longer one.
- **Ground systems.** The launch mount, strongback and production tooling are sized for an 18 m vehicle.
- **Cost.**

The battery masses may be underestimated. In August 2020 Rocket Lab raised the LEO payload from 225 kg to 300 kg and attributed it mainly to battery improvements. In this model a 40% gain in specific energy yields about 15 kg. Either the flight batteries are heavier than assumed here, or other changes accompanied them.

## What Rocket Lab has changed so far

- **January 2018, stage 2 tank stretch.** The second Electron flew with stretched stage 2 propellant tanks for a longer burn. Rocket Lab's Shaun O'Donnell called it "really just a tank stretch", with no change to the engines. [Spaceflight Now, December 7, 2017](https://spaceflightnow.com/2017/12/07/rocket-lab-pushes-back-second-electron-launch-by-one-day/)
- **December 2019, first stage block upgrade.** The tenth Electron flew a first stage with guidance and navigation hardware, S-band telemetry and flight computers for a guided re-entry, which Rocket Lab called a block upgrade. [[Next Generation Electron Booster on the Pad  for Rocket Lab’s 10th Mission|Release of November 5, 2019]]
- **August 2020, batteries.** Payload to LEO rose from 225 kg to 300 kg, and to a 500 km SSO from 150 kg to 200 kg, mainly through advances in the pump batteries. [[Rocket Lab Increases Electron Payload Capacity, Enabling Interplanetary Missions and Reusability|Release of August 4, 2020]]
- **Thrust.** Rocket Lab's page gives 190 kN at lift-off and 224 kN at peak. Wikipedia's article still carries an earlier 162 kN for the first stage. The archive has no Rocket Lab source for when the figure changed.
- **HASTE.** The suborbital [[HASTE]] carries up to 700 kg on the same airframe and engines. [[Peter Beck]] has said 700 kg needs no change to the vehicle and that the structural limit is about 1,500 kg in theory ([[Dave G Investing Q1 2026 Interview#How Much HASTE Can Carry (2:48)|Dave G interview, 4:05]]).
- **2026, "Mass to Orbit" project.** A Rocket Lab listing for a mechanical development intern on the Electron team in Auckland describes the role as part of "our Mass to Orbit project, aimed at increasing payload capacity and optimizing propulsion performance for the Electron launch vehicle", through weight reduction and engine performance on [[Rutherford]] and the stage 3 propulsion system. The listing does not describe the configuration or give a payload target. [Rocket Lab careers](https://job-boards.greenhouse.io/rocketlab/jobs/7821134003), read on 2026-12-27; a copy on another job board is dated August 17, 2026.

## Sources

- [[Electron]], [[Rutherford]] and [[HASTE]] in this archive, and the Rocket Lab pages, payload guide and filings they name
- [Rocket Lab's Electron page](https://rocketlabcorp.com/launch/electron/) (thrust, specific impulse, lift-off mass, payload)
- [Payload User's Guide 8.0](https://rocketlabcorp.com/assets/Rocket-Lab-Electron-Payload-User-Guide-8.0.pdf) (payload to SSO, second stage burn time)
- [Wikipedia, Rocket Lab Electron](https://en.wikipedia.org/wiki/Rocket_Lab_Electron) (fairing mass, earlier thrust figure)
- The stage masses have circulated among followers of Rocket Lab since the first flights, for example on the [r/RocketLab wiki](https://www.reddit.com/r/rocketlab/wiki/vehicles). No Rocket Lab document in the archive gives them.
