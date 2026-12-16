[[Home|🏠]] <span style="color: LightSlateGray">></span> Insider Sales

>[!tip] For more info on Rocket Lab's SEC filings [check out their investor relations page](https://investors.rocketlabusa.com/financials/sec-filings/default.aspx)

List of all SEC Filings: [[SEC Filings (All)]]

```dataview
table Filing_Type as "Filing Type", Filing_Date as "Date"
from "Filings"
where contains(Filing_Type, [[Filing Definitions#Form 4|Form 4]]) 
   or contains(Filing_Type, [[Filing Definitions#Schedule 13G|Schedule 13G]]) 
   or contains(Filing_Type, [[Filing Definitions#Schedule 13D|Schedule 13D]])
   or contains(Filing_Type, [[Filing Definitions#Form 144|Form 144]])
sort Filing_Date desc
```