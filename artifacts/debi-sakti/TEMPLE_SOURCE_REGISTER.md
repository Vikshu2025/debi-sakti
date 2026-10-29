# Editorial source register — selected temples, Mahavidyas and Peethas

This register records successive limited editorial passes. The first section
below retains the five-temple assessment. The later **Mahavidya and Peetha pass**
extends it without changing those temple claims or approving unrelated records.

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

---

## Mahavidya and Peetha pass — 21 October 2026

### Scope and meaning of a source check

The ten owner-approved names/descriptions are unchanged. They are now explicitly
labelled **introductory devotional summaries**, not exhaustive doctrinal definitions,
claims of universally agreed iconography or guarantees of results.

`src/phase-one/tradition-sources.ts` contains the exact additional wording,
claim identifiers, retrieved-source URLs, short evidence excerpts, section
locators, source types and limitations. Detail fields use the existing reusable
editorial model. Collection context is separately labelled; it does not grant
source approval to individual introductions, temples or body-part mappings.

### Sources retrieved and actually used

| Source ID | Source | What was read / limitation |
| --- | --- | --- |
| `uc-kinsley` | University of California Press, David Kinsley, [Tantric Visions of the Divine Feminine](https://www.ucpress.edu/books/tantric-visions-of-the-divine-feminine/paper) | Publisher description, Aug. 1997 publication information and contents only. **The full monograph was not read**; not a citation for all ten introductory descriptions |
| `met-tara` | The Met, [Goddess Tara, 2021.196](https://www.metmuseum.org/art/collection/search/849496) | Particular Calcutta lithograph, ca. 1880–85; object description and metadata |
| `met-bhuvanesvari` | The Met, [Bhuvanesvari/Bagala, 2012.523.3](https://www.metmuseum.org/art/collection/search/78250) | Left-hand Bhuvanesvari depiction and object date 1880–90. No automatic transfer of the right-hand Bagala depiction into Bagalamukhi doctrine or temple identity |
| `met-bhairavi` | The Met, [Goddess Bhairavi, 2021.190](https://www.metmuseum.org/art/collection/search/849487) | Shib Gobin Lal print, ca. 1870–80. Source title/spelling retained; not a rule for every Tripura Bhairavi tradition |
| `met-dhumavati` | The Met, [Dhumavati, 2020.15](https://www.metmuseum.org/art/collection/search/838320) | Calcutta lithograph, 1875–80. Described widow/crow imagery is iconography, not an endorsement of social stigma |
| `vedanta-one` | Devadatta Kali, Vedanta Society of Southern California, [Part 1](https://vedanta.org/2010/articles/the-mahavidyas-the-powers-of-consciousness-conceptualized-part-1) | Named contemporary religious interpretations in Kali, Tripurasundari and Chinnamasta sections; **not academic or pan-traditional consensus** |
| `vedanta-two` | Same author/institution, [Part 2](https://vedanta.org/2010/articles/the-mahavidyas-the-powers-of-consciousness-conceptualized-part-2/) | Bagalamukhi, Matangi and Kamala sections. No magical efficacy, coercion or ritual instructions imported |
| `assam-kamakhya` | Government of Assam, Department of Tourism, [Temples & Pilgrimages](https://tourism.assam.gov.in/portlet-sub-innerpage/temples-pilgrimages) | Kamakhya subsection only: Shakti Peeth description, Nilachal/Guwahati, complex and attributed 1565 rebuilding. No form-by-form shrine crosswalk adopted |
| `singh-peethas` | Prabhas Kumar Singh, [Sakta Pithas of Purusottama Kshetra](https://magazines.odisha.gov.in/orissareview/june2006/engpdf/91-95.pdf), *Orissa Review*, June 2006 | Government-published article by the Assistant Curator (Archaeology), Orissa State Museum. An authored regional secondary account, **not a critically reviewed primary-text edition or proof of scholarly consensus** |

All links above were retrieved and their relevant text read. Search snippets alone
were not used as claim evidence. Museum descriptions are used as text references:
no museum images were downloaded, embedded, licensed or assigned to galleries.

### Claim-level additions

| Claim ID | Page / field | Supported wording and boundary |
| --- | --- | --- |
| MAH-CONTEXT | Dash Mahavidya landing / context | UC Press describes textual and practitioner research; publisher-level bibliographic context only |
| MAH-SITE | same / context | Assam Tourism describes a ten-Mahavidya complex at Kamakhya; not a verified individual shrine-to-form association |
| PEETHA-CONTEXT | Debi Peethas landing and all three category pages / context | Singh discusses multiple textual accounts, Mahapithas and Upapithas; no universal taxonomy or concordance approved |
| KALI-ICON | Kali / other information | Devadatta Kali's interpretation of two Dakshinakali hand gestures; attributed religious interpretation |
| TARA-HIST | Tara / history | The Met's ca. 1880–85 artwork date, **not worship/temple origin** |
| TARA-ICON | Tara / other information | Dark-blue complexion and white lotus in that museum-described print only |
| TRIPURA-ICON | Tripura Sundari / other information | Named author's reading of bow/arrows; attributed religious interpretation |
| BHUV-HIST | Bhuvaneshwari / history | Met paired lithograph dated 1880–90, not goddess origin |
| BHUV-ICON | same / other information | Left print's source label Bhuvanesvari, goad and cord |
| BHAI-HIST | Tripura Bhairavi / history | Museum's Shib Gobin Lal artwork date ca. 1870–80, not origin of worship |
| BHAI-ICON | same / other information | Crescent, third eye and throne in that described Bhairavi print |
| CHIN-ICON | Chinnamasta / other information | Named author's religious symbolism; explicitly **not self-harm or violence instructions** |
| DHUM-HIST | Dhumavati / history | Museum lithograph dated 1875–80, not origin of worship |
| DHUM-ICON | same / other information | Widow/crow iconography in that print, not social judgement |
| BAGA-ICON | Bagalamukhi / other information | Named author explicitly notes interpretive divergence; no coercive practice or efficacy claim |
| MATA-ICON | Matangi / other information | Named author's vina/parrot interpretation; not universal doctrine |
| KAMA-ICON | Kamala / other information | Named author's lotus/elephant interpretation; no prosperity guarantee |
| KAMAK-A | Kamakhya / association | Government tourism's Shakti Peeth and complex description; exact Maha/Upa membership pending |
| KAMAK-L | same / location | Nilachal Hills, Guwahati, Assam; existing Maps links remain named searches |
| KAMAK-H | same / history | Government tourism's attributed 1565 rebuilding statement, not independently checked archival dating |
| VIM-A | Vimala / association | Singh's regional pitha-devi account, not a universal deity/Bhairava/body-part assignment |
| VIM-L | same / location | Article discusses Vimala within the Jagannath temple compound at Puri; distinct shrine record preserved |
| VIM-H | same / history | Article explicitly describes origins as obscure; a founding chronology remains pending |

**Totals for this pass:** 20 detail-field additions and three collection-context
claims, using nine retrieved sources. Six detail notes are expressly traditional
interpretations. Four artwork dates are not dates of deity or temple origin.
No new temple has been selected or added.

### Association and source-link audit

- All ten Mahavidya `association` and `location` fields remain unavailable/pending;
  none has an invented temple, address, coordinates or Maps link.
- The Kamakhya complex is mentioned only as the Assam Tourism account describes
  it. In particular, no inference equating Kamakhya to Tripura Sundari or
  converting the regional complex list into individual shrine identities is made.
- Kamakhya and Vimala remain **examples without a final Maha/Shakti/Upa category**,
  including when displayed on category pages. Their existing routes are unchanged.
- No deity/body-part/Bhairava concordance is published. Singh's article reports
  different accounts and textual references; its body-part assignments were
  deliberately not imported.
- “4 or 18” is explicitly attributed to the project brief and left unverified,
  not tied to a fabricated authoritative list. The article's discussion of early
  seats and its different textual lists does **not** validate either Maha count.
- “Upa Peethas” is no longer defined as a universally fixed secondary tier.
  Singh reports the label in the *Sivacharita* discussion; the intended edition,
  definition and list have not been checked.
- The ten introductions have no independent doctrinal citations attached.
  Their owner-approved status is not confused with source verification.
- No existing Mahavidya/Peetha detail field had a source link before this pass.
  New links resolve to retrieved pages/PDF and identify source type and scope.
  Maps search links are not evidence citations. The previous temple source links
  and their claims are unchanged.
- A self-styled “official visitor guide” at `kamakhyatemple.org` was inspected as
  a discovery candidate but **not used as institutional authority**: its control
  by the temple/trust was not independently established. The government source
  supplies the limited published Kamakhya facts instead.

### Manual-review / pre-publication gates

- Obtain and read named primary-text editions/translations before approving
  Maha Shakti Peetha, Shakti Peetha or Upa Peetha counts, lists or mappings.
  Record passage, edition, tradition, variant readings and regional identification.
- Review full academic publications before claiming historical development,
  doctrinal definitions or consensus beyond the catalogue/object passages read.
- Corroborate Kamakhya rebuilding chronology and Vimala's uncertain origins
  where independent historical precision is needed.
- Verify any intended individual Mahavidya temple association with reliable
  institutional or scholarly evidence; do not infer it from a group list.
- Obtain image identity, original creator/source, licence, permission and
  attribution before adding any further picture. The later Tara upload pass
  records one owner-requested devotional image with broader rights pending;
  it does not clear other galleries or named-temple photography.
- Registration, event content, accounts, payments, bookings, public feeds,
  private-data admin, protected configuration, Ganesha/Surya choices and
  Significant Temples curation remain outside scope.

---

## Maa Tara upload pass — 23 October 2026

This pass adds only the image and Bengali text uploaded by the project owner.
It does not source or verify the legends and temple-history topics that were
previously listed as pending.

### User-supplied text

| Record | Supplied material | Page treatment and status |
| --- | --- | --- |
| TARA-OWNER-FORMS | `attached_assets/0_Doc_1792745738097.pdf`, one-page Bengali PDF; the eight names printed in that document | Transcribed on `/dash-mahavidya/tara/know-your-deity` in Bengali with a clearly labelled roman rendering. User-supplied; author, lineage, publication details, named text and external edition were not provided. Not an independently verified or universal list |
| TARA-OWNER-BIJA | The PDF's Maa Tara bija-mantra line | Transcribed as displayed in the upload. User-supplied and not independently verified; no translation, ritual instruction or claim of universal/lineage authority is added |
| TARA-OWNER-DHYANA | The PDF's Maa Tara dhyana text | Bengali text and source sequence retained; line breaks are set for readability. User-supplied and not independently verified; spelling/recension and lineage review remain pending |

The attachment includes the names **উগ্র তারা, মহোগ্রা তারা, একজটা তারা,
বজ্র তারা, নীলসরস্বতী তারা, নিত্যা তারা, তারিণী তারা, কামেশ্বরী তারা**,
the bija line **ওঁ হ্রীং স্ত্রীং হুঁ ফট**, and the dhyana text shown on the page.
These transcriptions are not attributed to an outside book, temple, lineage or
canonical edition. The uploaded page contains no author/source details and does
not substantiate the Tarapith legends, temple chronology, customs or biographies
listed in the outstanding editorial matrix.

The shared AI Sevak editorial snapshot includes the transcription as a
`user-supplied` public record linked to `/dash-mahavidya/tara/know-your-deity`. Retrieval must
preserve that state and the no-independent-verification caveat; it is not an
external citation or a claim that the mantra is suitable for every tradition.

### User-supplied devotional image

| Asset | Identity/rights record | Use |
| --- | --- | --- |
| `public/visuals/maa-tara-devotional-user.webp` | Original user upload: `attached_assets/0_12966_1792745732081.jpg` (467×980). Owner identifies it as Maa Tara. Creator/photographer, exact murti/shrine, capture location and broader publication licence are unknown/pending. Original attachment unchanged; public display copy is lossless WebP, metadata stripped, uncropped and unretouched | Tara detail page only. Caption and alt text identify it as owner-supplied devotional imagery and do not claim it is from Tarapith or a named temple |

The owner's request authorizes its inclusion in this prototype only; no broader
licence is asserted. The content page and asset manifest keep this limitation
visible. The image is not used as proof of temple identity, iconographic
universality or any historical account.
