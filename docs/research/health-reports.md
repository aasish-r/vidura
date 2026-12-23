# Lab reports: how they are laid out, and what we may say about them

23 December 2026 · research for reading a lab report PDF on the device

How sure each fact is: **[D]** in a page or file I opened, linked · **[S]** second-hand source · **[I]** my inference · **[G]** from general knowledge, not checked.

No real person's report was opened on purpose or used. The layouts come from sample files that labs and public bodies publish themselves, with dummy names. No result from them is repeated here; examples written by me say so.

## The short version

1. **The usual row is name, result, unit, range, and sometimes method.** But two of the largest US labs break it: Quest prints the unit *after* the range, Labcorp puts a previous result *between* the result and the unit.
2. **The worst errors are quiet ones.** A lab number, a previous result, a tick on a colour bar or a row of an explanation table can all pass for a value or a range.
3. **"Name, number, unit and range stand together" is the right rule, with one addition:** some honest rows have no range or no unit. They should be shown as "not read", never repaired by guessing.
4. **We need no codes.** Own short ids are enough. LOINC would be allowed, with a notice.
5. **Showing the lab's result beside the lab's range is close to a paper file.** Alarms, explanations of disease and our own limits are what move an app towards being a medical device.

## 1. How lab reports are laid out

### What I could look at

| Lab | Heading words, in printed order | What stands out | Source |
| --- | --- | --- | --- |
| **Dr Lal PathLabs** (IN) | Test Name · Results · Units · Bio. Ref. Interval | Method in brackets on its **own line under the name**. In these samples, results outside the range carry no letter or word in the text | [liver, kidney, lipids](https://cdn1.lalpathlabs.com/live/reports/WM14.pdf), [nine pages with blood count](https://cdn1.lalpathlabs.com/live/reports/WM17SN.pdf), [vitamins](https://cdn1.lalpathlabs.com/live/reports/WM16.pdf) [D] |
| **Apollo** (IN) | Test Name · Result · Unit · Bio. Ref. Interval · Method | Method is the **last column**. A result outside the range is **only bold** | [thyroid sample](https://www.apolloclinic.com/assets/sample-report/THYROID%20PROFILE%20TOTAL%20(T3,%20T4,%20TSH).pdf) [D] |
| **Tata 1mg** (IN) | Test Name · Result · Unit · Bio. Ref. Interval · Method | A "smart report" summary may come before the real report | seen only in search results [S] |
| **Thyrocare** (IN) | Test Name · Technology · Value · Units, then a range | The method stands **between name and value** | seen only in search results [S] |
| **Redcliffe** (IN) | method, value, unit, range | As Thyrocare. The lab's guide speaks of flags H and L and of highlighting | order seen in search results only [S]; [guide](https://redcliffelabs.com/myhealth/lab-test/how-to-read-a-blood-test-complete-guide-to-understanding-your-lab-results) [D] |
| **Metropolis, Agilus (was SRL), Healthians, hospitals** (IN) | "Investigation", "Observed Value", "Unit", "Biological Reference Interval" are common | – | [G] |
| **Labcorp** (US) | Test · Current Result and Flag · Previous Result and Date · Units · Reference Interval | A small number for the performing lab follows the test's name. Flag is a word ("High"); a triangle or square is a drawing | [sample](https://www.labcorp.com/assets/1724) [D] |
| **Quest** (US) | Test Name · In Range · Out Of Range · Reference Range · Lab | The result moves to **another column** when it is outside. Flag "L" follows it. **Unit is printed after the range.** Last column is a lab code | [sample](https://www.questdiagnostics.com/content/dam/corporate/restricted/documents/test-directory/vit-d-db066890v-out-of-range.pdf) [D] |
| **Austrian model report** | Analyse · (no word over the results) · Einheit · Normwerte | "+" stands **before** the number. Decimal *point*, although the language is German | [public health portal](https://www.gesundheit.gv.at/dam/jcr:f497f826-378e-457d-8803-46b47728a0a5/Laborbefund.pdf) [D] |
| **CoviMedical** (DE, home test) | Parameter · Bericht · Wert(e) | The range is two small numbers above a **colour bar**, left of the value. Decimal comma | [sample](https://cdn.shopify.com/s/files/1/0726/3823/4929/files/Musterbefund_Gesunde_Leber_CoviMedical.pdf) [D] |
| **Padua teaching example** (IT) | Analita · Primo risultato · Unità · Intervallo di riferimento · Secondo risultato | A second result stands **after** the range. Limits in words: "minore di", "ideale" | [university slides](https://stem.elearning.unipd.it/mod/resource/view.php?id=403141) [D] |
| **France** | result in the middle, "valeurs de référence" on the right | "Antériorité(s)", the earlier result, as a further column [G] | [Alptis guide](https://www.alptis.org/guide-prevention-sante/savoir-lire-ses-analyses-medicales/) [D] |
| **Spain** | nombre · resultado · unidades · valores de referencia [G] | Asterisk, arrow, letter or bold | [Cardioteca](https://www.cardioteca.com/salud/cifras/10183-como-leer-un-analisis-de-sangre.html) [D] for the marks |
| **UK** | NHS results are usually read in an app or a surgery's print-out. Medichecks shows results in an online account | The NHS App has **no download** of test results | [NHS](https://www.nhs.uk/nhs-app/help/test-results/) [D]; Medichecks [S] |

Eka Care, which reads Indian reports at scale, says the same: the kinds of columns and their order vary, and recognising characters is not even 5% of the work ([Eka](https://eka.care/services/eka-smart-report)) [D].

### Heading words to know

Words in bold were seen in an opened file. The rest are [G].

| Column | English | German | French | Spanish | Italian |
| --- | --- | --- | --- | --- | --- |
| Name | **Test Name**, **Test**, Investigation, Parameter, Analyte | **Analyse**, **Parameter**, Untersuchung | Analyse, Examen | Prueba, Determinación | **Analita**, Esame |
| Result | **Result**, **Results**, **Current Result and Flag**, **In Range**, **Out Of Range**, Value, Observed Value | **Wert(e)**, Ergebnis, Messwert | Résultat | Resultado | **Risultato**, Esito |
| Unit | **Unit**, **Units** | **Einheit** | Unité(s) | Unidades | **Unità**, Unità di misura |
| Range | **Bio. Ref. Interval**, **Reference Interval**, **Reference Range**, Biological Reference Interval, Normal Range | **Normwerte**, **Referenzbereich**, Normbereich | **Valeurs de référence**, Intervalle de référence | **Valores de referencia**, Rango | **Intervallo di riferimento**, **Valori di riferimento** |
| Earlier | **Previous Result and Date** | Vorwert, Vorbefund | Antériorité(s), Résultat antérieur | Resultado anterior | **Primo / Secondo risultato**, Precedente |
| Method | **Method**, Technology, Methodology | Methode | Technique, Méthode | Método | Metodo |

A decimal comma is usual in Germany, France, Spain and Italy [G]. The two German-language samples above disagree, so the **paper** must decide, not the language. "1.234" or "1,234" alone proves nothing: it needs a second number on the page or the row's own range.

### Marks beside a result

- Letters and words: H, L, HH, LL, A, "High", "Low", "Critical", "Abnormal" [G, except "L" and "High" above].
- "+" and "–", bold, colour or an arrow, says the [Austrian health portal](https://www.gesundheit.gv.at/labor/laborbefund/normalwerte.html) [D].
- **An asterisk has at least two meanings.** Often it means "outside the range". On a [Labcorp allergy sample](https://www.labcorp.com/assets/3591) it means the lab developed the test itself [D]. On Indian reports it can mean "not in the scope of accreditation" [G]. Only the paper's own legend settles it.
- Bold, colour, triangles and squares often do **not** arrive in the text pdf.js returns. "No mark found" therefore never means "the lab marked nothing".

### Units as printed

| What it is | Seen in opened files | Also met [G] |
| --- | --- | --- |
| thousands of cells | thou/mm3, x10E3/uL | 10^3/µL, 10*3/uL, K/uL, /cumm, G/L, /nl, Tsd/µl |
| millions of red cells | mill/mm3, x10E6/uL | million/cumm, 10^6/µL, T/L, /pl, Mio/µl |
| platelets, India | thou/mm3 | lakhs/cumm, lakh/µL, 10^5/µL |
| weight in a decilitre | mg/dL, **gm/dL** and g/dL on the **same page**, mg/dl | gm%, g%, mg% |
| thyroid (TSH) | µIU/mL, uIU/ml, mU/L | mIU/L, µU/mL, mIU/mL (wrong by 1,000 if meant as µ) |
| salts | mEq/L, mmol/L, "mmol/ L" with a space | – |
| other | U/L, U/l, mL/min/1.73m2, ng/mL, pg/mL, nmol/L | IU/L, µkat/L |

One lakh is 100,000, so 1 lakh/cumm = 100 × 10^3/µL. There are two different "µ" characters, and a superscript can fall off: "10^3" becomes "103". A lost "µ" in "µg" leaves "g".

### How ranges are printed

- Two ends: "13.0 - 17.0", "84.6-202", with hyphen, long dash, "à", "bis" or "to".
- One end: "<200", ">59", "> or = 30", "Up to 40", "minore di 2.30", "bis 40".
- By sex or age: "M: … F: …", or a small table under the row.
- By steps: "Desirable: <200, Borderline: 200-239". Lal prints risk-group goals in a table of its own; Apollo prints ranges for pregnancy below the row; Quest prints "Deficiency / Insufficiency / Optimal" under vitamin D. **None of these is the row's range.**
- None: "Not Estab." and "Available upon request" (Labcorp), or simply empty (Lal, for ratios).
- Broken: the Austrian model prints one lower end as a zero with a stray point.
- Results can be text too: "<0.10", "G1", "Negative", "Class 0". Keep the "<". "<0.10" is not 0.10.

### Pages, panels, dates, pictures

- **Panels.** A heading names panel and material: "LIVER & KIDNEY PANEL, SERUM". The material can be the only thing that tells blood creatinine from urine creatinine. White-cell shares (%) and counts carry the same names; in the Lal sample the heading "Absolute Leucocyte Count" is the last line of one page and its rows start on the next.
- **Pages.** Patient block and column headings repeat on each page. Labcorp marks a continued panel with "(Cont.)". Pages of one file can carry different "Reported" times (Lal). "Report Status" says **Final** or **Interim**.
- **Dates.** *Collected* is the day that counts for a trend. Also printed: *Received*, *Reported*, *Date Entered*, *Date Created and Stored*, and *Registered* [G]. German: *Entnahme*, *Eingang*, *Befunddatum*. French: *prélevé le*, *édité le*. Spanish: *extracción*, *informe*. Italian: *prelievo*, *referto* (all [G] but *Befunddatum*).
- **Order of day and month.** Lal prints day/month/year, Apollo "08/Jul/2026", Labcorp and Quest month/day/year [D].
- **Pictures and scans.** Phone photos and scans have no text and are not read. Some PDFs draw letters as shapes or carry a broken letter table, so the text is empty or nonsense although it looks perfect [G].

## 2. About 70 common tests

Names and units are from the samples above where they appear there, otherwise [G]. "EU" is mixed: Germany, Austria, France, Spain and Italy often print mg/dL, the UK and the Nordic countries mostly molar units [G].

Every LOINC code was opened on loinc.org. **A code belongs to one kind of unit and material.** Codes marked "Mass/volume" are wrong for a report in mmol/L: glucose in mmol/L is [14749-6](https://loinc.org/14749-6/) Glucose [Moles/volume] in Serum or Plasma.

| Test | Also printed as | India | US | EU and UK | LOINC code and its LOINC name |
| --- | --- | --- | --- | --- | --- |
| Haemoglobin | Hemoglobin, Hb, Hgb, Hämoglobin, Hémoglobine | g/dL, gm/dl | g/dL | g/L, g/dL; mmol/L in some places | [718-7](https://loinc.org/718-7/) Hemoglobin [Mass/volume] in Blood |
| Haematocrit | PCV, Packed Cell Volume, HCT, Hkt | % | % | L/L, % | [4544-3](https://loinc.org/4544-3/) Hematocrit [Volume Fraction] of Blood by Automated count |
| Red cell count | RBC, Erythrocytes, Hématies | mill/mm3, million/cumm | x10E6/uL | 10^12/L, T/L | [789-8](https://loinc.org/789-8/) Erythrocytes [#/volume] in Blood by Automated count |
| MCV | Mean Corpuscular Volume, VGM | fL | fL | fL | [787-2](https://loinc.org/787-2/) MCV [Entitic mean volume] in Red Blood Cells by Automated count |
| MCH | Mean Corpuscular Hb, TCMH | pg | pg | pg | [785-6](https://loinc.org/785-6/) MCH [Entitic mass] by Automated count |
| MCHC | CCMH | g/dL | g/dL | g/L, g/dL | [786-4](https://loinc.org/786-4/) MCHC [Entitic Mass/volume] in Red Blood Cells by Automated count |
| RDW | RDW-CV (RDW-SD is another test, in fL) | % | % | % | [788-0](https://loinc.org/788-0/) Erythrocyte [DistWidth] in Blood by Automated count |
| White cell count | WBC, TLC, Total Leucocyte Count, Leukozyten | /cumm, thou/mm3, 10^3/µL | x10E3/uL | 10^9/L, G/L | [6690-2](https://loinc.org/6690-2/) Leukocytes [#/volume] in Blood by Automated count |
| Platelets | Platelet Count, PLT, Thrombozyten, Plaquettes | lakhs/cumm, thou/mm3 | x10E3/uL | 10^9/L, G/L | [777-3](https://loinc.org/777-3/) Platelets [#/volume] in Blood by Automated count |
| Neutrophils, share | Segmented Neutrophils, Polymorphs | % | % | % | [770-8](https://loinc.org/770-8/) Neutrophils/Leukocytes in Blood by Automated count |
| Neutrophils, count | ANC, Absolute Neutrophil Count | thou/mm3, /cumm | x10E3/uL | 10^9/L | [751-8](https://loinc.org/751-8/) Neutrophils [#/volume] in Blood by Automated count |
| Lymphocytes, share | Lymphs | % | % | % | [736-9](https://loinc.org/736-9/) Lymphocytes/Leukocytes in Blood by Automated count |
| Monocytes, share | Monos | % | % | % | [5905-5](https://loinc.org/5905-5/) Monocytes/Leukocytes in Blood by Automated count |
| Eosinophils, share | Eos | % | % | % | [713-8](https://loinc.org/713-8/) Eosinophils/Leukocytes in Blood by Automated count |
| Basophils, share | Basos | % | % | % | [706-2](https://loinc.org/706-2/) Basophils/Leukocytes in Blood by Automated count |
| ESR | Erythrocyte Sedimentation Rate, BSG, VS, VSG, VES | mm/hr, mm/1st hr | mm/hr | mm/h | [30341-2](https://loinc.org/30341-2/) Erythrocyte [Sedimentation Rate] in Blood |
| Glucose, fasting | FBS, FPG, Fasting Blood Sugar, Nüchternglukose | mg/dL | mg/dL | mmol/L, mg/dL | [1558-6](https://loinc.org/1558-6/) Fasting glucose [Mass/volume] in Serum or Plasma |
| Glucose, after a meal | PPBS, Post Prandial, 2 hr PP | mg/dL | mg/dL | mmol/L, mg/dL | [1521-4](https://loinc.org/1521-4/) Glucose [Mass/volume] in Serum or Plasma --2 hours post meal |
| Glucose, any time | RBS, Random | mg/dL | mg/dL | mmol/L, mg/dL | [2345-7](https://loinc.org/2345-7/) Glucose [Mass/volume] in Serum or Plasma |
| HbA1c | A1c, Glycosylated/Glycated Haemoglobin | % | % | mmol/mol, % | [4548-4](https://loinc.org/4548-4/) Hemoglobin A1c/Hemoglobin.total in Blood |
| Cholesterol, total | TC, Cholesterin, Colesterol | mg/dL | mg/dL | mmol/L, mg/dL | [2093-3](https://loinc.org/2093-3/) Cholesterol [Mass/volume] in Serum or Plasma |
| HDL cholesterol | HDL-C | mg/dL | mg/dL | mmol/L, mg/dL | [2085-9](https://loinc.org/2085-9/) Cholesterol in HDL [Mass/volume] in Serum or Plasma |
| LDL, calculated | LDL-C, LDL Chol Calc | mg/dL | mg/dL | mmol/L, mg/dL | [13457-7](https://loinc.org/13457-7/) Cholesterol in LDL [Mass/volume] in Serum or Plasma by calculation |
| LDL, direct | LDL Direct | mg/dL | mg/dL | mmol/L, mg/dL | [18262-6](https://loinc.org/18262-6/) Cholesterol in LDL [Mass/volume] in Serum or Plasma by Direct assay |
| VLDL, calculated | VLDL-C | mg/dL | mg/dL | mmol/L | [13458-5](https://loinc.org/13458-5/) Cholesterol in VLDL [Mass/volume] in Serum or Plasma by calculation |
| Non-HDL cholesterol | – | mg/dL | mg/dL | mmol/L, mg/dL | [43396-1](https://loinc.org/43396-1/) Cholesterol non HDL [Mass/volume] in Serum or Plasma |
| Triglycerides | TG, Triglyzeride, Trigliceridi | mg/dL | mg/dL | mmol/L, mg/dL | [2571-8](https://loinc.org/2571-8/) Triglyceride [Mass/volume] in Serum or Plasma |
| Apolipoprotein B | ApoB | mg/dL | mg/dL | g/L | [1884-6](https://loinc.org/1884-6/) Apolipoprotein B [Mass/volume] in Serum or Plasma |
| Lipoprotein(a), mass | Lp(a) | mg/dL | mg/dL or nmol/L | nmol/L, mg/dL | [10835-7](https://loinc.org/10835-7/) Lipoprotein a [Mass/volume] in Serum or Plasma |
| Creatinine | S. Creatinine, Kreatinin | mg/dL | mg/dL | µmol/L, mg/dL | [2160-0](https://loinc.org/2160-0/) Creatinine [Mass/volume] in Serum or Plasma |
| eGFR | GFR Estimated | mL/min/1.73m2 | mL/min/1.73 | mL/min/1.73m2 | [98979-8](https://loinc.org/98979-8/) Glomerular filtration rate [Volume Rate/Area] in Serum, Plasma or Blood by Creatinine-based formula (CKD-EPI 2021)/1.73 sq M |
| Urea | Blood Urea, Harnstoff, Urée, Azotemia (IT; may mean either) | mg/dL | rare | mmol/L, mg/dL | [3091-6](https://loinc.org/3091-6/) Urea [Mass/volume] in Serum or Plasma |
| Urea nitrogen | BUN, Urea Nitrogen Blood | mg/dL | mg/dL | rare; mg/dL in Austria | [3094-0](https://loinc.org/3094-0/) Urea nitrogen [Mass/volume] in Serum or Plasma |
| Uric acid | Urate, Harnsäure, Acide urique | mg/dL | mg/dL | µmol/L, mg/dL | [3084-1](https://loinc.org/3084-1/) Urate [Mass/volume] in Serum or Plasma |
| Sodium | Na, Natrium | mEq/L, mmol/L | mmol/L | mmol/L | [2951-2](https://loinc.org/2951-2/) Sodium [Moles/volume] in Serum or Plasma |
| Potassium | K, Kalium | mEq/L, mmol/L | mmol/L | mmol/L | [2823-3](https://loinc.org/2823-3/) Potassium [Moles/volume] in Serum or Plasma |
| Chloride | Cl | mEq/L, mmol/L | mmol/L | mmol/L | [2075-0](https://loinc.org/2075-0/) Chloride [Moles/volume] in Serum or Plasma |
| Calcium, total | Ca | mg/dL | mg/dL | mmol/L | [17861-6](https://loinc.org/17861-6/) Calcium [Mass/volume] in Serum or Plasma |
| Phosphate | Phosphorus, Inorganic Phosphorus | mg/dL | mg/dL | mmol/L | [2777-1](https://loinc.org/2777-1/) Phosphate [Mass/volume] in Serum or Plasma |
| Magnesium | Mg | mg/dL | mg/dL | mmol/L | [19123-9](https://loinc.org/19123-9/) Magnesium [Mass/volume] in Serum or Plasma |
| Bilirubin, total | T. Bil, Bilirubin gesamt | mg/dL | mg/dL | µmol/L, mg/dL | [1975-2](https://loinc.org/1975-2/) Bilirubin.total [Mass/volume] in Serum or Plasma |
| Bilirubin, direct | Conjugated | mg/dL | mg/dL | µmol/L | [1968-7](https://loinc.org/1968-7/) Bilirubin.direct [Mass/volume] in Serum or Plasma |
| Bilirubin, indirect | Unconjugated | mg/dL | mg/dL | µmol/L | [1971-1](https://loinc.org/1971-1/) Bilirubin.indirect [Mass/volume] in Serum or Plasma |
| AST | SGOT, GOT, ASAT | U/L, IU/L | IU/L | U/L | [1920-8](https://loinc.org/1920-8/) Aspartate aminotransferase [Enzymatic activity/volume] in Serum or Plasma |
| ALT | SGPT, GPT, ALAT | U/L, IU/L | IU/L | U/L | [1742-6](https://loinc.org/1742-6/) Alanine aminotransferase [Enzymatic activity/volume] in Serum or Plasma |
| Alkaline phosphatase | ALP, AP, PAL | U/L | IU/L | U/L | [6768-6](https://loinc.org/6768-6/) Alkaline phosphatase [Enzymatic activity/volume] in Serum or Plasma |
| GGT | GGTP, Gamma-GT | U/L | IU/L | U/L | [2324-2](https://loinc.org/2324-2/) Gamma glutamyl transferase [Enzymatic activity/volume] in Serum or Plasma |
| Protein, total | Gesamteiweiß | g/dL | g/dL | g/L, g/dL | [2885-2](https://loinc.org/2885-2/) Protein [Mass/volume] in Serum or Plasma |
| Albumin | – | g/dL | g/dL | g/L | [1751-7](https://loinc.org/1751-7/) Albumin [Mass/volume] in Serum or Plasma |
| Globulin, calculated | – | gm/dL | g/dL | g/L | [10834-0](https://loinc.org/10834-0/) Globulin [Mass/volume] in Serum by calculation |
| TSH | Thyrotropin, TSH Ultrasensitive | µIU/mL, uIU/ml | uIU/mL | mIU/L, mU/L | [3016-3](https://loinc.org/3016-3/) Thyrotropin [Units/volume] in Serum or Plasma |
| T3, total | Tri-iodothyronine | ng/dL, ng/mL | ng/dL | nmol/L | [3053-6](https://loinc.org/3053-6/) Triiodothyronine (T3) [Mass/volume] in Serum or Plasma |
| T4, total | Thyroxine | µg/dL | ug/dL | nmol/L | [3026-2](https://loinc.org/3026-2/) Thyroxine (T4) [Mass/volume] in Serum or Plasma |
| Free T3 | FT3 | pg/mL | pg/mL | pmol/L | [3051-0](https://loinc.org/3051-0/) Triiodothyronine (T3) Free [Mass/volume] in Serum or Plasma |
| Free T4 | FT4 | ng/dL | ng/dL | pmol/L | [3024-7](https://loinc.org/3024-7/) Thyroxine (T4) free [Mass/volume] in Serum or Plasma |
| Vitamin D, 25-hydroxy | 25-OH Vitamin D, Total | ng/mL, nmol/L | ng/mL | nmol/L, ng/mL | [62292-8](https://loinc.org/62292-8/) 25-Hydroxyvitamin D3+25-Hydroxyvitamin D2 [Mass/volume] in Serum or Plasma |
| Vitamin B12 | Cyanocobalamin, Cobalamin | pg/mL | pg/mL | pmol/L, ng/L | [2132-9](https://loinc.org/2132-9/) Cobalamin (Vitamin B12) [Mass/volume] in Serum or Plasma |
| Folate | Folic Acid, Vitamin B9 | ng/mL | ng/mL | nmol/L, µg/L | [2284-8](https://loinc.org/2284-8/) Folate [Mass/volume] in Serum or Plasma |
| Iron | S. Iron, Eisen, Fer | µg/dL | ug/dL | µmol/L, µg/dL | [2498-4](https://loinc.org/2498-4/) Iron [Mass/volume] in Serum or Plasma |
| Iron-binding capacity | TIBC | µg/dL | ug/dL | µmol/L | [2500-7](https://loinc.org/2500-7/) Iron binding capacity [Mass/volume] in Serum or Plasma |
| Iron saturation | Transferrin Saturation, %Sat | % | % | % | [2502-3](https://loinc.org/2502-3/) Iron saturation [Mass Fraction] in Serum or Plasma |
| Ferritin | – | ng/mL | ng/mL | µg/L, ng/ml | [2276-4](https://loinc.org/2276-4/) Ferritin [Mass/volume] in Serum or Plasma |
| CRP | C-Reactive Protein | mg/L, mg/dL | mg/L | mg/L | [1988-5](https://loinc.org/1988-5/) C reactive protein [Mass/volume] in Serum or Plasma |
| hs-CRP | High Sensitivity CRP | mg/L | mg/L | mg/L | [30522-7](https://loinc.org/30522-7/) C reactive protein [Mass/volume] in Serum or Plasma by High sensitivity method |
| Insulin | Fasting Insulin | µIU/mL | uIU/mL | mIU/L, pmol/L | [20448-7](https://loinc.org/20448-7/) Insulin [Units/volume] in Serum or Plasma |
| Troponin T, high sens. | hs-cTnT | ng/L, pg/mL | ng/L | ng/L | [67151-1](https://loinc.org/67151-1/) Troponin T.cardiac [Mass/volume] in Serum or Plasma by High sensitivity method |
| PSA, total | – | ng/mL | ng/mL | µg/L | [2857-1](https://loinc.org/2857-1/) Prostate specific Ag [Mass/volume] in Serum or Plasma |
| Testosterone, total | – | ng/dL | ng/dL | nmol/L | [2986-8](https://loinc.org/2986-8/) Testosterone [Mass/volume] in Serum or Plasma |
| INR | PT-INR | none | none | none | [6301-6](https://loinc.org/6301-6/) INR in Platelet poor plasma by Coagulation assay |
| Urine albumin/creatinine | ACR, UACR | mg/g | mg/g | mg/mmol | [9318-7](https://loinc.org/9318-7/) Albumin/Creatinine [Mass Ratio] in Urine |

This table contains content from LOINC (http://loinc.org). LOINC is copyright © Regenstrief Institute, Inc. and the Logical Observation Identifiers Names and Codes (LOINC) Committee and is available at no cost under the license at http://loinc.org/license. LOINC® is a registered United States trademark of Regenstrief Institute, Inc.

### Conversions that are safe arithmetic

They hold because the molecule's weight is fixed. Multiply the first unit to get the second. **[M]** = [Merck Manuals table](https://www.merckmanuals.com/medical-calculators/SI_Chem_SI-en.htm), **[L]** = [Labcorp table](https://www.labcorp.com/test-menu/resources/si-unit-conversion-table); both opened.

| Test | From | × | To | Source |
| --- | --- | --- | --- | --- |
| Glucose | mg/dL | 0.05551 | mmol/L | M (L: 0.0555) |
| Cholesterol, HDL, LDL | mg/dL | 0.02586 | mmol/L | M (L: 0.0259) |
| Triglycerides | mg/dL | 0.0113 | mmol/L | M, L. Uses an average fat, so a convention |
| Creatinine | mg/dL | 88.4 | µmol/L | M, L |
| **Urea nitrogen (BUN)** | mg/dL | 0.357 | mmol/L | M, L |
| **Urea** (whole molecule) | mg/dL | 0.1665 | mmol/L | [I] from molar mass 60.06, no table opened |
| Bilirubin | mg/dL | 17.104 | µmol/L | M (L: 17.1) |
| Uric acid | mg/dL | 59.5 | µmol/L | M (L: 0.059 to mmol/L) |
| Calcium, total | mg/dL | 0.25 | mmol/L | M, L |
| Phosphate, as phosphorus | mg/dL | 0.323 | mmol/L | M, L |
| Iron, TIBC | µg/dL | 0.179 | µmol/L | M, L |
| 25-hydroxy vitamin D | ng/mL | 2.496 | nmol/L | M. Not the factor for *1,25-dihydroxy* vitamin D |
| Vitamin B12 | pg/mL | 0.738 | pmol/L | L (M: 0.7373) |
| Sodium, potassium, chloride | mEq/L | 1 | mmol/L | L for the first two. Not so for calcium or magnesium |
| Haemoglobin, proteins | g/dL | 10 | g/L | L for proteins; decimal step |
| Haemoglobin | g/dL | 0.6206 | mmol/L | [G]. Per single chain; per whole molecule is a quarter. Do not use without a source |
| HbA1c | % (NGSP) | 10.93 × value − 23.50 | mmol/mol (IFCC) | [NGSP](https://ngsp.org/ifccngsp.asp) |

HbA1c is an agreed **equation between two reference systems**, not a unit change. The way back is 0.09148 × IFCC + 2.152. The same page also shows 0.9148 for an older form in which IFCC results were in per cent; mixing them up is a tenfold error.

**The urea trap.** Urea and BUN are different quantities, both printed in mg/dL, and Lal prints both on one page. BUN weighs only the nitrogen, so urea is about 2.14 × BUN ([I], 60.06 / 28.01). "Blood urea" and "BUN" must never share a line on a chart. In mmol/L the two are the same number.

### Conversions we must not do

| Not this | Why |
| --- | --- |
| Lp(a), mg/dL ↔ nmol/L | The particle differs in size from person to person. The European consensus calls 2 to 2.5 only a "best guess" ([2022 statement](https://pmc.ncbi.nlm.nih.gov/articles/PMC9639807/)) [D] |
| Insulin, µIU/mL → pmol/L | Merck's table uses 6.945; 6.00 is also in use [G]. The unit is one of effect, not weight. µIU/mL = mIU/L is fine |
| Troponin, one lab against another, or I against T | The IFCC group says limits for troponin I cannot be interchanged between assays ([ADLM](https://myadlm.org/science-and-research/scientific-shorts/2015/is-it-possible-to-standardize-cardiac-troponin-i-assays-to-achieve-harmonized-measurement-results)) [D] |
| ApoB from LDL, or LDL from ApoB | Different things: particles against cholesterol [G] |
| LDL calculated ↔ LDL direct, or any LDL we work out | Different methods. A value the lab did not print is ours, not the lab's |
| Average glucose from HbA1c, eGFR from creatinine | Calculations with a medical meaning, not a change of unit |
| TSH, PSA, ferritin, vitamin D, B12 or hormones as "the same" across labs | The unit may match while the assay does not [G]. Show both, each with its own range, and say the lab changed |
| Enzymes, U/L between labs or to µkat/L | The units convert (M), but temperature and method change the number [G] |

**Recommendation:** at first convert nothing. Keep the number and unit as printed. Treat only spelling variants as the same unit (gm/dl = g/dL; thou/mm3 = 10^3/µL; µIU/mL = mIU/L). If a trend later crosses units, convert the number *and* its range, say so, and keep the printed one a tap away.

## 3. LOINC and UCUM

**LOINC** is a public list of codes that name a test exactly: substance, kind of amount, material, method. The [licence](https://loinc.org/license/) [D] says:

- use, copying and distribution are allowed, also commercial, without a fee;
- **a small part may be built into software, mobile apps included**, if the product carries the set notice (the one under the table above). For an online product the notice sits where it is downloaded, or in the terms;
- each code taken must travel with one of LOINC's own names for it, and the fields may not be reworded;
- no part may be used to develop or promote a *different standard* for identifying results;

**UCUM** is a strict way to write units so that machines agree. The [licence, version 1.2, December 2026](https://ucum.org/license) [D] is tighter: free and worldwide but called revocable, no derivative works, no changes, and no different standard. A complete copy needs its notices.

**Recommendation: neither in the first release.**

- Nothing we plan sends results to another system, and a code is only useful there.
- Matching a printed name to a code is itself a judgement. Eka Care calls it their most critical and difficult step, because material and unit must be known first. A wrong code looks more certain than a wrong name.
- Own short ids (`glucose-fasting`, `urea`, `urea-nitrogen`) plus the printed name, unit and material are enough to put like with like. Write them from plain names, do not copy LOINC's list, and do not offer them as a standard.
- An unknown test keeps its printed name and still shows. It needs no id.
- If an export to other health systems is ever wanted, add a small code table then, with the notice.

## 4. What other apps show

| App | What it shows | Good | What frightens or misleads |
| --- | --- | --- | --- |
| **Apple Health** | Results by test, pinned results on top ([Apple](https://support.apple.com/guide/iphone/view-health-records-iph2b3a37ddd/ios)); at a glance whether it is "normal or out of range", and highlights in the summary ([MacRumors, iOS 15](https://www.macrumors.com/guide/ios-15-health-app)) | One test, its history, quick to find | "Out of range" pushed to the front as a highlight |
| **NHS App** | A notice first, then results. A graph only if the test was done **at least twice in three years and has a reference range** ([NHS](https://www.nhs.uk/nhs-app/help/test-results/)) | Honest about gaps: it lists why a result may be missing. A clinician can hold a result back to talk first | Results may appear before anyone has discussed them, and the page says so |
| **Google Health** (Fitbit) | Reads an uploaded report, logs the values, and a coach answers "What do my annual lab results mean?" ([Google](https://support.google.com/fitbit/answer/16998660)) | Upload and done. Says records may be incomplete | A conversation about meaning, held off from diagnosis only by a disclaimer |
| **MyChart** | The result, its **standard range**, the clinician's comment, as soon as it exists ([MyChart](https://www.mychart.org/l/en-us/help/test-results/)); one hospital adds where the result sits and trends ([ESNEFT](https://www.esneft.nhs.uk/mychart/test-results/)) | The clinician's words next to the number | Seen before the doctor calls. Some hospitals print "Critically High" as a badge [S] |
| **Eka Care** (IN) | "Smart report": values taken out, coded, joined into a trend ([Eka](https://eka.care/services/eka-smart-report)) | Joins many labs | Changes all units to one scale, so the paper's number is no longer the one shown |
| **Practo, ABHA apps** | Storing and sharing records | – | [G], not looked at |

What the evidence says:

- **A bare "standard range" makes small deviations look urgent.** In a trial with 1,618 US adults, a second mark ("Many doctors are not concerned until here") lowered the felt urgency for near-normal liver and kidney results, though not generally for platelets, and fewer people wanted to rush to a doctor ([Zikmund-Fisher 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC5891666/)) [D, abstract]. We **cannot** copy that mark: the lab does not print it, so it would be our medical judgement. The lesson we can use: no red, no alarm shape, no "urgent" wording.
- **Waiting alone is part of the harm** ([KFF Health News](https://kffhealthnews.org/news/without-context-or-cushion-do-online-medical-results-make-sense/)) [D].
- **"Normal" is a poor word.** Healthy people sometimes have results outside the range, and the word can mislead ([MedlinePlus](https://medlineplus.gov/lab-tests/how-to-understand-your-lab-results/)) [D]. A range that covers 95 of 100 healthy people leaves out about one in twenty per test. On a panel of 20 tests, one mark is ordinary [I].

## 5. What the rules say

*This is a reading by a builder, not a legal opinion.* In all three places the **intended purpose** decides, and that is read from the store text, the website and the screens together.

| | Outside | Drawn in |
| --- | --- | --- |
| **EU**: MDR 2017/745, explained by [MDCG 2019-11, revision 1, June 2025](https://health.ec.europa.eu/latest-updates/update-mdcg-2019-11-rev1-qualification-and-classification-software-regulation-eu-2017745-and-2025-06-17_en) ([text](https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en)) [D] | Storage, archive, communication, simple search. In its part on lab systems it also puts unit conversion, plotting over time and comparing with limits "set by the user" outside the *in vitro* device definition | Processing, analysing or interpreting medical information for a medical purpose. Threshold alerts "may qualify". Search stops being simple when it serves a medical purpose |
| **UK**: [MHRA guidance on software and apps](https://assets.publishing.service.gov.uk/media/6abf6c8c943e890cb55e5e52/Medical_device_stand-alone_software_including_apps__including_IVDMDs.pdf), v1.10g [D] | Storing or passing on medical data without change; a record that simply replaces a paper file; a digital diary to show a doctor | "Features that enhance the data presented may bring it into the remit." Monitoring a named disease, calculating, interpreting. *Alarms* and *check* are listed as telling words |
| **India**: Medical Devices Rules 2017, with CDSCO's final software guidance of 21 July 2026, as reported by [Nishith Desai](https://www.nishithdesai.com/research-and-articles/hotline/pharma-healthcare-update/from-code-to-compliance-decoding-indias-medical-device-software-guidance-15623) [S] | Software limited to transfer, storage, archive, formatting, communication; general wellness without a medical purpose; lab systems without a medical function of their own | Diagnosis, prevention, monitoring, treatment or relief of a disease. Exclusion goes **by function**, so one added function can change the answer |

**Rule 11 (EU)**, once software *is* a device: information used for decisions on diagnosis or treatment is class IIa, and IIb or III when a wrong decision could do serious harm. So "it only informs" is no shelter.

**What keeps us outside** [I]: we keep the paper, show what it says, find it again, and line up equal things over time. The range is the lab's and is named as the lab's.

**What would push us in** [I]: "this suggests anaemia"; our own target ranges; a warning when a value crosses a limit; a risk score; "watch your diabetes" in the store text; advice to test again or change a medicine.

**The grey spot.** Even sorting results into "outside the lab's range" is a small action on the data. Copying the lab's own mark is safer than making one. If we compare at all, compare only with the range in the same row, in neutral words, and have a lawyer look at that sentence before a public release.

**Health-data duties.** In the EU, health data is a special category: processing is forbidden unless an exception such as *explicit* consent applies ([GDPR art. 9](https://gdpr-info.eu/art-9-gdpr/)). The household exemption ([art. 2](https://gdpr-info.eu/art-2-gdpr/)) covers the person, not plainly the maker of the app. India's [DPDP Act 2023](https://www.meity.gov.in/static/uploads/2024/06/2bf1f0e9f04e6fb4f8fef35e82c42aa5.pdf) likewise leaves out what a person does for personal or domestic purposes, and demands reasonable security safeguards from whoever decides on the processing; it has no special class for health data [G]. Its rules were notified on 14 November 2025 with eighteen months of phasing in ([PIB](https://pib.gov.in/PressReleasePage.aspx?PRID=2190655)). For us: the report is read on the device; what leaves is a locked copy the server cannot open. Treat that locked copy as health data all the same, ask for consent in plain words, and make deletion real.

## 6. "Critical values"

- Labs keep a short list of limits far outside the range. Labcorp calls such results life-threatening, requires immediate notice to the physician's side, and warns that **"abnormal" and "critical" are not the same** ([Labcorp](https://www.labcorp.com/content/dam/labcorp/drupal/811850_DX_TL_Critical(Panic)Values011924_FINAL.pdf)) [D].
- The UK's Royal College of Pathologists says having a system to communicate critical results is an explicit requirement of **ISO 15189:2022**. Its fastest class is within two hours, usually by telephone. It recommends that critical results go to the **clinical team**, and that the team knows before the patient sees them in an app ([RCPath, May 2026](https://www.rcpath.org/asset/BB86B370%2D1545%2D4C5A%2DB5826A2C431934F5/)) [D].
- The standard's clause is 7.4.1.3: when results fall within critical decision limits, the user or another authorised person is notified as soon as relevant, and it is recorded. I saw this only quoted in search results from an accreditation course [S].

**Why it matters here:** the call goes to the doctor who ordered the test. Someone who ordered a check-up alone may be the only reader. Staying silent about the lab's own mark would hide something the lab said.

**What we may safely say:** only that the lab marked it, in the lab's word, and whom to ask. For example:

> *The lab marked this result "critical" on its report. Labs use that word when they want a doctor to see a result soon. Please call the lab or your doctor today.*

Say it only when the word itself was read in that row. Never infer it from the number, and never say the opposite ("nothing critical"), because a coloured square may not reach the text. No push alarm. The last sentence is mild advice, so the owner should decide on it.

## 7. What follows for us

1. **Find columns by their heading words, page by page.** Never by order. Test a paper with the method second, one with the previous result third, and one with the unit after the range.
2. **Know the earlier-result column and leave it out.** "Previous Result", "Vorwert", "Antériorité", "Secondo risultato". Two number columns without clear headings: do not read the row.
3. **A raised small number is not a value.** Labcorp's lab number sits between the name and the result: "Hemoglobin 02 …". Use letter size and height.
4. **Watermarks are text.** Lal's sample stamp arrives as loose letters between rows, and in the extracted text one result ends up on another line than its name. Drop turned or very large letters first; then match by position, not by reading order.
5. **The method line belongs to the row above.** A long name may break over two lines (Labcorp), with the result beside the second.
6. **Explanation tables are not results.** Goals by risk, pregnancy ranges, HbA1c steps and "TSH high / T4 low" grids carry names, units and numbers together. Read only under a results heading, and stop at "Note", "Comment" or "Interpretation".
7. **Ticks on a colour bar are not a range.** On the CoviMedical sample, the two cholesterol ticks are borders between bands: read as "low to high" they would call a low value outside. Such papers are not read.
8. **"Fits" is a test of reading, not of health.** A value far from its range may be true. Check the shape (low end below high end, unit known for this test). Where the value is hundreds of times off, suspect the decimal sign or the unit, and ask the person to look at the paper instead of correcting it.
9. **Likeliest wrong values:** comma or point; a lost "<"; a lost "µ" or superscript; lakhs against thousands; % against absolute count; urea against BUN; urine against blood creatinine; T3 against free T3; one page's date used for another.
10. **Missing stays missing.** No range printed: show the number without one. No unit where the test needs one: not read. "Not Estab." is not a range. Never fill in from our table or from another report.
11. **Marks:** repeat H, L or "High" when read in the row. Read an asterisk only with its legend. Never say "no flags".
12. **Trend:** same test, same material, same unit, by *collected* date. Each point keeps its own lab's range; a change of lab is written on the chart. No "improving" or "worse".
13. **Words:** "the lab's range", never "normal", "good" or "bad". No red and green.
14. **Check that the paper is the person's own** before it is filed: a family often shares one mailbox. An "Interim" report is replaced by its final one, not added to it.
15. **Always show the paper.** One tap from a number to its place on the page, "Not read: 4 rows" said openly, and a wrong reading easy to remove. Text in the PDF is data: a line in it can never become an instruction.

## 8. What I did not verify

- **Most Indian labs.** Only Dr Lal and Apollo samples were opened. Thyrocare, Redcliffe and Tata 1mg layouts come from search results, because the copies online are real people's reports and I did not open them. Redcliffe's own demo file refused the download. Metropolis, Agilus, Healthians and hospital systems are general knowledge. These need papers that testers give us, or invented copies.
- **No real French, Spanish or German clinic report**, and no Medichecks one. "Vorwert" and "Antériorité" as printed headings are general knowledge; searches found no page that proves them.
- **pdf.js itself.** I read the samples with another tool (`pdftotext`). The displaced watermark letters must be seen again in pdf.js.
- **CDSCO's guidance**: the official file would not load. Its content here is a law firm's account; other summaries in the search results worded the exclusions differently.
- **The text of ISO 15189:2022** is not free, and I did not read it. The MDR was read only as quoted in the EU guidance.
- **The harm-mark study**: abstract only. The journal page points to a 2025 correction that I did not read.
- **Units by country** and most synonyms: general knowledge. The LOINC names were checked; that each code fits how a given lab measures was not.
- **Factors** for whole urea and for haemoglobin in mmol/L have no opened source.
- **Whether our exact screens stay outside the rules** anywhere. That needs a lawyer.
