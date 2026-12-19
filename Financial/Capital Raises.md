---
title: Capital raises
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> Capital Raises

Every way Rocket Lab has raised money. Money is in $ millions. On the website this page is drawn with charts from the properties of the pages below.

## Since going public

```dataview
TABLE kind AS "Kind", status AS "Status", date AS "Started", ended AS "Ended", limit AS "Limit ($ M)", raised AS "Raised ($ M)", acquisitions AS "Helped pay for"
FROM "Financial/Capital Raises"
WHERE kind
SORT date DESC
```

## Before going public

```dataview
TABLE date AS "Date", net_proceeds AS "Raised", lead_investor AS "Lead investor"
FROM "Financial/Capital Raises"
WHERE !kind
SORT date DESC
```
