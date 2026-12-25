---
name: Iridium
website: https://www.iridium.com/
headline: "Operator of a cross-linked network of 66 satellites in low Earth orbit that carries voice, data, tracking and timing signals in L-band to every point on Earth. Rocket Lab bought it in December 2026."
acquired: 2026-12-17
announced: 2026-06-29
price: "About $8.0 billion"
price_note: "Including debt. $27.00 in cash and 0.4 Rocket Lab shares for each Iridium share"
paid_debt: 1775
shares_note: "0.4 shares for each Iridium share"
key_facts: ["Satellites in service", "Subscribers", "Revenue in 2025", "L-band spectrum"]
last_checked: 2026-12-25
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Acquisitions]] <span style="color: LightSlateGray">></span> Iridium

**Website**: https://www.iridium.com/

Iridium Communications runs the only satellite network that reaches the whole planet, poles included, from a single constellation: 66 satellites in six polar planes at 780 km, each linked by radio to four neighbours, so traffic can cross the sky from satellite to satellite and come down at one gateway. It works in L-band, a low frequency that passes through rain and cloud and needs only a small antenna, which is why it is used where a lost connection is a safety matter: ships, aircraft, armed forces, remote workers and unattended machines.

Rocket Lab completed the purchase on December 17, 2026, and the company now operates as "Iridium, a Rocket Lab Company". With it Rocket Lab owns and operates a network as well as building and launching satellites, and holds L-band spectrum that is coordinated worldwide. Iridium had revenue of \$871.7 million in 2025 and about 2.7 million billable subscribers in September 2026.

Where each satellite is right now: [[Satellite Tracker]]. This page is the reference behind it: the constellation, the satellites, the spectrum, the services and products, the customers, the money and the history.

## Key facts

| Fact | Detail |
| --- | --- |
| Satellites in service | 66 (plus spares in orbit) |
| Orbit | 780 km, 86.4°, six planes of eleven |
| Subscribers | 2.70 million (billable, September 30, 2026) |
| Revenue in 2025 | \$871.7 million (OEBITDA \$495.3 million) |
| L-band spectrum | 8.725 MHz (coordinated worldwide) |
| Largest customer | U.S. government, 29% of 2025 revenue |
| Sales partners | More than 500 companies |
| Employees | About 975 at the end of 2025 |
| Headquarters | McLean, Virginia |
| In service since | November 1, 1998 |

Sources: Iridium’s [annual report for 2025](https://www.iridium.com/sites/default/files/2026-04/Iridium_Communications_Inc_2025_Annual_Report.pdf) (satellites, orbit, spectrum, largest customer, employees), its [results for the third quarter of 2026](https://www.sec.gov/Archives/edgar/data/0001418819/000141881926000053/pressreleaseq32026.htm) (subscribers), its [results for 2025](https://investor.iridium.com/2026-02-12-Iridium-Announces-2025-Results-Issues-2026-Outlook) (revenue, OEBITDA) and [[Rocket Lab to Acquire Iridium in Historic Deal, Creating A Fully Vertically Integrated Space Powerhouse Primed for Growth|Rocket Lab’s release of June 29, 2026]] (partners, headquarters). OEBITDA is Iridium’s own measure: earnings before interest, tax, depreciation and amortization, also leaving out share-based pay, deal costs and results from companies it part-owns.

## The network

The constellation is a polar pattern: six orbital planes with eleven satellites in each, at about 780 km and 86.4° inclination, one orbit every 100 minutes or so. Because every plane crosses both poles, coverage overlaps most at high latitudes and is thinnest at the equator, the opposite of a geostationary network. A satellite stays in view of a point on the ground for about seven minutes, and a call is handed from beam to beam and satellite to satellite as they pass (Iridium’s annual report for 2025; [Wikipedia](https://en.wikipedia.org/wiki/Iridium_satellite_constellation)).

Five of the gaps between planes are 31.6° wide. The sixth, between planes 1 and 6, is 22°: there the satellites on either side travel in opposite directions, one stream northbound and the other southbound. This is the seam. The plane spacing here is worked out from the orbital elements the Satellite tracker uses, not quoted from Iridium.

![[Iridium constellation planes.png|wide]]

Our own drawing, not Iridium or Rocket Lab artwork. The altitude is not to scale.

### How traffic moves

Each satellite carries four crosslinks at 23 GHz: one to the satellite ahead and one to the satellite behind in its own plane, and one to each neighbouring plane ([Orbital ATK’s fact sheet](https://www.manualsdir.com/manuals/569842/orbital-iridium-next.html?page=2); [Airport Technology](https://www.airport-technology.com/projects/iridium-next-satellite-constellation/)). A call or message goes up to whichever satellite is overhead in L-band, is routed across the mesh by the satellites’ on-board processors, and comes down on a Ka-band feeder link to a gateway, which hands it to the phone network or the internet.

That is the design choice that sets Iridium apart. A network without crosslinks needs a ground station within sight of every satellite that is carrying traffic, which means stations in many countries and none over the open ocean. Iridium’s annual report puts it plainly: the mesh "minimizes the need for local ground facilities", so it can serve places where it has no ground presence at all.

![[Iridium network path.png|wide]]

Our own drawing, not to scale.

### Ground segment

Iridium owns or leases the sites below. Commercial traffic lands at Tempe. The U.S. government owns and operates its own gateway, on a government site, which works only with this network. A gateway in Russia carries only traffic inside Russia.

| Site | What it does | Size and tenure |
| --- | --- | --- |
| McLean, Virginia | Headquarters (new offices from 2026) | 55,200 sq ft, leased |
| Leesburg, Virginia | Satellite network operations center: where the satellites are flown from | 40,000 sq ft, owned |
| Tempe, Arizona | Main commercial gateway and teleport | 31,000 sq ft, owned building on leased land |
| Chandler, Arizona | Technical support center, distribution, warehouse and teleport | 197,000 sq ft, leased |
| Chandler, Arizona | Operations offices | 24,000 sq ft, leased |
| Reston, Virginia | Offices | 7,300 sq ft, leased |
| Fairbanks, Alaska | Teleport: telemetry, tracking and control | 4,000 sq ft, owned |
| Svalbard, Norway | Teleport | 1,800 sq ft, owned building on leased land |
| Punta Arenas, Chile | Teleport | 3,200 sq ft, owned building on leased land |
| Izhevsk, Russia | Gateway and teleport for traffic inside Russia | 8,785 sq ft, leased |

Source: Item 2 of Iridium’s annual report for 2025 (as of December 31, 2025). These sites have no pages under [[Locations]] yet, because Rocket Lab has not listed them among its own.

## Satellites

### The satellites in service

Every satellite flying today is from the second generation, which Iridium called Iridium NEXT. Thales Alenia Space was prime contractor for the whole system, and Orbital ATK (now part of Northrop Grumman) assembled, integrated and tested the satellites in Arizona. Eighty-one were built. Seventy-five went up on eight Falcon 9 launches between January 2017 and January 2019, replacing the first generation one for one without interrupting service, and the new constellation was declared fully operational in early February 2019. Five of the six that were left as ground spares followed in May 2023, which leaves one on the ground ([Thales Alenia Space](https://thalesgroup.com/en/worldwide-space/telecommunications/magazine/making-quantum-leap-global-telecommunications-coverage); [Wikipedia](https://en.wikipedia.org/wiki/Iridium_satellite_constellation)).

The contract with Thales Alenia Space, announced in June 2010, was worth about \$2.1 billion, and the launch contract with SpaceX of the same month \$492 million ([Airport Technology](https://www.airport-technology.com/projects/iridium-next-satellite-constellation/); Wikipedia).

Iridium has not said when the satellites will need replacing. It lengthened their accounting life from 12.5 to 17.5 years at the end of 2023, and its annual report expects "a period of lower capital expense" to last "until at least 2031". [[Peter Beck]] said in June 2026 that the constellation has "over a decade" left ([[Bloomberg Technology - Rocket Lab to Buy Iridium in Challenge to SpaceX#Neutron (4:17)|Bloomberg interview, 4:34]]).

Wikipedia: https://en.wikipedia.org/wiki/Iridium_satellite_constellation
eoPortal: https://www.eoportal.org/satellite-missions/iridium-next

| Specification | Value |
| --- | --- |
| Prime contractor | Thales Alenia Space |
| Assembly and test | Orbital ATK, Arizona |
| Built | 81 |
| Launched | 80 (2017 to 2023) |
| Launch mass | About 850 kg |
| Solar array | 2,000 W |
| Service link | One L-band phased array, 48 beams |
| Feeder links | Two steerable Ka-band antennas |
| Crosslinks | Four, at 23 GHz |
| Design life | 10 years, 15-year mission life |
| Hosted payload | Up to 50 kg on each satellite |
| De-orbit | Within 25 years of the end of service |

Thales Alenia Space gives the mass as 850 kg and Orbital ATK’s fact sheet as 800 kg. The power, antennas and design life are from the fact sheet, the hosted payload allowance from [eoPortal](https://www.eoportal.org/satellite-missions/iridium-next), and the de-orbit rule from Iridium’s annual report. The 48 beams of one satellite together cover an area about the size of the United States ([Satnews](https://satnews.com/2014/07/21/thales-alenia-space-iridiums-next-constellation-beams-with-welcome-receptions-81-antennas/)).

### Launch campaign

All nine launches were on SpaceX Falcon 9 rockets from Space Launch Complex 4E at Vandenberg, California. Rocket Lab launched none of them. It has said future Iridium satellites will fly on [[Neutron]].

| Launch | Liftoff (UTC) | Satellites | Designator | Notes |
| --- | --- | --- | --- | --- |
| Iridium-1 | 2017-01-14 17:54 | 10 | 2017-003 | First of the new generation |
| Iridium-2 | 2017-06-25 20:25 | 10 | 2017-039 | |
| Iridium-3 | 2017-10-09 12:37 | 10 | 2017-061 | |
| Iridium-4 | 2017-12-23 01:27 | 10 | 2017-083 | |
| Iridium-5 | 2018-03-30 14:13 | 10 | 2018-030 | |
| Iridium-6 | 2018-05-22 19:47 | 5 | 2018-047 | Shared with NASA’s two GRACE-FO satellites |
| Iridium-7 | 2018-07-25 11:39 | 10 | 2018-061 | |
| Iridium-8 | 2019-01-11 15:31 | 10 | 2019-002 | Completed the constellation |
| Iridium-9 | 2023-05-20 13:16 | 5 | 2023-068 | Spares, shared with OneWeb satellites |

Source: [GCAT](https://planet4589.org/space/gcat/), Jonathan McDowell’s General Catalog of Artificial Space Objects, for the times and designators, and CelesTrak for the number of Iridium satellites from each launch.

### Every satellite

All 80 satellites that were launched are still in orbit. Iridium counts 66 as the operating constellation and the rest as spares: Peter Beck gave the number as 14 in June 2026 ([[Rocket Lab - Iridium Acquisition Update#The Iridium Network (1:37)|Rocket Lab’s update, 1:37]]). The list below is built from each satellite’s orbit today, so its counts can differ by one or two from Iridium’s. Most of the spares sit below the operating altitude, where a satellite drifts slowly from plane to plane until it is raised into a slot.

### The first generation

The original constellation was designed and paid for by Motorola: 95 satellites launched between May 1997 and 2002 on Delta II, Proton, Long March and Rokot rockets, each about 690 kg on a Lockheed Martin LM-700 bus. The plan had been for 77 satellites, the atomic number of iridium, which is where the name comes from; the design was cut to 66 and the name stayed. Their polished antennas caught the Sun and threw a bright flash on the ground, the "Iridium flare" that satellite watchers could predict to the second. The new satellites do not flare (Wikipedia).

On February 10, 2009, Iridium 33 was destroyed in a collision with the dead Russian satellite Kosmos 2251, the first high-speed collision between two satellites in low Earth orbit. A spare took its place within a month (Wikipedia; Iridium’s annual report).

No satellites were added between 2002 and 2017, so the first generation carried the service for about twenty years. Its satellites were de-orbited as their replacements arrived from 2017. Some that had failed earlier could not be brought down and are still in orbit (Wikipedia).

## Spectrum

Spectrum is what Rocket Lab said it was buying. Launch and satellites can be built; a worldwide allocation cannot. [[Peter Beck]] called it "a very, very scarce resource" and gave two reasons this one matters: it is global, and it is L-band ([[Rocket Lab - Iridium Acquisition Update#Why Spectrum Matters (3:38)|Rocket Lab’s update, 3:38]]).

Iridium holds licences for up to 8.725 MHz of contiguous L-band spectrum for its service links, coordinated through the ITU, where the United States files on its behalf. The top 7.775 MHz is Iridium’s alone. The bottom 0.95 MHz is shared with [[Globalstar]], which has the rest of the band below it. Unlike most satellite systems, Iridium uses the same frequencies for the uplink and the downlink and takes turns in time (time-division duplex).

![[Iridium spectrum.png|wide]]

Our own drawing.

| Band | Frequencies | Amount | Used for |
| --- | --- | --- | --- |
| L-band | 1,617.775 to 1,626.5 MHz | 8.725 MHz | Service links, to and from user devices |
| K-band | Near 23 GHz | 200 MHz | Crosslinks between satellites |
| Ka-band | 19.4 to 19.6 GHz (down) and 29.1 to 29.3 GHz (up) | 400 MHz | Feeder links to gateways and teleports |

The FCC licence for the constellation runs to February 23, 2032 and can be renewed. The licences for the gateways and earth stations run to between February 2036 and March 2037. Iridium offers service in more than 100 countries. The FCC approved the transfer of these licences to Rocket Lab on December 15, 2026 ([[FCC Approves Rocket Lab’s Acquisition of Iridium Communications|release]]).

Sources: Iridium’s annual report for 2025 for the amounts, the feeder and crosslink bands and the licence dates. The split with Globalstar at 1,617.775 and 1,618.725 MHz is the FCC’s band plan, as given by Wikipedia. The copy of the annual report read for this page prints the top of the band as "1626.0"; 1,626.5 MHz is used here because it is the edge of the band and the only figure that makes 8.725 MHz.

## Services

Iridium sells airtime, not hardware: service was 73% of its revenue in 2025. Almost all of it reaches users through partners, about 120 service providers, 310 resellers, 90 manufacturers and 110 developers who build Iridium into their own products (Iridium’s annual report for 2025).

| Service | What it is |
| --- | --- |
| Voice | Calls and push-to-talk from handsets and installed terminals, anywhere on Earth |
| Short Burst Data (SBD) | Small packets from trackers and sensors: the workhorse of its IoT business |
| Iridium Burst | One-way broadcast to any number of devices at once |
| Iridium Messaging Transport (IMT) | Larger messages over the Certus waveform, for industrial IoT |
| Iridium Certus | The broadband and midband family (Certus 100, 200 and 700), up to 704 kbps |
| Iridium OpenPort | The older maritime broadband service, up to 134 kbps |
| GMDSS | Maritime distress and safety: one of two providers the IMO recognises |
| Aviation safety | Cockpit voice and data. The FAA has approved it for FANS, including ADS-C and CPDLC |
| Iridium PNT | A timing and location signal that complements GPS |
| Iridium NTN Direct | Standard NB-IoT from ordinary chips, for phones, watches and trackers |
| Aireon | Tracking of aircraft worldwide, from receivers on the satellites |
| Hosted payloads | Space on each satellite for other owners’ instruments |
| U.S. government services | Unlimited voice and data under the EMSS contract, with secure handsets and netted radio (DTCS) |

Source: Iridium’s annual report for 2025.

### Iridium PNT

A positioning, navigation and timing signal broadcast from the satellites, sold as a backup to GPS and as a check on it. Iridium says the signal reaches the ground about 1,000 times (30 dB) stronger than GPS, enough to work indoors, and that it is cryptographically secured, so that a receiver can tell it has not been faked ([Iridium](https://www.iridium.com/pnt/asic)). The service came with Satelles, which Iridium bought on April 1, 2024 for \$110.7 million in cash, net of the cash Satelles held (annual report for 2025).

On July 14, 2026 Iridium began selling a receiver for it on a single chip, 8 mm square and under 0.2 g, and said more than 150 organisations had asked for it since it was shown in October 2025 ([Iridium](https://investor.iridium.com/2026-07-14-Iridium-Announces-Commercial-Availability-of-Iridium-PNT-ASIC,-Bringing-Resilient-GNSS-Protection-to-Devices-Worldwide?asPDF=1)). Rocket Lab names PNT first among the services it means to improve with new payloads and spacecraft.

### Iridium NTN Direct

Iridium’s own services need Iridium’s own chips. NTN Direct is the other route: narrowband IoT to the 3GPP standard, so a mass-market cellular chip can roam onto the satellites. Iridium’s frequencies were accepted into 3GPP Release 19, the first messages were sent over the constellation in January 2026, and commercial service was switched on on November 17, 2026 ([Iridium](https://investor.iridium.com/2026-01-21-On-Air-Trials-Underway-Iridium-NTN-Direct-Prepares-to-Enter-Beta-as-Testing-Continues?asPDF=1); [Satnews](https://satnews.com/2026/11/18/iridium-activates-commercial-service-on-standards-based-nb-iot-direct-to-device-network/)). Deutsche Telekom IoT and Vodafone IoT are among the operators working with it, and Altair Semiconductor, Mlink Technology and Nordic Semiconductor among the chip and module makers. It began as "Project Stardust".

It is a messaging and tracking service, not broadband to a phone. Iridium told investors it needs only 100 to 200 kHz of spectrum ([call of February 12, 2026](https://www.fool.com/earnings/call-transcripts/2026/02/12/iridium-irdm-q4-2025-earnings-call-transcript/)).

### Aireon

The satellites carry Aireon receivers that pick up ADS-B, the position reports aircraft broadcast, and so track flights over oceans and poles where no radar or ground receiver can. Aireon follows about 190,000 flights a day and is certified by the European aviation regulator, and air traffic agencies that between them manage more than half the world’s airspace use it.

Iridium founded Aireon in 2011 with air traffic agencies and held about 39.5% of it. On May 14, 2026 it agreed to buy the other 61% from NAV CANADA, NATS, AirNav Ireland, ENAV and Naviair for about \$366.7 million, half paid at closing and half a year later, and to take on about \$155 million of Aireon’s debt. The purchase closed on July 2, 2026, so Aireon was part of Iridium when Rocket Lab bought it. Iridium expected it to add at least \$100 million of service revenue a year. NAV CANADA and NATS signed data agreements to 2035 and beyond, which also cover joint work on carrying pilots’ VHF radio by satellite ([Iridium, May 14, 2026](https://investor.iridium.com/2026-05-14-Iridium-to-Acquire-Aireon,-Advancing-its-Strategy-to-Lead-the-Future-of-Aviation-Safety?asPDF=1); Iridium’s results for the third quarter of 2026).

## Products

Iridium designs the radios and sells them to partners, who put them in finished equipment. It made \$81.1 million from equipment in 2025, 9% of revenue.

| Product | Kind | What it does |
| --- | --- | --- |
| Iridium 9555 | Handset | Voice, text and narrowband data |
| Iridium Extreme | Handset | The rugged handset, also sold with push-to-talk |
| Iridium 9575A | Handset | The version for the U.S. government, for secure calls |
| Iridium GO! | Hotspot | Links a smartphone to the network for calls and messages |
| Iridium GO! exec | Hotspot | The same idea on Certus 100, with faster data |
| Iridium 9602 and 9603 | Module | Short Burst Data transceivers for trackers and sensors |
| Iridium 9604 | Module | Short Burst Data, cellular and GNSS in one part. Announced February 2026 |
| Iridium Core 9523 | Module | Voice and data core for partners’ handsets and terminals, with a push-to-talk version |
| Iridium Certus 9770 | Module | Midband Certus for small terminals |
| Iridium Certus 9704 | Module | Iridium Messaging Transport for industrial IoT |
| Iridium PNT ASIC | Chip | Receiver for the PNT signal, 8 mm square |

Sources: Iridium’s annual report for 2025, and its releases on the [9604](https://investor.iridium.com/2026-02-24-Iridium-Launches-Next-Generation-IoT-Platform?asPDF=1) and the PNT chip. Larger terminals for ships, aircraft and vehicles are made by partners.

## Customers

### Commercial

Commercial service was \$525.9 million of the \$871.7 million of revenue in 2025. By number, the customers are mostly machines: 1,998,000 of the 2,416,000 commercial subscribers at the end of 2025 were IoT devices, many of them personal trackers and messengers, paying about \$7.70 a month each at the end of 2025. The 402,000 voice and data subscribers paid several times that, about \$48 a month in the third quarter of 2026, and brought in more revenue than all the IoT devices together (Iridium’s results for 2025 and for the third quarter of 2026).

Maritime and aviation are the regulated safety markets. In its February 2026 call Iridium put the market for replacing older maritime safety terminals at 130,000 to 140,000 terminals.

### U.S. government

The U.S. government is the largest customer: \$257.0 million in 2025, 29% of revenue, counting both airtime and engineering work (annual report for 2025). The relationship is as old as the company: a Department of Defense contract was the condition for rescuing the network from bankruptcy in 2000.

| Contract | Value | What it covers |
| --- | --- | --- |
| EMSS airtime | \$738.5 million over seven years | Unlimited voice and narrowband data for an unlimited number of government users. Signed September 2019, \$110.5 million a year at the end. Extended on September 11, 2026 to March 2027 at the same rate |
| ECS3 | About \$94 million, up to \$103 million | Running and securing the government’s gateway, for five years from 2024 |
| SITH | Up to \$85.8 million | Upgrades to that gateway and its support centers, over five years. Announced December 2025 |
| Space Development Agency | \$240 million over five years | Ground operations and integration for the agency’s constellation, as subcontractor to General Dynamics Mission Systems |

Iridium said in October 2026 that it expects the EMSS contract to be renewed in 2027. The customer is the [[U.S. Space Force]], for the [[U.S. Department of Defense]] and other agencies. The [[Space Development Agency (SDA)|Space Development Agency]] work is on the ground side of the same constellation Rocket Lab builds satellites for: see [[SDA Proliferated Warfighter Space Architecture (PWSA)]].

Sources: Iridium’s annual report for 2025 and its results for the third quarter of 2026, and its releases on [ECS3](https://satnews.com/2024/06/06/iridium-awarded-5-year-contract-by-ussfs-ssc/) and [SITH](https://investor.iridium.com/2025-12-02-Iridium-Awarded-5-Year-System-Infrastructure-Transformation-and-Hybridization-Contract-Worth-Up-to-85-8-Million?asPDF=1).

## Financials

Iridium was profitable and paid a dividend when Rocket Lab bought it. In 2025 it had net income of \$114.4 million, OEBITDA of \$495.3 million (57% of revenue) and capital spending of \$100.3 million.

![[Iridium subscribers and revenue.png|wide]]

Our own chart, from the figures below.

| 2025 revenue | \$ millions | Subscribers at year end |
| --- | --- | --- |
| Commercial voice and data | 232.2 | 402,000 |
| Commercial IoT data | 181.4 | 1,998,000 |
| Commercial broadband | 50.7 | 16,100 |
| Hosted payloads and other data | 61.6 | None are counted |
| U.S. government service | 108.0 | 121,000 |
| Engineering and support | 156.6 | |
| Subscriber equipment | 81.1 | |
| **Total** | **871.7** | **2,537,000** |

In the third quarter of 2026, its last as a public company, revenue was \$245.7 million, up 8% on a year earlier, and service revenue \$187.5 million, up 13%, mostly because Aireon was now included. Billable subscribers reached 2,696,000. Rocket Lab’s release on the day the purchase closed speaks of "more than 2.62 million active subscribers".

Debt was \$2,159.5 million at the end of September 2026, made up of the term loan, Aireon’s loan of \$154.7 million, the \$183.4 million still owed to Aireon’s sellers and \$50.0 million drawn on the credit line. The term loan of \$1,775 million, due in September 2030, stayed in place when Rocket Lab took over: see [[2026 Iridium Term Loans]]. At the end of 2025 it carried interest at SOFR plus 2.25%; whether the lenders’ agreement of September 2026 changed that is not confirmed.

Sources: Iridium’s results for 2025 and for the third quarter of 2026, and its annual report for 2025.

## What Rocket Lab plans

What follows is what Rocket Lab and Iridium have said. None of it has a date, a satellite design or a budget yet.

- **Keep the service running as it is.** Rocket Lab says it will go on selling launches, spacecraft and components to others, and Iridium keeps its name ([[Rocket Lab Completes Iridium Acquisition, Creating an End-to-End Space Company That Builds, Launches, and Operates Satellite Constellations|release of December 17, 2026]]).
- **Add payloads and spacecraft to the present network**, first of all to improve PNT (same release). Peter Beck said Rocket Lab could fly experiments on [[Electron]] or Neutron "almost immediately" ([[Bloomberg Technology - Rocket Lab to Buy Iridium in Challenge to SpaceX#Neutron (4:17)|Bloomberg interview, 4:34]]).
- **Bring forward a next-generation constellation** that Rocket Lab would design, build and launch itself, with up to 20 times more beams on each satellite (same release).
- **Launch it on [[Neutron]]**, so that deploying and replenishing the network needs no outside launch company. Neutron has not flown yet.
- **Aviation.** Iridium’s chief executive, Matt Desch, named a next-generation PNT service and satellite VHF for air traffic control, through Aireon, as the plans the deal should speed up ([[Rocket Lab - Iridium Acquisition Update#Iridium's View (5:38)|Rocket Lab’s update, 5:38]]).

Not confirmed: when the next generation would fly, how many satellites it would have, and who leads Iridium after Matt Desch, who is expected to stay for several months.

## Acquisition

Rocket Lab agreed on June 28, 2026 to buy Iridium for \$54 a share in cash and stock, a deal worth about \$8.0 billion including debt. It closed on December 17, 2026, about half a year sooner than the "mid-2027" first given.

| Term | Detail |
| --- | --- |
| For each Iridium share | \$27.00 in cash and 0.4 Rocket Lab shares |
| Value given at signing | \$54.00 a share |
| Enterprise value | About \$8.0 billion, with debt |
| Debt left in place | \$1,775 million of term loans |
| Cash came from | Rocket Lab’s own cash, mostly from share sales |
| Bridge loan | \$3.6 billion promised, never drawn |
| Announced | June 29, 2026 |
| Completed | December 17, 2026 |

The share part was set by a collar. It was worth \$27.00 as long as Rocket Lab’s share price stayed between \$67.50 and \$112.50; below that range the ratio was fixed at 0.4, and that is the ratio that applied ([[06-29-26 8-K - Agreement to Acquire Iridium|agreement]]; [[12-17-26 8-K - Iridium Purchase Completed|completion]]).

Deutsche Bank and Wells Fargo promised a \$3.6 billion bridge loan when the deal was signed. Rocket Lab raised the cash by selling shares instead and cancelled the loan in the third quarter of 2026, at a cost of \$27.3 million: see [[2026 Iridium Bridge Loan]], [[2026 May Share Sale Program]], [[2026 August Share Sale Program]] and [[2026 Q3]]. The total number of shares issued and cash paid will be in Rocket Lab’s first annual report after the purchase.

## Timeline

- 1987: Motorola engineers Bary Bertiger, Raymond Leopold and Ken Peterson conceive a worldwide satellite phone system. (Wikipedia)
- 1997-05-05: The first five satellites are launched on a Delta II from Vandenberg. (Wikipedia)
- 1998-11-01: Commercial service begins. (Wikipedia)
- 1999-08-13: The first company, Iridium LLC, files for bankruptcy protection after spending about \$5 billion. ([Fortune](https://fortune.com/2016/10/22/iridium-satellites-airplanes))
- 2000-12: Iridium Satellite LLC buys the network for about \$25 million, with a two-year, \$72 million Department of Defense contract as a condition of the sale. ([Spaceflight Now](https://spaceflightnow.com/news/n0012/18iridium/))
- 2001-03: Service starts again, sold to industry and governments. ([MarineLink](https://marinelink.com/news/ownership-business304283))
- 2009-02-10: Iridium 33 is destroyed in a collision with Kosmos 2251. (Wikipedia)
- 2009-09: GHL Acquisition Corp., a listed shell company, buys Iridium Holdings and becomes Iridium Communications Inc. (annual report for 2025)
- 2010-06: Contracts for the second generation: Thales Alenia Space to build it, SpaceX to launch it. (Airport Technology)
- 2017-01-14: The first ten second-generation satellites are launched. (GCAT)
- 2019-01-11: The eighth launch completes the new constellation, which is declared fully operational in early February. (GCAT; Thales Alenia Space)
- 2023-05-20: Five spare satellites are launched. (GCAT)
- 2024-04-01: Iridium buys Satelles and its PNT service. (annual report for 2025)
- 2026-05-14: Iridium agrees to buy the rest of Aireon. ([Iridium](https://investor.iridium.com/2026-05-14-Iridium-to-Acquire-Aireon,-Advancing-its-Strategy-to-Lead-the-Future-of-Aviation-Safety?asPDF=1))
- 2026-06-29: Rocket Lab announces the deal to buy Iridium. [[Rocket Lab to Acquire Iridium in Historic Deal, Creating A Fully Vertically Integrated Space Powerhouse Primed for Growth|News release]], [[06-29-26 8-K - Agreement to Acquire Iridium|SEC filing]]
- 2026-07-02: The Aireon purchase closes. (Iridium’s results for the third quarter of 2026)
- 2026-07-14: The Iridium PNT chip goes on sale. ([Iridium](https://investor.iridium.com/2026-07-14-Iridium-Announces-Commercial-Availability-of-Iridium-PNT-ASIC,-Bringing-Resilient-GNSS-Protection-to-Devices-Worldwide?asPDF=1))
- 2026-08-12: The U.S. antitrust waiting period ends. [[Rocket Lab Corporation Announces Progress on Iridium Acquisition HSR Period Lapses, Form S-4 Filed, FCC Applications Filed, Capital Strategy Underway|News release]], [[08-13-26 8-K - Replacement Share Sale Program and Iridium Progress|SEC filing]]
- 2026-09-11: The Space Force extends the EMSS airtime contract to March 2027. (Iridium’s results for the third quarter of 2026)
- 2026-09-15: Rocket Lab has raised all the money it needs. [[Rocket Lab Fully Funds Iridium Acquisition, Including Completion of $1.94 Billion ATM|News release]], [[09-15-26 8-K - Iridium Purchase Fully Funded|SEC filing]]
- 2026-09-24: Iridium’s shareholders vote for the deal, with about 99.6% of votes cast in favor. [[Iridium Stockholders Approve Acquisition by Rocket Lab|News release]]
- 2026-11-17: Iridium NTN Direct enters commercial service. (Satnews)
- 2026-12-15: The FCC gives the last approval. [[FCC Approves Rocket Lab’s Acquisition of Iridium Communications|News release]], [[12-15-26 8-K - FCC Approves Iridium Purchase|SEC filing]]
- 2026-12-17: The purchase is completed. [[Rocket Lab Completes Iridium Acquisition, Creating an End-to-End Space Company That Builds, Launches, and Operates Satellite Constellations|News release]], [[12-17-26 8-K - Iridium Purchase Completed|SEC filing]]

## Sources

- Rocket Lab: the releases and filings linked above, the investor presentation in [[06-29-26 8-K - Agreement to Acquire Iridium]], and the interviews [[Rocket Lab - Iridium Acquisition Update]] and [[Bloomberg Technology - Rocket Lab to Buy Iridium in Challenge to SpaceX]].
- Iridium: [annual report for 2025](https://www.iridium.com/sites/default/files/2026-04/Iridium_Communications_Inc_2025_Annual_Report.pdf), [results for 2025](https://investor.iridium.com/2026-02-12-Iridium-Announces-2025-Results-Issues-2026-Outlook), [results for the third quarter of 2026](https://www.sec.gov/Archives/edgar/data/0001418819/000141881926000053/pressreleaseq32026.htm) and [its page on the network](https://www.iridium.com/network/).
- The satellites: [Thales Alenia Space](https://thalesgroup.com/en/worldwide-space/telecommunications/magazine/making-quantum-leap-global-telecommunications-coverage), [Orbital ATK’s fact sheet](https://www.manualsdir.com/manuals/569842/orbital-iridium-next.html?page=2), [eoPortal](https://www.eoportal.org/satellite-missions/iridium-next) and [Wikipedia](https://en.wikipedia.org/wiki/Iridium_satellite_constellation).
- Launches and orbits: [GCAT](https://planet4589.org/space/gcat/) and [CelesTrak](https://celestrak.org).
- Patents: Iridium’s are listed under [[Patents#Iridium|Patents]].
- The four diagrams are our own, made by `.site/scripts/drawings/iridium-diagrams.py`.
