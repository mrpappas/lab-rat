---
name: Japan Aerospace Exporation Agency (JAXA)
website: https://global.jaxa.jp/
partner_type:
  - Government
---
[[Home|🏠]] <span style="color: LightSlateGray">></span> [[Partners]] <span style="color: LightSlateGray">></span> JAXA

**Website**: https://global.jaxa.jp/

JAXA is the Japan Aerospace Exploration Agency, Japan's national space agency responsible for research in space exploration and aviation. It conducts activities ranging from launching satellites and rockets to exploring planets and conducting scientific experiments on the International Space Station (ISS). JAXA was formed in 2003 through the merger of three previous organizations: the Institute of Space and Astronautical Science (ISAS), the National Space Development Agency of Japan (NASDA), and the National Aerospace Laboratory of Japan (NAL). 

![[Pasted image 20251210234728.png]]
## Launches

JAXA Launches w/ Rocket Lab

```dataview
table launch_date as "Date", location as "Location", vehicle as "Vehicle", target_orbit + " | " + payload_mass as "Orbit & Mass", outcome as "Outcome"
from "Launch/Launches"
where contains(customer, [[]])
sort launch_date desc
```

## Space Systems

### RAISE-4

#### Summary
RAISE-4 (Rapid Innovative payload demonstration Satellite-4) is a dedicated technology demonstration satellite developed by the Japan Aerospace Exploration Agency (JAXA). It is the primary payload for the Rocket Lab Electron mission, [[077 - RAISE and Shine]], which launched from [[Launch Complex 1]] in Mahia, New Zealand.

This mission is a critical part of JAXA's [Innovative Satellite Technology Demonstration Program](https://www.kenkai.jaxa.jp/eng/research/innovative/innovative.html), which provides on-orbit demonstration opportunities for private companies, universities, and research institutions to test new space components and subsystems. RAISE-4 carries eight distinct technology themes, six of which are re-flights of payloads originally onboard [RAISE-3](https://space.skyrocket.de/doc_sdat/raise-3.htm) (which was lost in an Epsilon launch failure in 2022). The mission marks the first of two dedicated [[Electron]] launches contracted directly by JAXA, with the second, [[087 - Kakushin Rising]], following in April 2026.

📰 Press Release: https://www.kenkai.jaxa.jp/kakushin/kakushin04.html
#### Specifications

| Specification          | Value                                                         |
| ---------------------- | ------------------------------------------------------------- |
| Mass                   | ~110 kg                                                       |
| Dimensions             | 790mm x 1000mm x 1010mm                                       |
| Power Generation (BOL) | > 215W                                                        |
| Power Generation (EOL) | > 180W                                                        |
| Transmission Power     | >105Wh, EOL: >62Wh                                            |
| Battery                | Lithium Ion                                                   |
| Stabilization          | 3-Axis Stabilized                                             |
| Bus Manufacturer       | Mitsubishi Heavy Industries                                   |
| Mission Period         | 2 months of initial operation, 13 months of regular operation |


![[Pasted image 20251124181149.png]]
#### Components and Subsystems

##### LEOMI
**Produced By:** [NTT Corporation](https://group.ntt/en/)
**Description**: In-orbit demonstration of a 920MHz band satellite IoT platform utilizing satellite MIMO technology  
![[Pasted image 20251125013212.png]]
##### GEMINI
**Produced By:** [Mitsubishi Electric Corporation](https://www.mitsubishielectric.com/en/products-solutions/)
**Description**: In-orbit evaluation and model-based development of commercial GPUs  
![[Pasted image 20251125013227.png]]
##### KIR-X
**Produced By:** [Pale Blue Co.](https://pale-blue.co.jp/)
**Description**: In-orbit demonstration of a micro-integrated propulsion system using water as a propellant  
![[Pasted image 20251125013244.png]]
##### TDS-PPT
**Produced By:** [Takahashi Electric Works Co](http://www.t-kc.co.jp/en/company)
**Description**: In-orbit demonstration and performance evaluation of pulsed plasma thruster (PPT) for small satellites  
![[Pasted image 20251125013301.png]]
##### D-SAIL
**Produced By:** [Axelspace Corporation](https://www.axelspace.com/)
**Description**: In-orbit demonstration of membrane-deployable deorbit mechanism for microsatellites
![[Pasted image 20251125013320.png]]
##### HELIOS-R
**Produced By:** [Sakase Adtec Co Ltd](https://www.sakase.co.jp/company_en/)
**Description**: Demonstration of a lightweight membrane deployable structure with power generation and antenna functions toward Society 5.0  
![[Pasted image 20251125013331.png]] 
##### CF-CAM
**Produced By:** [Mach Corporation](https://www.machcorporation.com/eng/index.html)
**Description**: In-orbit demonstration of next-generation high-performance CMOS image sensor
![[Pasted image 20251125013349.png]]
##### SOISOC-4
**Produced By:** [Mitsubishi Heavy Industries](https://www.mhi.com/)
**Description**: On-orbit demonstration of onboard AI object detection and improved detection accuracy using next-generation space MPU
![[Pasted image 20251125013402.png]]
### Innovative Satellite Technology Demonstration-4 CubeSats

#### Summary
Eight CubeSats launched on [[087 - Kakushin Rising]] on April 23, 2026. They are the small satellite half of JAXA's fourth Innovative Satellite Technology Demonstration, alongside [[JAXA#RAISE-4|RAISE-4]], which launched on [[077 - RAISE and Shine]].

🔗 [JAXA mission page (Japanese)](https://www.kenkai.jaxa.jp/kakushin/kakushin04.html)

| Satellite         | Built by                                  | Size  | Mass   | Purpose                                                                        |
| ----------------- | ----------------------------------------- | ----- | ------ | ------------------------------------------------------------------------------ |
| MAGNARO-II        | Nagoya University                         | 3U    | 4.2 kg | Splits into two linked satellites to test flying in formation                  |
| KOSEN-2R          | Yonago National College of Technology     | 2U    | 2.6 kg | Collects data from seafloor sensors and tests precise pointing                 |
| WASEDA-SAT-ZERO-II | Waseda University                        | 1U    | 1.0 kg | Tests a 3D-printed, one-piece body with no screws                              |
| FSI-SAT2          | Future Science Institute                  | 1U    | 1.3 kg | Tests a low-cost multispectral camera that processes its images on board       |
| OrigamiSat-2      | Institute of Science Tokyo                | 3U    | 4.4 kg | Tests an origami-folded antenna that opens to about 25 times its packed area   |
| Mono-Nikko        | Dainikko Engineering                      | 3U    | 3.8 kg | Tests a power unit that spots battery problems early                           |
| ARICA-2           | Aoyama Gakuin University                  | 2U    | 2.3 kg | Tests fast alerts for sudden events in space using commercial satellite links  |
| PRELUDE           | Nihon University                          | 6U    | 9.8 kg | Looks for changes in the upper atmosphere that may come before earthquakes     |

## News

```dataview
table published as "Published"
from "News"
where contains(customer, [[]])
sort published desc
```