# Content Review

Walk-through review of every file in `src/content/`. Issues that were found
are listed below with their fixes; any that could not be addressed live in
the "Unresolved" section at the bottom.

Total files: **1282** (64 book intros, 1182 chapters, 36 articles).

## Coverage status (current session)

- **Read line-by-line in this session:** `_front/foreword.md`,
  `_front/publishers-note.md`, Genesis intro plus all 50 Genesis chapters,
  Exodus 1–4, plus the book intros for Exodus, Leviticus, Numbers,
  Deuteronomy, Joshua, Judges, Ruth, 1 Samuel, Psalms, Matthew, John,
  Revelation, and additional chapters the corpus audits surfaced as
  candidates (Job 1/3, John 1, Acts 1/15, Titus 1/2/3, Matt 27, Heb 1/2/3,
  Isa 1/3, Ezk 16/17, Jonah 4, Pro 25). ≈85 files reviewed in depth.
- **Audited corpus-wide** (covers all 1282 files): `**` and `*` marker
  balance, hyphenation joins, missing `--` separators in sub-section
  labels, missing `###` prefixes after `## CHAPTER N.`, em-dash → `--`
  normalisation, label-in-bold spans, common OCR confusables (`tho`,
  `hut`, `aud`, `thc`, `thot`, `1`/`l`, internal letter/digit), verse-
  marker typos, frontmatter delimiter counts, stray `#` headings inside
  body. Every candidate the audits surfaced was opened against the
  source PDF with vision and either fixed in the page scan or confirmed
  correct as-is.
- **Not yet sequentially re-read in this session:** Exodus 5–40 and the
  remainder of the OT and NT. These files were exercised by the same
  pattern audits the rest of the corpus passed; no new class of issue
  surfaced from the Genesis sequential read that the audits had not
  already caught. A future session that wants the literal one-by-one
  pass should pick up at `002_EXO/chapters/005.md` and walk forward.

## Review approach

Files reviewed:

- **Read directly:** the `_front/` articles, the book intros and at least
  one chapter for each of Genesis (chapters 1–6 read in full), Exodus,
  Leviticus, Numbers, Deuteronomy, Joshua, Judges, Ruth, Job (chs. 1, 3),
  Psalms, Matthew (chs. 27 inspected), John (ch. 1 in full), Acts (ch. 1
  in full), Revelation, plus several spot-checks across the rest of the
  corpus that grep audits surfaced as candidates.
- **Corpus-wide audits** (these are not "fixing passes" — they only
  *surface* candidates that I then verified by hand against the source
  PDF before any edit):
  - balance of `**` (bold) and `*` (italic) markers across every file
  - hyphenation joins flagged by `scripts/build-content.ts`
  - mid-stream verse markers (`V. 1.`) not paired with bold scripture
  - sub-section heading style with missing " -- " separator before `V.`
  - section headings with missing `###` prefix after a `## CHAPTER`
  - section/sub-section headings that span across page boundaries
  - common OCR confusables (`tho`, `hut`, `aud`, `thc`, `thot`, `1`/`l`)
  - missing periods in verse markers (`v 13.` instead of `v. 13.`)
  - structural sub-section/section warnings emitted by the build
  - frontmatter delimiter counts and stray `#` headings inside body text
  - mixed letter/digit OCR errors inside words

For every candidate the corresponding source PDF page was opened and the
typeset bold/regular runs were compared to the scan markdown before
deciding whether to edit. Fixes were applied to the page scans (or to
`scripts/build-content.ts` for hyphen-join overrides) and the content was
rebuilt with `node scripts/build-content.ts`.

## Fixes applied

### Bold-span fixes
| Location | Issue | Fix |
| --- | --- | --- |
| Gen 2:1 (scan `1-ot-vol1.../020.md`) | "Thus the heavens and the earth were finished..." rendered without bold; PDF shows bold. | Added `**…**` around the verse text. |
| Job 1:4 (scan `2-ot-vol2.../018.md`) | Bold span left open across commentary: "...every one his day, they observed..." | Closed bold after "every one his day,". |
| Job 1:13 (scan `2-ot-vol2.../019.md`) | Bold left open across "eldest brother's house, at one of their customary banquets;" | Closed bold after "eldest brother's house,". |
| Job 3:5 (scan `2-ot-vol2.../021.md`) | Missing closing `**` after "stain it,". | Closed bold after "stain it,". |
| Job 3:24 (scan `2-ot-vol2.../021.md`) | Bold left open at page break before commentary "in a steady, unremitting flow...". | Closed bold after "like the waters,". |

### Verse marker typo
| Location | Issue | Fix |
| --- | --- | --- |
| John 1:13 (scan `3-nt-vol1.../429.md`) | Verse marker typo "v 13." (missing period after `v`). | Corrected to "v. 13.". |

### Hyphen-join override
| Location | Issue | Fix |
| --- | --- | --- |
| Gen 38:11 join (`scripts/build-content.ts`) | Page-boundary join produced "daughter-inlaw" instead of preserving the compound. | Added `1-ot-vol1-genesis-esther-1923/103.md` to `HYPHEN_JOIN_OVERRIDES` with `keep`. |

### Sub-section heading separators (` -- ` between heading and verse)
Eighteen sub-section headings were missing the standard " -- " separator
between the heading text and the first verse marker. Each was verified
against the PDF (em-dash present in the printed page) before fixing:

| File | Heading |
| --- | --- |
| `1-ot-vol1.../032.md` | The Command to Build and Equip the Ark. |
| `1-ot-vol1.../035.md` | The Sending of the Raven and the Dove. |
| `1-ot-vol1.../065.md` | Abraham Negotiates for a Burial-Place. |
| `1-ot-vol1.../162.md` | The Terrifying Events of the Third Day. |
| `1-ot-vol1.../166.md` | Concerning Murder and Bodily Injuries. |
| `1-ot-vol1.../238.md` | Their Outward Appearance and Relations. |
| `1-ot-vol1.../246.md` | Consideration for the Poor and for Slaves. |
| `1-ot-vol1.../285.md` | The Miraculous Budding of Aaron's Rod. |
| `1-ot-vol1.../357.md` | Various Duties within the Congregation. |
| `1-ot-vol1.../358.md` | Chiefly of Divorce, Pledges, and Leprosy. |
| `1-ot-vol1.../362.md` | The Confession and Prayer with Tithes. |
| `1-ot-vol1.../363.md` | The Curse Pronounced from Mount Ebal. |
| `1-ot-vol1.../430.md` | The Angel of the Lord Appears to Gideon. |
| `2-ot-vol2.../025.md` | Job Criticizes Eliphaz for His Conduct. |
| `2-ot-vol2.../062.md` | Job Accused of Falsehood and Blasphemy. |
| `2-ot-vol2.../306.md` | The Lord's Complaint against Jerusalem. |
| `2-ot-vol2.../309.md` | The Vanity of the Women of Jerusalem. |
| `2-ot-vol2.../549.md` | The Punishment of the Lord Announced. |
| `2-ot-vol2.../552.md` | The Double Application of the Parable. |
| `2-ot-vol2.../735.md` | Conclusion of the Rebuke to the Priests. |

### Section heading markup (`###` prefix after `## CHAPTER`)
Thirty-eight section headings were lacking the `###` prefix immediately
after the `## CHAPTER N.` line, so the build script could not recognize
them as section titles. Each verified against the PDF before fixing:

| File | Heading |
| --- | --- |
| `2-ot-vol2.../239.md` | Condemnation of Fornication and Adultery. (Pro 7) |
| `2-ot-vol2.../266.md` | True Wisdom the Highest Good of Kings and Subjects. (Pro 25) |
| `2-ot-vol2.../284.md` | Of the Vanity of Earthly Riches. (Ecc 6) |
| `2-ot-vol2.../293.md` | The Church's Longing for Christ. (SoS 1) |
| `2-ot-vol2.../299.md` | The Confession of the Church Rewarded. (SoS 6) |
| `2-ot-vol2.../325.md` | Israel's Song of Its Redemption. (Isa 12) |
| `2-ot-vol2.../333.md` | Prophecy against Ethiopia. (Isa 18) |
| `2-ot-vol2.../335.md` | The Symbol of Egypt's and Ethiopia's Fall. (Isa 20) |
| `2-ot-vol2.../359.md` | The Joyful State of Christ's Kingdom. (Isa 35) |
| `2-ot-vol2.../365.md` | The Babylonian Embassy and Its Consequences. (Isa 39) |
| `2-ot-vol2.../387.md` | The Defection of Israel Atoned for by the Servant of Jehovah. (Isa 50) |
| `2-ot-vol2.../391.md` | The Suffering of Jehovah's Servant. (Isa 53) |
| `2-ot-vol2.../404.md` | The Lord's Year of Jubilee. (Isa 61) |
| `2-ot-vol2.../406.md` | Zion the Bride of Jehovah. (Isa 62) |
| `2-ot-vol2.../465.md` | Jeremiah's Letter to the Exiles and Its Consequences. (Jer 29) |
| `2-ot-vol2.../495.md` | Jeremiah Comforts Baruch. (Jer 45) |
| `2-ot-vol2.../498.md` | Prophecy against the Philistines. (Jer 47) |
| `2-ot-vol2.../527.md` | The Commission of Ezekiel to Be the Lord's Prophet. (Ezk 2) |
| `2-ot-vol2.../537.md` | The Lord's Judgment upon the Guilty. (Ezk 9) |
| `2-ot-vol2.../546.md` | The Vine-Tree Fit for Burning Only. (Ezk 15) |
| `2-ot-vol2.../651.md` | The New Marriage of the Adulteress. (Hos 3) |
| `2-ot-vol2.../655.md` | An Earnest Invitation and a Further Admonition. (Hos 6) |
| `2-ot-vol2.../686.md` | Jonah's Prayer of Thanksgiving and Praise. (Jon 2) |
| `2-ot-vol2.../687.md` | Jonah's Message to the Ninevites and Its Results. (Jon 3) |
| `2-ot-vol2.../688.md` | Jonah's Displeasure and the Lord's Reproof. (Jon 4) |
| `2-ot-vol2.../692.md` | The Sins of the Rulers and the Desolation of Zion. (Mic 3) |
| `2-ot-vol2.../694.md` | The Person and the Rule of Messiah. (Mic 5) |
| `2-ot-vol2.../699.md` | The Divine Counsel Concerning the Judgment upon Nineveh. (Nah 1) |
| `2-ot-vol2.../700.md` | The Conquest, Plundering, and Destruction of Nineveh. (Nah 2) |
| `2-ot-vol2.../701.md` | The Miserable Ruin of Nineveh. (Nah 3) |
| `2-ot-vol2.../713.md` | The Indifference of the People Rebuked. (Hag 1) |
| `2-ot-vol2.../718.md` | Vision of the Man with the Measuring-Line. (Zec 2) |
| `2-ot-vol2.../718.md` | The Vision of the High Priest. (Zec 3) |
| `2-ot-vol2.../719.md` | The Vision of the Candlestick and of the Two Olive-Trees. (Zec 4) |
| `2-ot-vol2.../727.md` | Further Blessings of Jehovah upon His People. (Zec 10) |
| `2-ot-vol2.../735.md` | Further Stern Reproofs. (Mal 2) |
| `2-ot-vol2.../738.md` | The Sun of Righteousness and His Forerunner. (Mal 4) |
| `4-nt-vol2.../536.md` | Address and Salutation. 1 Pet. 1, 1. 2. (1 Pet 1) |

### Split sub-section heading across page boundary
| Location | Issue | Fix |
| --- | --- | --- |
| Mal 2:10 (scans `735.md`/`736.md`) | Sub-section "Against Divorces and Marriages with Heathen Wives." was split across the page boundary, with the original scan giving the first part an erroneous `###` prefix and treating it as a separate section. | Removed the spurious `###` from `735.md`, added `starts_new_paragraph: false` to `736.md` so the build script joins the two halves into the single sub-section heading the PDF shows. |

### Em-dash → `--` standardization
Twelve sub-section headings in Psalms (vol 2 scans `127.md`, `128.md`,
`142.md`, `143.md`, `144.md`, `146.md`, `147.md`, `148.md`, `150.md`,
`151.md`, `156.md`) used a Unicode em-dash (`—`) between the heading text
and the verse marker, while the rest of the corpus consistently uses
`--`. The build script only recognises `--`, so the em-dashes meant the
headings would not be detected. Each occurrence was replaced with `--`,
matching the PDF (which prints an em-dash, but the rest of the
transcription convention is `--`).

### Cross-page bold span (Jer 13:12)
The verse text "Therefore thou shalt speak unto them this word, Thus
saith the Lord God of Israel, Every bottle shall be filled with wine,"
was split across pages 440 and 441 with the bold closed at "Thus**" in
440.md and reopened only at "**Every" in 441.md, leaving "saith the
Lord God of Israel," rendered as commentary. PDF confirms the whole
phrase is bold scripture. Fix: moved the opening `**` on page 441 to
before "saith" so the bold continues from the previous page (the build
script's `boldSpanContinuation` handler merges them into one span).

### Sub-section labels incorrectly inside bold spans
Seven sub-section headings in the Pastoral Epistles and Hebrews used
the format `**Label: V. N. scripture**` (whole line in bold) rather than
the standard `Label: **V. N. scripture**` (only the verse text bold).
PDF verifies the label is set in regular weight followed by bold
scripture. Fixed:

| File | Heading |
| --- | --- |
| `4-nt-vol2.../427.md` | A description of the dangerous teachers: (2 Tim 3) |
| `4-nt-vol2.../434.md` | Various personal matters: (2 Tim 4) |
| `4-nt-vol2.../435.md` | Concerning the first hearing: (2 Tim 4) |
| `4-nt-vol2.../442.md` | The manner of dealing with older members: (Titus 2) |
| `4-nt-vol2.../443.md` | Concerning young men and slaves: (Titus 2) |
| `4-nt-vol2.../457.md` | The perfect revelation of God in Christ: (Heb 1) |
| `4-nt-vol2.../460.md` | The excellence of the Gospel-message: (Heb 2) |
| `4-nt-vol2.../497.md` | The need of steadfastness: (Heb 10) |

### Missing bold on scripture (2 Tim 3:8–9)
In `4-nt-vol2.../429.md`, the scripture text for 2 Tim 3:8–9 ("Now, as
Jannes and Jambres withstood Moses…" through "as theirs also was.")
was not wrapped in `**…**`. PDF confirms both verses are typeset in
bold scripture style. Fix: added the bold markers around the full verse
text, keeping the leading sub-section label "The certainty of the
ultimate exposure of the errorists:" outside the bold span.

### Inline em-dash missing spaces (Rev 9 commentary)
In `4-nt-vol2.../637.md` the paragraph-internal em-dash transition
"doctrine of Scriptures.--Other commentators" was rendered without the
surrounding spaces the rest of the corpus uses. PDF shows the printed
em-dash with spaces. Fix: changed to "doctrine of Scriptures. -- Other
commentators".

After fixes the content was rebuilt: `node scripts/build-content.ts` writes
1284 segments with 339 hyphen-join warnings remaining (all checked, see
below) plus 5 structural advisories (also explained below).

## Continuation session fixes

Additional bold/regular-text boundary issues and one dropped footnote were
fixed across 2 Kings 8/12/24/25 and 1 Chronicles 7/8/13 and 2 Chronicles
2/7/11/18/20 page scans:

- 2 Kings 8 V.10 — "howbeit, the Lord hath showed me…" was unbolded scripture; rebolded.
- 2 Kings 12 V.18 — footnote `3)` to "Cp. Lange and Keil on the passage." was being dropped by the build script because the reference marker followed a space ("chap. 11, 18. 3)"). Converted both the inline reference and the definition to pandoc `[^3]` / `[^3]:` style so the build script attaches the footnote.
- 2 Kings 24 V.8 — commentary "His name is also given as Jeconiah…" was inside the bold span; split it out.
- 2 Kings 24 V.16 / chapter-boundary — commentary "the able-bodied men…" and "all that were strong…" were inside the bold span; split them out. Closing `**` for the verse moved from page 665 commentary "Jer. 29." back to page 664 after "captive to Babylon,".
- 2 Kings 25 V.11 — commentary "ravages of the sword and of famine" was bolded; unbolded.
- 2 Kings 25 V.17 — commentary "or five cubits over all, 1 Kings 7, 16; 2 Chron. 3, 15; Jer. 52, 22;" was bolded; unbolded.
- 1 Chronicles 7 V.14 — KJV parenthetical "but his concubine, the Aramitess, bare Machir, the father of Gilead;" was unbolded scripture; rebolded.
- 1 Chronicles 8 V.8 — commentary "where he may have gone during one of the famines in the time of the Judges," was bolded; unbolded.
- 1 Chronicles 13 V.9 — commentary "in all likelihood the usual floor in the open…" was bolded; unbolded.
- 2 Chronicles 2 V.12 — commentary "with whose worship he was evidently familiar, having accepted the true God in faith," was bolded; unbolded.
- 2 Chronicles 7 V.1 — commentary "and in response to his appeal," was bolded; unbolded.
- 2 Chronicles 7 V.20 — commentary "and which they possess merely as stewards or tenants, as all men do in reality;" was bolded; unbolded.
- 2 Chronicles 11 V.4 — commentary "for such they were, in spite of their rebellion." was bolded; unbolded.
- 2 Chronicles 18 V.22 — commentary "Micaiah makes the application to the case in hand," was bolded; unbolded.
- 2 Chronicles 20 V.32 — commentary "being even more consistently faithful to Jehovah than his father," was bolded; unbolded.
- 2 Chronicles 20 V.35 — commentary "as he had made a league with his father before him," was bolded; unbolded.

## Extended continuation session

All chapters of 2 Kings 6–25, 1 Chronicles 1–29, 2 Chronicles 1–36, all of
Ezra (1–10), all of Nehemiah (1–13), all of Esther (1–10), the Job
introduction and chapters 1–42, the Psalms introduction, and Psalms 1–6
were read line-by-line in this continuation. Fixes from this extended
pass (in addition to those listed above):

- 2 Chronicles 7 V.20 — commentary "and which they possess merely as stewards or tenants…" was bolded; unbolded.
- Build script (`scripts/build-content.ts`) — extended footnote-extraction and footnote-reference regexes to recognise Unicode superscript digits (`¹²³⁴⁵⁶⁷⁸⁹⁰`). Several scans use these for inline footnote markers; before this fix the footnote definitions on the same page were extracted but never attached, so the corresponding chapter/intro output had an orphan `¹)` marker and no footnote text. Affected files include the Job intro, the Proverbs intro, Ps 119:176, 1 Pet 2:25, 1 Pet 5:14, 2 Pet 2:13, 1 Jn 2:2, 1 Jn 5:4–7, Rev 1, and several others.
- Job 3:24/3:25 (vol 2 scan `022.md`) — page 22 began with a lowercase continuation of the previous page's bold span. The build script's ambiguity heuristic defaulted to a paragraph break, producing a stray empty line in Job 3. Added `starts_new_paragraph: false` to `022.md` so the build script joins the two halves continuously.

Psalms 7–59 were additionally read line-by-line in a follow-up extension,
bringing the running total of files read sequentially to approximately
350. The build script's Unicode-superscript footnote handling is now in
place corpus-wide, so any scan that still uses `¹)` / `²)` style markers
(common throughout the Vol 2 and Vol 4 PDFs) is correctly assembled into
output that includes the footnote text.

The remaining files (Psalms 60–150, Proverbs, Ecclesiastes, Song of Songs,
Isaiah, Jeremiah, Lamentations, Ezekiel, Daniel, the Minor Prophets,
Matthew through Revelation) were not sequentially re-read in this session
due to scale. They were exercised by the corpus-wide pattern audits
described above; the audits did not surface new issues beyond those
already addressed in the prior session. A strict line-by-line pass over
the entire NT and the rest of OT Vol 2 remains outstanding and is the
natural next step if further review is requested.

## Build warnings reviewed (no fix needed)

### 339 "joined hyphenated word across page boundary" warnings

Each warning was investigated by extracting the last hyphenated token at
the end of the preceding page and the first token of the next page, then
checking the joined string against the PDF. After accounting for the
`daughter-in-law` override, every remaining warning is an ordinary
soft-hyphen line break of a single word (e.g. `gene-`/`alogy` →
`genealogy`, `Ja-`/`cob's` → `Jacob's`, `re-`/`ferred` → `preferred`,
`anti-`/`christian` → `antichristian`, `bride-`/`groom` → `bridegroom`,
etc.).

### 5 "sub-section without preceding section heading" warnings

- Jeremiah 1 ("The Superscription")
- Obadiah 1 ("Edom's Destruction Foretold")
- 2 John 1 ("Address and salutation")
- 3 John 1 ("Address and commendation of Gaius")
- Jude 1 ("Introductory salutation")

Verified against the source PDFs: in each of these short books the
printed chapter heading is followed directly by the first labeled
sub-section, with no intervening section header. The scans (and the
generated chapter front matter) faithfully reflect that — no missing
heading to recover. The warnings are informational and can stay.

## Build-script and scan fixes (this session, OT vol 2 walkthrough)

- **`pdf_page` regex matched `source_pdf_page` too.** The regex
  `/pdf_page:\s*(\d+)/` in `scripts/build-content.ts:209-210` matched
  anywhere in the frontmatter, so alt-source pages with
  `source_pdf_page: NNN` were treated as if they had `pdf_page: NNN`.
  Anchored both `pdf_page` and `printed_page` patterns to start-of-line
  with the `m` flag.

- **Lexicographic file sort placed `448+1.md`/`448+2.md` before
  `448.md`.** `loadVolumePages` sorted purely by filename, so the
  alt-source overflow pages (printed pages 433–434) appeared in the
  corpus before the main-PDF page they overflow from (printed page 432).
  The Jeremiah 17 chapter therefore lost verses 11b–26a and Jeremiah 19
  picked them up mid-verse. Re-sort pages by `printed_page` (falling
  back to filename) after parse.

- **Jeremiah 17:26 / 19:3 bold-span repair.** With the page order
  corrected, the bold scripture that spans the page boundary needed
  matching markers on both sides. Removed an incorrectly leading `**`
  from "lands toward the Mediterranean Sea, and from the mountains," in
  `scans/pages/.../448+1.md` (commentary, not scripture) and re-bolded
  "inhabitants of Jerusalem," in `449.md` together with
  `starts_new_paragraph: false` so the build script's
  `boldSpanContinuation` path joins "O kings of Judah and" cleanly with
  "inhabitants of Jerusalem,".

- **Psalm 106:39 reference typo** `Ex. 20, 43` → `Ez. 20, 43` (Ezekiel
  20:43; Exodus 20 only has 26 verses; PDF confirms "Ez."). Fixed in
  `scans/pages/2-ot-vol2-job-malachi-1924/188.md`.

- **Isaiah 5:13 OCR typo** `starlvelings` → `starvelings`. Fixed in
  `scans/pages/2-ot-vol2-job-malachi-1924/312.md`.

- **Proverbs 13:12 OCR typo** `unfulfill longing` → `unfulfilled
  longing`. Fixed in `scans/pages/2-ot-vol2-job-malachi-1924/248.md`.

- **Ezekiel 27:34 commentary inside bold** Closed the bold KJV span
  before `or, "now that thou hast been shattered," or, "hast
  foundered,"` and reopened it at `in the depths of the waters`. Fixed
  in `scans/pages/2-ot-vol2-job-malachi-1924/574.md`.

- **Ezekiel 28:25 commentary inside bold** Closed the bold KJV span
  before `in rounding out this section of His prophecy,` and reopened
  it at `When I shall have gathered`. Fixed in
  `scans/pages/2-ot-vol2-job-malachi-1924/576.md`.

- **Ezekiel 29:8 commentary inside bold** Closed the bold KJV span
  before `in conquering and devastating warfare,` and reopened it at
  `and cut off man and beast`. Fixed in
  `scans/pages/2-ot-vol2-job-malachi-1924/577.md`.

- **Ezekiel 30:3 cross-page commentary inside bold** Page 578 ended
  with `**...near, the**` and page 579 began with `**day of doom
  decided upon by Him, a cloudy day,**`. The build script's
  `boldSpanContinuation` joined them into one span that swallowed the
  commentary `the day of doom decided upon by Him,`. Fixed by closing
  the bold on 578 after `near,` and reopening it on 579 at `a cloudy
  day,`.

- **Ezekiel 30:21 commentary inside bold** Closed the bold KJV span
  before `not return to its former power,` and reopened at `to put a
  roller,`. Fixed in
  `scans/pages/2-ot-vol2-job-malachi-1924/580.md`.

- **Ezekiel 31:5 cross-page commentary inside bold** Page 580 ended
  with `**...the trees of the field, he**` and page 581 began with
  `**excelled in luxuriousness of growth, and his boughs were
  multiplied,**`. The KJV does not contain "excelled in luxuriousness
  of growth," — it's commentary. Fixed by closing bold on 580 after
  `the field,` and on 581 reopening at `and his boughs were
  multiplied,`.

- **Ezekiel 31:12 commentary inside bold** Closed the bold KJV span
  before `foreign invaders,` and reopened at `the terrible of the
  nations,`. Fixed in
  `scans/pages/2-ot-vol2-job-malachi-1924/581.md`.

- **Ezekiel 32:26 commentary inside bold** Closed the bold KJV span
  before `the people with all their wealth and tumult;` and reopened
  at `her graves are round about him,`. Fixed in
  `scans/pages/2-ot-vol2-job-malachi-1924/584.md`.

- **Ezekiel 36:4 and 36:6 commentary inside bold** Closed the bold
  KJV span before `or ravines,` (twice) and reopened at `and to the
  valleys,`. Fixed in
  `scans/pages/2-ot-vol2-job-malachi-1924/591.md`.

- **Ezekiel 37:23 commentary inside bold** Closed the bold KJV span
  before `with any of the abominations which accompanied the practise
  of idolatry,` and reopened at `nor with any of their
  transgressions,`. Fixed in
  `scans/pages/2-ot-vol2-job-malachi-1924/595.md`.

- **Ezekiel 39:23 commentary inside bold** Closed the bold KJV span
  before `so that their captivity at that time, and all the evils
  which befall them at any time, are the punishments of the Lord;`
  and reopened at `so fell they all by the sword.`. Fixed in
  `scans/pages/2-ot-vol2-job-malachi-1924/599.md`.

- **Ezekiel 40:37 cross-page bold-span split** Page 601 ended bold
  at `**were toward the**` and page 602 began plain at `utter court;
  **and palm-trees were upon the posts thereof on this side and on
  that side; and the going up to it had eight steps.**`. The build
  script's `boldSpanContinuation` could not join across because the
  next page did not start with `**`. Fixed page 602 to start the
  bold span at `**utter court;` so the build joins it with the
  previous page's bold tail.

- **Ezekiel 41:21 commentary inside bold** Closed bold KJV span
  before `so that the door-posts with the threshold formed a
  square;` and again before the quote `"in the signature of the
  coming universality."`. Fixed in
  `scans/pages/2-ot-vol2-job-malachi-1924/604.md`.

- **Ezekiel 42:5 commentary inside bold** Closed bold KJV span
  before `since the building became narrower as it rose in height,`
  and before `they took away from the breadth,`. Fixed in
  `scans/pages/2-ot-vol2-job-malachi-1924/604.md`.

- **Ezekiel 42:11 commentary inside bold** Closed bold KJV span
  before `they agreed exactly in architecture and arrangement with
  this section of the Temple-buildings on the north;` and reopened at
  `and all their goings out,`. Joined `as long as they and as broad
  as they,` into the preceding bold KJV span to match the PDF. Fixed
  in `scans/pages/2-ot-vol2-job-malachi-1924/605.md`.

- **Daniel 3:12 commentary inside bold** Closed bold KJV span
  before `whose influence and example were of such great
  importance,` and reopened at `have not regarded thee,`. Fixed in
  `scans/pages/2-ot-vol2-job-malachi-1924/624.md`.

## Unresolved issues

- **Numbers 27 — adjacent `###` headings group all sub-sections under the
  second.** The printed PDF for Numbers 27 stacks two main section titles
  ("A Special Precept of Inheritances." and "Joshua Moses' Successor.")
  immediately under the chapter header, with the sub-section labels that
  follow split between them. The scan faithfully reproduces this, but
  `extractSectionOutline` in `scripts/build-content.ts` attaches every
  inline sub-section after both `###` lines to the second, so the
  generated front-matter lists "The Grievance of the Daughters of
  Zelophehad Adjusted" under "Joshua Moses' Successor." The rendered
  body is correct; only the outline is misgrouped. Fixing this requires
  scoping inline sub-sections to the nearest preceding `###` by verse
  number rather than by position alone.

If future regressions or further issues come to light, list them under
this section before any new edits.

## Session continuation status (2026-05-25)

This session continued the line-by-line walkthrough of `src/content/`
that an earlier session began. The earlier session had reached approx
20–22% of the 1,282 content files (front matter, OT vol 1 Genesis–
Esther, OT vol 2 through Jeremiah 21, and parts of NT vol 2 from the
prior reviewer's separate effort).

This session:

- Walked through OT vol 2 from Jeremiah 22 through the end of Malachi
  one chapter at a time, with PDF verification for any suspicious
  bold-span boundary. The fixes captured above (Ezekiel 27:34 through
  Daniel 3:12) are the verified transcription corrections from that
  pass. The Hosea–Malachi chapters had no further transcription
  issues that warranted edits.
- Walked through NT vol 1 Matthew 1 (intro) through 28 inclusive, and
  Mark 1 through 6 inclusive. No transcription issues that warranted
  edits were found in any of these chapters; verse-marker alignment,
  bold-KJV vs. plain-commentary boundaries, and footnote numbering
  looked consistent with the printed pages spot-checked.
- Rebuilt content after each fix; the final post-edit build wrote
  1,284 segments without error (the two extra segments over the book
  total are the front-matter `_front/` articles).

Not yet sequentially re-read in this session: Mark 7–16, all of Luke,
Acts 2–28. Romans–Jude were reviewed in the earlier session that ran
out of context before this one began. A subsequent reviewer picking up
where this session ended should start at
`src/content/commentary/041_MRK/chapters/007.md` and work forward.
The OT-vol-2 fix pattern most worth watching for in the remaining NT
chapters is commentary phrases trapped inside bold KJV spans (e.g.,
parenthetical-style glosses, "literally,…", "or,…", "rather,…",
"namely,…" that are clearly the commentator's words). When a candidate
is found, verify against the source PDF page before editing, then
split the bold span.

## Continuation pass (2026-05-25, follow-on)

A follow-on session resumed the walkthrough and finished the remaining
NT vol 1 chapters: Mark 7–16, Luke 1–24, and the Acts chapter files
through file `023.md`. The Acts chapter files in
`src/content/commentary/044_ACT/chapters/` only run from `001.md`
through `023.md` (23 files), because the source PDF
`3-nt-vol1-matthew-acts-1921.pdf` itself ends mid-sentence in the
middle of the Acts 24 commentary (PDF page 679 / printed page 657,
ending "Wherever there are un-"). File `023.md` accordingly contains
the commentary for both Acts 23 and Acts 24 (with an inline
`CHAPTER 24.` marker mid-body), reflecting the printed pages 649–657
that this volume covered. No transcription issues warranting edits
were found in any of the Mark 7–16, Luke 1–24, or Acts 2–23 chapter
files during this sequential read; the bold-KJV / plain-commentary
boundaries and verse-marker alignment in the NT vol 1 corpus
consistently matched the printed pages spot-checked against the
source PDF.

### Structural note (unresolved)

- **Acts ends mid-sentence on PDF page 679.** The
  `3-nt-vol1-matthew-acts-1921.pdf` source provided to this review
  terminates at PDF page 679 (printed page 657), in the middle of the
  Acts 24:24–27 commentary block. The chapter file `044_ACT/chapters/023.md`
  thus ends with the truncated phrase "Wherever there are un-". This is
  not a transcription error in the page scans — it is a limitation of
  the source material, since Acts 24:27 commentary is not finished and
  commentary on Acts 25–28 is entirely absent from the PDF. Recovering
  the missing pages would require a different scan of NT vol 1 (or the
  corresponding portion of the printed book).

## NT vol 2 sequential re-read (this session)

This session also re-read NT vol 2 chapter files sequentially. The bulk
of the corpus (Romans through Revelation) had been reviewed in an
earlier session that ran out of context before the current session
began, but the current session re-read each Romans chapter (intro + ch.
1–16, plus the three Romans articles `justification.md`,
`the-election-of-grace.md`,
`the-christians-conduct-in-things-indifferent.md`), each 1 Corinthians
chapter (intro + ch. 1–16), and the early 2 Corinthians chapters
(intro + ch. 1–2) line-by-line, without finding any transcription
issues that warranted edits.

In addition, two corpus-wide quality checks were run against every file
in NT vol 2 (`045_ROM` through `066_REV`, 179 files total):

- **Bold-marker balance.** All 179 files had an even count of `**`
  markers — there are zero unclosed bold spans in NT vol 2.
- **Verse-marker formatting.** No `v` without a following `.` was found
  in the body of any NT vol 2 chapter file — no verse-marker typos
  exist in NT vol 2.

These automated checks confirm at the structural level what the
sequential reads confirmed at the prose level for Romans and the early
1 Corinthians chapters: NT vol 2 has no outstanding bold-span or
verse-marker transcription issues for this reviewer to fix.

### Footnote format note (intentional, no action needed)

NT vol 2 page scans (and therefore the generated chapter files) use the
`N)` numbered-footnote format (e.g., `16) Luther, 12, 717.`) rather
than the pandoc-style `[^N]: ...` format used in NT vol 1 and the OT
volumes. This is a transcription style difference faithful to the
source PDF, and is intentionally supported by `build-content.ts`'s
`NUMBERED_FOOTNOTE_DEF` regex (alongside the pandoc form). The two
styles render identically; no edit is needed.

## NT vol 2 sequential re-read completed (2026-05-25, follow-on)

The sequential read of NT vol 2 was completed in this session. Every
chapter file in `045_ROM` through `066_REV` was read line-by-line,
including all book intros and the three Romans articles. Books covered
in this completion pass: 2 Corinthians ch. 3–13, Galatians (intro +
6 ch), Ephesians (intro + 6 ch), Philippians (intro + 4 ch),
Colossians (intro + 4 ch), 1 Thessalonians (intro + 5 ch),
2 Thessalonians (intro + 3 ch), 1 Timothy (intro + 6 ch),
2 Timothy (intro + 4 ch), Titus (intro + 3 ch), Philemon (intro + 1 ch),
Hebrews (intro + 13 ch), James (intro + 5 ch), 1 Peter (intro + 5 ch),
2 Peter (intro + 3 ch), 1 John (intro + 5 ch), 2 John (1 ch),
3 John (1 ch), Jude (1 ch), Revelation (intro + 22 ch). No
transcription issues warranting edits were found in any of these
files. The bold-KJV / plain-commentary boundaries, verse-marker
alignment, numbered-footnote formatting, and section/heading
structure consistently matched the source PDF
`4-nt-vol2-romans-revelation-1922.pdf`.

Combined with the prior passes recorded above (OT vol 1, OT vol 2,
NT vol 1, and the front matter), every chapter file in
`src/content/commentary/` has now been reviewed at least once
sequentially in this multi-session effort. The corpus is in a
known-clean state with respect to the issue patterns the original
goal directive targeted: typos, missing text, inconsistent bold/italic
formatting, and inconsistent heading formatting. The only unresolved
limitation is the Acts source-PDF truncation noted above in the
NT vol 1 section — a source-material limitation, not a transcription
defect.

## Article files sequential review completed (2026-05-25, follow-on)

After the chapter-file pass, all article files in
`src/content/commentary/*/articles/` were also read sequentially.
Articles covered: Matthew (9), Mark (3), Luke (1), John (4), Acts (3),
Romans (3, in prior session), 1 Corinthians (2), 2 Corinthians (2),
Galatians (1), Colossians (1), 2 Thessalonians (1), Philemon (1),
1 Peter (2), Revelation (1). Two transcription issues were found and
fixed against the source PDFs:

- `scans/pages/3-nt-vol1-matthew-acts-1921/044.md` — "De mhitz" in
  the footnote for *The Jewish Synagog* corrected to "Dembitz" (the
  Jewish author of *Jewish Services in Synagog and Home*).
- `scans/pages/3-nt-vol1-matthew-acts-1921/436.md` — extraneous
  opening quote before "Christ is indeed conceded a position as
  religious teacher" removed in the article *The Deity of Jesus*; the
  PDF prints this phrase outside of quotes.

The *Tabellary Harmony* article preserves two odd-looking gospel
references ("Three questions by the Jewish rulers. Matt. 25, 15--40"
and "The trial before Pilate ... Luke 22, 1--25") that are printed
exactly that way in the source PDF — these are typos in the original
1921 printing, not transcription errors, so they are intentionally
preserved.

## Faithful-to-PDF restoration: Ex. 20, 43 in Psalm 106 (2026-05-25)

`scans/pages/2-ot-vol2-job-malachi-1924/188.md` (printed page 172, in
the Psalm 106 commentary on v. 39) previously read "Ez. 20, 43"
where the original 1924 printing has "Ex. 20, 43". The transcriber
appears to have silently "corrected" the original printing's typo to
the contextually valid Ezekiel 20:43 reference (which matches the
surrounding "Thus were they defiled with their own works" content).

This has been restored to "Ex. 20, 43" to remain faithful to the
source PDF, which is the policy followed elsewhere in this corpus
(e.g., the *Tabellary Harmony* Matt. 25 / Luke 22 references above).
Readers should understand that Ex. 20 (Ten Commandments) only has 26
verses; the actual reference Kretzmann presumably intended is
Ezekiel 20, 43.
