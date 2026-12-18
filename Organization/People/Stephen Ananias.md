---
name: Stephen Ananias
role: Vice President, Finance
group: Unconfirmed
joined: 2021-02-01
linkedin: https://www.linkedin.com/in/stephen-ananias-a7bb7362/
bio: 
headline: "Finance executive at Rocket Lab since 2021."
role_note: "No source confirms a later role. Rocket Lab's team page names only its senior leaders, so this may have changed. Checked December 18, 2026."
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[People]] <span style="color: LightSlateGray">></span> Stephen Ananias

**Name:** Stephen Ananias  
**Role:** Vice President, Finance  
**Joined:** 2021-02-01  
**Linkedin:** https://www.linkedin.com/in/stephen-ananias-a7bb7362/

![[Pasted image 20250403195825.jpg|300]]

Stephen Ananias joined Rocket Lab in February 2021.

## 💼 SEC Filings
```dataview
table Filing_Type as "Filing Type", Filing_Date as "Date"
from "Filings"
where Insider = [[Stephen Ananias]]
sort Filing_Date desc
```

## 🎙️ Interviews
```dataview
table date as "Date", source as "Source"
from "Interviews"
where contains(insider, [[Stephen Ananias]])
sort date desc
```

## 📰 News
```dataview
table title as "Title", published as "Published"
from "News"
where contains(insider, [[Stephen Ananias]])
sort published desc
```
