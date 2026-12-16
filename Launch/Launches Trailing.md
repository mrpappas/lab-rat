[[Home|🏠]]  <span style="color: LightSlateGray">></span> [[Launches]] <span style="color: LightSlateGray">></span> Launches Trailing
## 12 Months

All Launches in the Last 12 Months

%% DATAVIEW_PUBLISHER: start
```
TABLE WITHOUT ID
  file.link as "Launch",
  customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)",
  vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass",
  outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date
  AND regexreplace(launch_date, " .*", "") >= dateformat(date(today) - dur(12 months), "yyyy-MM-dd")
  AND regexreplace(launch_date, " .*", "") <= dateformat(date(today), "yyyy-MM-dd")
SORT launch_date DESC


```
%%

| Launch                                                                                                      | Customer                                                                                                                                                                      | Date (UTC) | Vehicle                                            | Orbit & Mass                | Outcome |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------- | --------------------------- | ------- |
| [[Launch/Launches/083 - Insight At Speed Is A Friend Indeed.md\|083 - Insight At Speed Is A Friend Indeed]] | Confidential Customer                                                                                                                                                         | 2026-03-06 | [[Hardware/Launch Vehicles/Electron.md\|Electron]] | 470 km \| 42° \| Unknown    | ✅       |
| [[Launch/Launches/082 - That's Not A Knife.md\|082 - That's Not A Knife]]                                   | [[Organization/Partners/Hypersonix.md\|Hypersonix]]                                                                                                                           | 2026-02-27 | [[Hardware/Launch Vehicles/HASTE.md\|HASTE]]       | n/a \| Unknown              | ✅       |
| [[Launch/Launches/081 - Bridging The Swarm.md\|081 - Bridging The Swarm]]                                   | [[Organization/Partners/KAIST.md\|KAIST]]                                                                                                                                     | 2026-01-30 | [[Hardware/Launch Vehicles/Electron.md\|Electron]] | 540 km \| 97.4° \| < 100 kg | ✅       |
| [[Launch/Launches/080 - The Cosmos Will See You Now.md\|080 - The Cosmos Will See You Now]]                 | [[Organization/Partners/Open Cosmos.md\|Open Cosmos]]                                                                                                                         | 2026-01-22 | [[Hardware/Launch Vehicles/Electron.md\|Electron]] | 1050 km \| 89° \| Unknown   | ✅       |
| [[Launch/Launches/079 - The Wisdom God Guides.md\|079 - The Wisdom God Guides]]                             | [[Organization/Partners/iQPS.md\|iQPS]]                                                                                                                                       | 2025-12-21 | [[Hardware/Launch Vehicles/Electron.md\|Electron]] | 575 km \| 42° \| 100 kg     | ✅       |
| [[Launch/Launches/078 - Don't Be Such A Square.md\|078 - Don't Be Such A Square]]                           | <ul><li>[[Organization/Partners/U.S. Space Force.md\|U.S. Space Force]]</li><li>[[Organization/Partners/The Aerospace Corporation.md\|The Aerospace Corporation]]</li></ul> | 2025-12-18 | [[Hardware/Launch Vehicles/Electron.md\|Electron]] | 550 km \| 45° \| Unknown    | ✅       |
| [[Launch/Launches/077 - RAISE and Shine.md\|077 - RAISE and Shine]]                                         | [[Organization/Partners/JAXA.md\|JAXA]]                                                                                                                                       | 2025-12-14 | [[Hardware/Launch Vehicles/Electron.md\|Electron]] | 540 km \| 97.5° \| ~110 kg  | ✅       |
| [[Launch/Launches/076 - Follow My Speed.md\|076 - Follow My Speed]]                                         | [[Organization/Partners/BlackSky.md\|BlackSky]]                                                                                                                               | 2025-11-20 | [[Hardware/Launch Vehicles/Electron.md\|Electron]] | 470 km \| 42° \| 138 kg     | ✅       |
| [[Launch/Launches/075 - Prometheus Run.md\|075 - Prometheus Run]]                                           | [[Organization/Partners/Missile Defense Agency.md\|Missile Defense Agency]]                                                                                                   | 2025-11-18 | [[Hardware/Launch Vehicles/HASTE.md\|HASTE]]       | Suborbital \| unknown       | ✅       |
| [[Launch/Launches/074 - The Nation God Navigates.md\|074 - The Nation God Navigates]]                       | [[Organization/Partners/iQPS.md\|iQPS]]                                                                                                                                       | 2025-11-05 | [[Hardware/Launch Vehicles/Electron.md\|Electron]] | 575 km \| 42° \| 100 kg     | ✅       |
| [[Launch/Launches/073 - Owl New World.md\|073 - Owl New World]]                                             | [[Organization/Partners/Synspective.md\|Synspective]]                                                                                                                         | 2025-10-14 | [[Hardware/Launch Vehicles/Electron.md\|Electron]] | 583 km \| 42° \| 100 kg     | ✅       |
| [[Launch/Launches/072 - JUSTIN.md\|072 - JUSTIN]]                                                           | Confidential Customer                                                                                                                                                         | 2025-09-30 | [[Hardware/Launch Vehicles/HASTE.md\|HASTE]]       | Suborbital \| unknown       | ✅       |
| [[Launch/Launches/071 - JENNA.md\|071 - JENNA]]                                                             | Confidential Customer                                                                                                                                                         | 2025-09-22 | [[Hardware/Launch Vehicles/HASTE.md\|HASTE]]       | Suborbital \| unknown       | ✅       |
| [[Launch/Launches/070 - Live, Laugh, Launch.md\|070 - Live, Laugh, Launch]]                                 | [[Organization/Partners/EchoStar.md\|EchoStar (Confidential)]]                                                                                                                | 2025-08-23 | [[Hardware/Launch Vehicles/Electron.md\|Electron]] | 650 km \| 96° \| Unknown    | ✅       |
| [[Launch/Launches/069 - The Harvest Goddess Thrives.md\|069 - The Harvest Goddess Thrives]]                 | [[Organization/Partners/iQPS.md\|iQPS]]                                                                                                                                       | 2025-08-05 | [[Hardware/Launch Vehicles/Electron.md\|Electron]] | 575 km \| 42° \| 100 kg     | ✅       |
| [[Launch/Launches/068 - Symphony In The Stars.md\|068 - Symphony In The Stars]]                             | [[Organization/Partners/EchoStar.md\|EchoStar (Confidential)]]                                                                                                                | 2025-06-28 | [[Hardware/Launch Vehicles/Electron.md\|Electron]] | 650 km \| 96° \| 74 kg      | ✅       |
| [[Launch/Launches/067 - Get The Hawk Outta Here.md\|067 - Get The Hawk Outta Here]]                         | [[Organization/Partners/HawkEye 360.md\|HawkEye 360]]                                                                                                                         | 2025-06-26 | [[Hardware/Launch Vehicles/Electron.md\|Electron]] | 520 km \| 97.45° \| Unknown | ✅       |
| [[Launch/Launches/066 - The Mountain God Guards.md\|066 - The Mountain God Guards]]                         | [[Organization/Partners/iQPS.md\|iQPS]]                                                                                                                                       | 2025-06-11 | [[Hardware/Launch Vehicles/Electron.md\|Electron]] | 575 km \| 42° \| 100 kg     | ✅       |
| [[Launch/Launches/065 - Full Stream Ahead.md\|065 - Full Stream Ahead]]                                     | [[Organization/Partners/BlackSky.md\|BlackSky]]                                                                                                                               | 2025-06-03 | [[Hardware/Launch Vehicles/Electron.md\|Electron]] | 470 km \| 59° \| 138 kg     | ✅       |

%% DATAVIEW_PUBLISHER: end %%


## 90 Days

All Launches in the Last 90 Days

%% DATAVIEW_PUBLISHER: start
```
TABLE WITHOUT ID
  file.link as "Launch",
  customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)",
  vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass",
  outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date
  AND regexreplace(launch_date, " .*", "") >= dateformat(date(today) - dur(90 days), "yyyy-MM-dd")
  AND regexreplace(launch_date, " .*", "") <= dateformat(date(today), "yyyy-MM-dd")
SORT launch_date DESC

```
%%

| Launch                                                                                                      | Customer                                            | Date (UTC) | Vehicle                                            | Orbit & Mass             | Outcome |
| ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | ---------- | -------------------------------------------------- | ------------------------ | ------- |
| [[Launch/Launches/083 - Insight At Speed Is A Friend Indeed.md\|083 - Insight At Speed Is A Friend Indeed]] | Confidential Customer                               | 2026-03-06 | [[Hardware/Launch Vehicles/Electron.md\|Electron]] | 470 km \| 42° \| Unknown | ✅       |
| [[Launch/Launches/082 - That's Not A Knife.md\|082 - That's Not A Knife]]                                   | [[Organization/Partners/Hypersonix.md\|Hypersonix]] | 2026-02-27 | [[Hardware/Launch Vehicles/HASTE.md\|HASTE]]       | n/a \| Unknown           | ✅       |

%% DATAVIEW_PUBLISHER: end %%

## 30 Days

All Launches in the Last 30 Days

%% DATAVIEW_PUBLISHER: start
```
TABLE WITHOUT ID
  file.link as "Launch",
  customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)",
  vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass",
  outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date
  AND regexreplace(launch_date, " .*", "") >= dateformat(date(today) - dur(30 days), "yyyy-MM-dd")
  AND regexreplace(launch_date, " .*", "") <= dateformat(date(today), "yyyy-MM-dd")
SORT launch_date DESC

```
%%

| Launch | Customer | Date (UTC) | Vehicle | Orbit & Mass | Outcome |
| ------ | -------- | ---------- | ------- | ------------ | ------- |

%% DATAVIEW_PUBLISHER: end %%
