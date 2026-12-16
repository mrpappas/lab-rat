[[Home|🏠]]  <span style="color: LightSlateGray">></span> [[Launches]] <span style="color: LightSlateGray">></span> Launches Trailing
## 12 Months

All Launches in the Last 12 Months

```dataview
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


## 90 Days

All Launches in the Last 90 Days

```dataview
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

## 30 Days

All Launches in the Last 30 Days

```dataview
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
