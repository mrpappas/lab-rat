[[Home|🏠]] <span style="color: LightSlateGray">></span> SEC Filings (All)

>[!tip] For more info on Rocket Lab's SEC filings [check out their investor relations page](https://investors.rocketlabusa.com/financials/sec-filings/default.aspx)

>[!Warning]
>The automated process I built for gathering SEC Filing data broke so filings after May 23 are not uploaded, working to get it back up and running, apologies for the inconvenience

```dataview
table Filing_Type as "Filing Type", Filing_Date as "Date"
from "Filings"
where Filing_Type and Filing_Date
sort Filing_Date desc
```