[[Home|🏠]]  <span style="color: LightSlateGray">></span> Launches

🔗 [[Launches By Year]]
🔗 [[Launches By Quarter]]
🔗 [[Launches Trailing]]

```dataview
table without id
    file.link as "Launch",
    customer as "Customer",
    regexreplace(launch_date, " .*", "") as "Date (UTC)",
    vehicle as "Vehicle",
    target_orbit + " | " + payload_mass as "Orbit & Mass",
    outcome as "Outcome"
from "Launch/Launches"
sort launch_date desc
```