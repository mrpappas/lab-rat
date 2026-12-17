[[Home|🏠]]  <span style="color: LightSlateGray">></span> [[Launches]] <span style="color: LightSlateGray">></span> Launches By Quarter


## 2026

### Q4 2026

```dataview
TABLE WITHOUT ID
  file.link as "Launch",
  customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)",
  vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass",
  outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (
  startswith(launch_date, "2026-10") OR
  startswith(launch_date, "2026-11") OR
  startswith(launch_date, "2026-12")
)
SORT launch_date DESC
```

### Q3 2026

```dataview
TABLE WITHOUT ID
  file.link as "Launch",
  customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)",
  vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass",
  outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (
  startswith(launch_date, "2026-07") OR
  startswith(launch_date, "2026-08") OR
  startswith(launch_date, "2026-09")
)
SORT launch_date DESC
```

### Q2 2026

```dataview
TABLE WITHOUT ID
  file.link as "Launch",
  customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)",
  vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass",
  outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (
  startswith(launch_date, "2026-04") OR
  startswith(launch_date, "2026-05") OR
  startswith(launch_date, "2026-06")
)
SORT launch_date DESC
```

### Q1 2026


```dataview
TABLE WITHOUT ID
  file.link as "Launch",
  customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)",
  vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass",
  outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (
  startswith(launch_date, "2026-01") OR
  startswith(launch_date, "2026-02") OR
  startswith(launch_date, "2026-03")
)
SORT launch_date DESC
```
## 2025

### Q4 2025

[[072 - JUSTIN|JUSTIN]] launched on the evening of September 30 in Virginia, which was already October 1 in UTC. It is listed here, but Rocket Lab counts it in Q3.

```dataview
TABLE WITHOUT ID
  file.link as "Launch",
  customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)",
  vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass",
  outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (
  startswith(launch_date, "2025-10") OR
  startswith(launch_date, "2025-11") OR
  startswith(launch_date, "2025-12")
)
SORT launch_date DESC
```

### Q3 2025

```dataview
TABLE WITHOUT ID
  file.link as "Launch",
  customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)",
  vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass",
  outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (
  startswith(launch_date, "2025-07") OR
  startswith(launch_date, "2025-08") OR
  startswith(launch_date, "2025-09")
)
SORT launch_date DESC
```

### Q2 2025

```dataview
TABLE WITHOUT ID
  file.link as "Launch",
  customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)",
  vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass",
  outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (
  startswith(launch_date, "2025-04") OR
  startswith(launch_date, "2025-05") OR
  startswith(launch_date, "2025-06")
)
SORT launch_date DESC
```

### Q1 2025

```dataview
TABLE WITHOUT ID
  file.link as "Launch",
  customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)",
  vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass",
  outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (
  startswith(launch_date, "2025-01") OR
  startswith(launch_date, "2025-02") OR
  startswith(launch_date, "2025-03")
)
SORT launch_date DESC
```

## 2024

### Q4 2024

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2024-10") OR startswith(launch_date, "2024-11") OR startswith(launch_date, "2024-12"))
SORT launch_date DESC
```

### Q3 2024

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2024-07") OR startswith(launch_date, "2024-08") OR startswith(launch_date, "2024-09"))
SORT launch_date DESC
```

### Q2 2024

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2024-04") OR startswith(launch_date, "2024-05") OR startswith(launch_date, "2024-06"))
SORT launch_date DESC
```

### Q1 2024

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2024-01") OR startswith(launch_date, "2024-02") OR startswith(launch_date, "2024-03"))
SORT launch_date DESC
```

## 2023

### Q4 2023

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2023-10") OR startswith(launch_date, "2023-11") OR startswith(launch_date, "2023-12"))
SORT launch_date DESC
```

### Q3 2023

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2023-07") OR startswith(launch_date, "2023-08") OR startswith(launch_date, "2023-09"))
SORT launch_date DESC
```

### Q2 2023

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2023-04") OR startswith(launch_date, "2023-05") OR startswith(launch_date, "2023-06"))
SORT launch_date DESC
```

### Q1 2023

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2023-01") OR startswith(launch_date, "2023-02") OR startswith(launch_date, "2023-03"))
SORT launch_date DESC
```


## 2022


### Q4 2022

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2022-10") OR startswith(launch_date, "2022-11") OR startswith(launch_date, "2022-12"))
SORT launch_date DESC
```

### Q3 2022

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2022-07") OR startswith(launch_date, "2022-08") OR startswith(launch_date, "2022-09"))
SORT launch_date DESC
```

### Q2 2022

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2022-04") OR startswith(launch_date, "2022-05") OR startswith(launch_date, "2022-06"))
SORT launch_date DESC
```

### Q1 2022

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2022-01") OR startswith(launch_date, "2022-02") OR startswith(launch_date, "2022-03"))
SORT launch_date DESC
```

## 2021

### Q4 2021

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2021-10") OR startswith(launch_date, "2021-11") OR startswith(launch_date, "2021-12"))
SORT launch_date DESC
```

### Q3 2021

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2021-07") OR startswith(launch_date, "2021-08") OR startswith(launch_date, "2021-09"))
SORT launch_date DESC
```

### Q2 2021

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2021-04") OR startswith(launch_date, "2021-05") OR startswith(launch_date, "2021-06"))
SORT launch_date DESC
```

### Q1 2021
 
```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2021-01") OR startswith(launch_date, "2021-02") OR startswith(launch_date, "2021-03"))
SORT launch_date DESC
```

## 2020

### Q4 2020

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2020-10") OR startswith(launch_date, "2020-11") OR startswith(launch_date, "2020-12"))
SORT launch_date DESC
```

### Q3 2020

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2020-07") OR startswith(launch_date, "2020-08") OR startswith(launch_date, "2020-09"))
SORT launch_date DESC
```

### Q2 2020

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2020-04") OR startswith(launch_date, "2020-05") OR startswith(launch_date, "2020-06"))
SORT launch_date DESC
```

### Q1 2020

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2020-01") OR startswith(launch_date, "2020-02") OR startswith(launch_date, "2020-03"))
SORT launch_date DESC
```

## 2019


### Q4 2019

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2019-10") OR startswith(launch_date, "2019-11") OR startswith(launch_date, "2019-12"))
SORT launch_date DESC
```

### Q3 2019

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2019-07") OR startswith(launch_date, "2019-08") OR startswith(launch_date, "2019-09"))
SORT launch_date DESC
```

### Q2 2019

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2019-04") OR startswith(launch_date, "2019-05") OR startswith(launch_date, "2019-06"))
SORT launch_date DESC
```

### Q1 2019

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2019-01") OR startswith(launch_date, "2019-02") OR startswith(launch_date, "2019-03"))
SORT launch_date DESC
```

## 2018

### Q4 2018

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2018-10") OR startswith(launch_date, "2018-11") OR startswith(launch_date, "2018-12"))
SORT launch_date DESC
```

### Q1 2018

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2018-01") OR startswith(launch_date, "2018-02") OR startswith(launch_date, "2018-03"))
SORT launch_date DESC
```

## 2017

### Q2 2017

```dataview
TABLE WITHOUT ID
  file.link as "Launch", customer as "Customer",
  regexreplace(launch_date, " .*", "") as "Date (UTC)", vehicle as "Vehicle",
  (target_orbit + " | " + payload_mass) as "Orbit & Mass", outcome as "Outcome"
FROM "Launch/Launches"
WHERE launch_date AND (startswith(launch_date, "2017-04") OR startswith(launch_date, "2017-05") OR startswith(launch_date, "2017-06"))
SORT launch_date DESC
```