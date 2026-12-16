## 📰 News
```dataview
table title as "Title", published as "Published"
from "News"
where contains(location, [[Launch Complex 3]])
sort published desc
```

## 🚀 Launches from LC-3

For more info on all launches see  [[Launches]]

```dataview
table launch_date
from "Launch/Launches"
where location = [[Launch Complex 3]]
sort launch_date desc
```
