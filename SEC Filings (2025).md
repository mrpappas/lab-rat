[[Home|🏠]] <span style="color: LightSlateGray">></span> SEC Filings (2025)

>[!tip] For more info on Rocket Lab's SEC filings [check out their investor relations page](https://investors.rocketlabusa.com/financials/sec-filings/default.aspx)

>[!Warning]
>The automated process I built for gathering SEC Filing data broke so filings after May 23 are not uploaded, working to get it back up and running, apologies for the inconvenience

List of all SEC Filings: [[SEC Filings (All)]]

```dataview
table Filing_Type as "Filing Type", Filing_Date as "Date"
from "Filings/2025"
where Filing_Type and Filing_Date
sort Filing_Date desc
```