[[Home|🏠]] <span style="color: LightSlateGray">></span> Locations

Where Rocket Lab launches from, tests and builds. On the website this page is a map with a list under it. Both are made from the properties of the pages in the `Locations` folder, so a new page appears by itself.

## Launch sites

```dataview
table place as "Place", status as "Status", opened as "Opened"
from "Locations"
where site_type = "Launch site"
sort file.name asc
```

## Test sites

```dataview
table place as "Place", status as "Status", opened as "Opened"
from "Locations"
where site_type = "Test site"
sort file.name asc
```

## Factories and labs

```dataview
table place as "Place", status as "Status", opened as "Opened"
from "Locations"
where site_type = "Factory"
sort file.name asc
```

## Offices

```dataview
table place as "Place", status as "Status", opened as "Opened"
from "Locations"
where site_type = "Office"
sort file.name asc
```
