# Selected temple source register

Reviewed on **21 October 2026**. Scope: the five already-selected temple routes
only. This is an editorial record of source checks, not an automated approval
workflow, institutional endorsement or independent archaeological assessment.

The public pages distinguish **source-backed descriptions** from **source-attributed
traditional beliefs** and **user-provided/pending copy**. “Verified” in the static
field model means that the cited source directly supports the attributed wording.
It does not prove a legend, spiritual experience or every claim made by that source.
Images, current visiting arrangements and unrelated pages are not cleared.

## Sources actually retrieved

| ID | Publisher, source and URL | Review scope / limitations |
| --- | --- | --- |
| `hooghly-tarakeswar` | Hooghly District, Government of West Bengal — [Tarakeswar Development Block](https://hooghly.nic.in/tarakeswar-development-block) | Preface temple paragraphs. Supports Shiva pilgrimage context, locality and broad 18th-century dating. Origin narrative is explicitly a legend |
| `puri-district` | Puri District, Government of Odisha — [Shree Jagannath Temple](https://puri.odisha.gov.in/en/tourism/tourist-places/shree-jagannath-temple) | Text extractor failed, but direct HTTPS GET returned 200 and the article text was read. Supports listed deities, locality, attributed 12th-century construction history and named festivals. Does not establish a Jagannath–Vishnu equivalence |
| `dakshineswar-estate` | Dakshineswar Kali Temple and Debottar Estate — [institutional website](https://dakshineswarkalitemple.org/) | Both retrieved text chunks reviewed: Maa Bhavatarini, founder/history and Temple Office. Institutional self-description, not independent archival corroboration. No media or timings copied |
| `adyapeath-temple` | Dakshineswar Ramkrishna Sangha Adyapeath — [Main Temple](https://drsadyapeath.org/main-temple) | Architecture and Symbolism / The Main Altar. Supports the stated worship and the institution's interpretation of the symbols |
| `adyapeath-contact` | Dakshineswar Ramkrishna Sangha Adyapeath — [home page, Connect with us](https://drsadyapeath.org/) | Address only. Ticker timing text is questionable; no schedule, price or service adopted |
| `adyapeath-usa-history` | Dakshineswar Ramkrishna Sangha Adyapeath USA — [About us](https://adyapeathusa.org/about-us) | Related-institution account; identifies itself as a branch and links the Kolkata Sangha. Its 1921 founding statement is not a present-temple construction or consecration date |
| `kamrup-navagraha` | Kamrup Metropolitan District, Government of Assam — [Navagraha Temple](https://kamrupmetro.assam.gov.in/tourist-place-detail/274) | Supports Chitrasal spelling, religious iconography, broad 18th-century dating and Rajeswar Singha context. The city-name explanation is expressly a belief |
| `assam-tourism-navagraha` | Department of Tourism, Government of Assam — [Temples & Pilgrimages](https://tourism.assam.gov.in/portlet-sub-innerpage/temples-pilgrimages) | Consulted only for the Nabagraha/Navagraha spelling context: heading uses Nabagraha, paragraph uses Navagraha. This contextual source is not needed for the four field citations. No content for other temples was imported |

These are text citations only. Their images have not been downloaded, embedded,
licensed or treated as user-prepared assets.

## Claim-level decisions

Exact public wording, short supporting excerpts, section locators, claim kinds,
source identifiers and review dates are maintained in
`src/phase-one/temple-sources.ts`. The fields and source links on each selected
page are generated from that register, avoiding an unlinked second set of copy.

| Claim | Existing page / field | What the source check supports | Source | Status / scope |
| --- | --- | --- | --- | --- |
| TAR-A | `/temples/tarakeswar` — association | District description of Tarakeswar as a Shiva pilgrimage centre and the shrine as Taraknath Temple | `hooghly-tarakeswar` | Source-backed description |
| TAR-L | same — location | Tarakeswar, Hooghly district, West Bengal | same | Source-backed locality; no precise coordinates |
| TAR-H | same — history | District account dates the temple to the 18th century | same | Source-backed attributed history; no exact founding year |
| TAR-S | same — significance | District retells discovery/dream origin legend | same | Traditional narrative only; events not verified |
| PUR-A | `/temples/puri-jagannath` — association | Jagannath, Balabhadra and Subhadra are the listed deities | `puri-district` | Source-backed description; Vishnu context remains user-provided elsewhere |
| PUR-L | same — location | Puri, Odisha | same | Source-backed locality |
| PUR-H | same — history | District attributes construction to Ananta Varman Chodaganga Deva in the 12th century | same | Attributed government account, not an independent dating study |
| PUR-S | same — significance | District names Ratha Yatra and Bahuda Yatra among principal festivals | same | Source-backed description; no festival dates/programme added |
| DAK-A | `/temples/dakshineshwar` — association | Estate identifies Bhavatarini Kali | `dakshineswar-estate` | Source-backed institutional description |
| DAK-L | same — location | Temple Office lists Dakshineswar, Kolkata, West Bengal 700035 | same | Address as published by estate; distinct from Adyapeath |
| DAK-H | same — history | Estate names Rani Rashmoni as founder and dates establishment of the deities to 31 May 1855 | same | Attributed institutional history; date does not imply a new Panjika calculation |
| DAK-S | same — significance | Estate's devotional account of Ramakrishna and the Divine Mother's living presence | same | Traditional/devotional interpretation, not a verified spiritual outcome |
| ADY-A | `/temples/adyapeath` — association | Sangha describes Kali in the form of Adya Maa worshipped together with Radha-Krishna | `adyapeath-temple` | Source-backed description of institutional worship |
| ADY-L | same — location | Sangha lists 50, D.D. Mondal Ghat Road, Dakshineswar, Kolkata-700076, West Bengal | `adyapeath-contact` | Address as published by Sangha; institutions remain distinct |
| ADY-H | same — history | Related USA institution dates Adyapeath founding by Sri Annada Thakur to 1921 | `adyapeath-usa-history` | Explicitly a related-institution account; archival corroboration and current-building chronology remain pending |
| ADY-S | same — significance | Sangha interprets altar/symbols as unity across traditions/religions | `adyapeath-temple` | Attributed religious interpretation only |
| NAV-A | `/temples/nabagraha` — association | District describes nine Shivalingas for grahas with differing cloth colours | `kamrup-navagraha` | Source-backed religious iconography, not modern solar-system science |
| NAV-L | same — location | District uses Chitrasal hills and Guwahati | same | Source-backed spelling/locality; Chitrachal still needs its own source |
| NAV-H | same — history | District dates origins to 18th century, reign of Rajeswar Singha | same | Attributed government account; no exact construction year |
| NAV-S | same — significance | District reports a belief linking Pragjyotishapura to the temple | same | Traditional belief, not proven etymology |

**Totals:** 20 source-checked field entries: 16 attributed descriptions and
4 traditional/devotional accounts. The latter are not counted as independently
verified historical facts. Seven sources supply field citations; the eighth
source supplies spelling context only.

## Unused/unreliable retrievals — not citations for verified claims

- [Tarakeswar Shrabani Mela historical page](https://tarakeswarshrabanimela.wb.gov.in/Historical_Significance?language=en):
  retrieval failed. Its search snippet mentioning 1729 was not sufficient;
  no exact year was imported.
- [West Bengal Tourism Dakshineswar result](https://www.wbtourism.gov.in/Religious%20Tourism/details?id=63d8d36b6327ed072c056a26&template_id=1):
  extraction failed and direct retrieval hit an unsafe legacy TLS renegotiation
  error. TLS protections were not weakened; this result is not a citation.
- [Old Dakshineswar history URL](https://www.dakshineswarkalitemple.org/history.html):
  returned missing-page/blocked content; the retrieved institutional home page
  history sections were used instead.
- [Jagannatha administration home](https://www.shreejagannatha.in/),
  [Puri at a Glance](https://www.shreejagannatha.in/puri-at-a-glance) and
  [Odisha RTI manual result](https://rtiodisha.gov.in/Pages/printAllManual/office_id:132/lang:):
  extractor retrievals failed. None supplies the public field citations.
- [Old Odisha Tourism attraction URL](https://odishatourism.gov.in/content/tourism/en/discover/attractions/temples-monuments/jagannath-temple.html):
  retrieved content was a 404 page. Search-index text was not adopted.
- [Assam state portal temple result](https://assam.gov.in/about-us/temples):
  extraction failed. Its Chitrachal spelling was not promoted from a snippet.

## Still pending / intentionally unchanged

- Original photographs, image identity, creator, licence and permission: no
  images generated, downloaded or replaced; all galleries remain empty.
- Current opening hours, entry rules, accessibility arrangements, prices,
  festival dates and service availability: no public guarantees added.
- Tarakeswar precise founding year; independent archival corroboration of the
  institutional histories; Adyapeath present-temple construction/consecration;
  independent evidence for any supernatural narrative or city-name etymology.
- Chitrachal alternative spelling: retained as pending, not erased or conflated
  with the district's verified source spelling Chitrasal.
- Ganesha/Surya selections, Significant Temples curation, Peetha classification
  lists, all Mahavidya descriptions and other deity/temple pages: unchanged.
- Original user-provided Adya Maa copy remains separately labelled. Source checks
  apply only to the five temple records, not automatically to related Devi or
  Pancha Debta pages.
- Approved event copy, registration, accounts, payments, bookings, public feeds,
  private-data admin, runtime configuration and deployment: outside scope.
