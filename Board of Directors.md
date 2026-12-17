[[Home|🏠]] <span style="color: LightSlateGray">></span> Board of Directors

```dataview
table role as "Role", joined as "Joined", left as "Left"
from "Organization/People"
where contains(tags, "board-member")
```
