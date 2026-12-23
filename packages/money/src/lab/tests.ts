// The tests that are read, by the names labs print for them. Only a name on this list becomes a value: whatever else a paper says stays on the paper.
// `in`: the units a value can have, each with the least and the most that a living person's report could show. The bounds are wide on purpose. They judge nobody: they catch a figure that stands in the wrong column,
// lost its point or belongs to another unit. Nobody is ever told of them. Written by hand from general knowledge and the names in docs/research/health-reports.md. No code list of others is copied here.
import { fold } from '../text.ts';
import { type Unit, unitOf } from './units.ts';

export interface Test {
  id: string; name: string;
  /** Each is the words of one name, in any order. */
  as: string[][];
  in: { of: Unit['of']; lo: number; hi: number; e: number }[];
  /** Measured in urine, and in nothing else. */
  urine?: true;
  /** Its result may be a word: "Non-reactive". */
  words?: true;
  cells?: true;
  /** One charge for each particle: then mEq/L and mmol/L are the same figure. */
  single?: true;
}
type Line = [id: string, name: string, as: string, units: string, more?: string];
/** Names are parted by "|", units by "|" with their bounds behind. more: u urine, w words, 1 one charge. */
const TABLE: Line[] = [
  // blood count
  ['hb', 'Haemoglobin', 'haemoglobin|hemoglobin|hb|hgb|hamoglobin|hemoglobine|hemoglobina|emoglobina', 'g/dL 1.5 27'],
  ['hct', 'Haematocrit', 'haematocrit|hematocrit|hct|pcv|packed cell volume|hamatokrit|hematocrite|hematocrito|ematocrito', '% 5 80'],
  ['rbc', 'Red cells', 'rbc|rbc count|total rbc count erythrocytes count|red blood cell|red blood cells|red blood cell count|red blood cell rbc count|erythrocytes|erythrocyte count|total rbc count|red cell count|erythrozyten|hematies|hematias|globuli rossi|eritrociti', 'million/ul 0.5 9.5'],
  ['mcv', 'MCV', 'mcv|mean corpuscular volume|mean cell volume|vgm|vcm', 'fL 40 160'],
  ['mch', 'MCH', 'mch|mean corpuscular haemoglobin|mean corpuscular hemoglobin|mean cell haemoglobin|mean cell hemoglobin|tcmh|hcm', 'pg 8 60'],
  ['mchc', 'MCHC', 'mchc|mean corpuscular haemoglobin concentration|mean corpuscular hemoglobin concentration|mean corpuscular hb conc|mean corpuscular haemoglobin conc|mean corpuscular hemoglobin conc|mean cell haemoglobin concentration|mean cell hemoglobin concentration|ccmh|chcm', 'g/dL 20 45|% 20 45'],
  ['rdwcv', 'RDW-CV', 'rdw|rdw cv|red cell distribution width|red cell distribution width cv|red cell distribution width rdw cv|red blood cell distribution width', '% 5 45'],
  ['rdwsd', 'RDW-SD', 'rdw sd|red cell distribution width sd|red cell distribution width rdw sd', 'fL 20 130'],
  ['wbc', 'White cells', 'wbc|wbc count|total leucocytes wbc count|white blood cell|white blood cells|white blood cell count|total leucocyte count|total leukocyte count|tlc|leucocytes|leukocytes|leucocyte count|leukocyte count|total wbc count|total count wbc|total white blood cell count|leukozyten|leucocitos|leucociti|globules blancs|globuli bianchi', '10^3/ul 0.05 600'],
  ['plt', 'Platelets', 'platelets|platelet|platelet count|plt|total platelet count|thrombocytes|thrombocyte count|thrombozyten|plaquettes|plaquetas|piastrine', '10^3/ul 1 3000'],
  ['mpv', 'MPV', 'mpv|mean platelet volume', 'fL 4 20'], ['pdw', 'PDW', 'pdw|platelet distribution width', 'fL 5 35|% 5 60'], ['pct', 'Plateletcrit', 'plateletcrit|pct plateletcrit', '% 0.01 2'],
  ['neut', 'Neutrophils', 'neutrophils|neutrophils dlc|polymorphs dlc|neutrophil|neutrophil count|absolute neutrophil count|absolute neutrophils|anc|neutrophils absolute|segmented neutrophils|polymorphs|neutrophile|neutrofilos|neutrofili|polynucleaires neutrophiles', '% 0 100|10^3/ul 0 500'],
  ['lymph', 'Lymphocytes', 'lymphocytes|lymphocytes dlc|lymphocyte|lymphocyte count|lymphs|absolute lymphocyte count|absolute lymphocytes|lymphocytes absolute|lymphozyten|linfocitos|linfociti', '% 0 100|10^3/ul 0 500'],
  ['mono', 'Monocytes', 'monocytes|monocytes dlc|monocyte|monocyte count|absolute monocyte count|absolute monocytes|monocytes absolute|monozyten|monocitos|monociti', '% 0 100|10^3/ul 0 200'],
  ['eos', 'Eosinophils', 'eosinophils|eosinophils dlc|eosinophil|eosinophil count|absolute eosinophil count|absolute eosinophils|aec|eosinophils absolute|eos|eosinophile|eosinofilos|eosinofili', '% 0 100|10^3/ul 0 200'],
  ['baso', 'Basophils', 'basophils|basophils dlc|basophil|basophil count|absolute basophil count|absolute basophils|basophils absolute|basos|basophile|basofilos|basofili', '% 0 100|10^3/ul 0 100'],
  ['esr', 'ESR', 'esr|erythrocyte sedimentation rate|erythrocyte sedimentation rate esr|esr 1 hour|esr 1st hour|esr westergren|sed rate|sedimentation rate|blutsenkung|vitesse de sedimentation|vs|velocidad de sedimentacion|ves', 'mm/h 0 200'],
  ['retic', 'Reticulocytes', 'reticulocytes|reticulocyte count|retic count', '% 0 60'],
  // sugar
  ['glu.f', 'Glucose, fasting', 'glucose fasting|fasting glucose|fbs|fasting sugar|sugar fasting|fasting blood sugar|blood sugar fasting|glucose fasting fbs|glucose f|fpg|glucose fasting fpg|fasting blood glucose|glucose a jeun|nuchternglukose|glukose nuchtern|glucosa en ayunas|glucosa ayunas|glicemia a digiuno', 'mg/dL 10 1500|mmol/L 0.5 85'],
  ['glu.pp', 'Glucose, after a meal', 'glucose pp|glucose p p|ppbs|glucose post prandial|post prandial glucose|postprandial glucose|glucose postprandial|blood sugar pp|blood sugar post prandial|post prandial blood sugar|sugar pp|glucose post prandial 2 hrs|glucose pp 2 hrs|glucose 2 hrs pp|post prandial glucose 2 hrs', 'mg/dL 10 1500|mmol/L 0.5 85'],
  ['glu.r', 'Glucose, at any time', 'glucose random|random glucose|rbs|random blood sugar|blood sugar random|sugar random|glucose r', 'mg/dL 10 1500|mmol/L 0.5 85'],
  ['glu', 'Glucose', 'glucose|sugar|blood sugar|blood glucose|glukose|glucosa|glicemia|glycemie', 'mg/dL 10 1500|mmol/L 0.5 85'],
  ['a1c', 'HbA1c', 'hba1c|hba1c blood|hba1c whole blood|a1c|glycosylated haemoglobin|glycosylated hemoglobin|glycated haemoglobin|glycated hemoglobin|hemoglobin a1c|haemoglobin a1c|hb a1c|glyco hb|glycosylated hb|hemoglobine glyquee|hemoglobina glicosilada|hemoglobina glucosilada|emoglobina glicata', '% 2.5 22|mmol/mol 5 220'],
  ['eag', 'Average glucose, estimated', 'estimated average glucose|average blood glucose abg|eag|average blood glucose|mean blood glucose|mean plasma glucose|estimated average glucose eag|average glucose|abg estimated', 'mg/dL 20 700|mmol/L 1 40'],
  ['ins.f', 'Insulin, fasting', 'insulin fasting|fasting insulin', 'uIU/mL 0.1 1500|pmol/L 0.5 10000'],
  // fats
  ['chol', 'Cholesterol, total', 'cholesterol|cholesterol total|total cholesterol|cholesterin|gesamtcholesterin|cholesterin gesamt|colesterol|colesterol total|colesterolo|colesterolo totale|cholesterol tc', 'mg/dL 30 1500|mmol/L 0.7 40'],
  ['hdl', 'HDL cholesterol', 'hdl|hdl cholesterol|hdl c|cholesterol hdl|high density lipoprotein|hdl cholesterin|colesterol hdl|colesterolo hdl|hdl cholesterol direct', 'mg/dL 2 200|mmol/L 0.05 5.5'],
  ['ldl', 'LDL cholesterol', 'ldl|ldl cholesterol|ldl c|cholesterol ldl|low density lipoprotein|ldl cholesterin|colesterol ldl|colesterolo ldl|ldl cholesterol direct|ldl cholesterol calculated', 'mg/dL 2 1200|mmol/L 0.05 32'],
  ['vldl', 'VLDL cholesterol', 'vldl|vldl cholesterol|vldl c|cholesterol vldl|very low density lipoprotein|vldl cholesterol calculated', 'mg/dL 1 500|mmol/L 0.02 13'],
  ['nonhdl', 'Non-HDL cholesterol', 'non hdl cholesterol|non hdl|non hdl c|cholesterol non hdl|non hdl cholesterin', 'mg/dL 5 1400|mmol/L 0.1 37'],
  ['trig', 'Triglycerides', 'triglycerides|triglyceride|tg|trigs|triglyzeride|trigliceridos|trigliceridi', 'mg/dL 8 15000|mmol/L 0.08 170'],
  ['r.chol', 'Total to HDL cholesterol', 'cholesterol hdl ratio|total cholesterol hdl ratio|tc hdl cholesterol ratio|tc hdl ratio|chol hdl ratio|total cholesterol hdl cholesterol ratio|chol hdlc ratio|chol hdl c ratio', 'ratio 0.5 40'],
  ['r.ldl', 'LDL to HDL cholesterol', 'ldl hdl ratio|ldl hdl cholesterol ratio|ldl cholesterol hdl cholesterol ratio', 'ratio 0.05 30'],
  ['lpa', 'Lipoprotein(a)', 'lipoprotein a|lp a|lpa|lipoprotein a lp a', 'mg/dL 0.1 600|nmol/L 0.5 1500'], ['apob', 'Apolipoprotein B', 'apolipoprotein b|apo b|apob|apolipoprotein b apo b', 'mg/dL 5 500'], ['apoa', 'Apolipoprotein A1', 'apolipoprotein a1|apo a1|apoa1|apolipoprotein a1 apo a1', 'mg/dL 10 400'],
  // kidneys and salts
  ['creat', 'Creatinine', 'creatinine|kreatinin|creatinina|creatinin', 'mg/dL 0.05 40|umol/L 4 3600'],
  ['urea', 'Urea', 'urea|harnstoff|uree|blood urea', 'mg/dL 2 700|mmol/L 0.3 120'],
  ['bun', 'Urea nitrogen', 'bun|urea nitrogen|blood urea nitrogen|blood urea nitrogen bun|urea nitrogen bun', 'mg/dL 1 330'],
  ['r.bun', 'Urea nitrogen to creatinine', 'bun creatinine ratio|bun sr creatinine ratio', 'ratio 0.5 150'],
  ['uric', 'Uric acid', 'uric acid|harnsaure|acide urique|acido urico', 'mg/dL 0.1 40|umol/L 5 2400'],
  ['egfr', 'eGFR', 'egfr|est glomerular filtration rate egfr|est glomerular filtration rate|estimated gfr|gfr estimated|glomerular filtration rate|estimated glomerular filtration rate|estimated glomerular filtration rate egfr|egfr ckd epi|gfr', 'ml/min/1.73m2 1 200'],
  ['na', 'Sodium', 'sodium|na|natrium|sodio|sodium na', 'mmol/L 90 200', '1'], ['k', 'Potassium', 'potassium|k|kalium|potasio|potassio|potassium k', 'mmol/L 1 12', '1'], ['cl', 'Chloride', 'chloride|cl|chlorid|chlorure|cloruro|chlorides|chloride cl', 'mmol/L 50 170', '1'],
  ['hco3', 'Bicarbonate', 'bicarbonate|hco3|bicarbonate hco3|carbon dioxide|carbon dioxide total|total co2', 'mmol/L 2 60', '1'],
  ['ca', 'Calcium', 'calcium|calcium total|total calcium|ca|kalzium|calcio|calcium ca', 'mg/dL 3 22|mmol/L 0.7 5.5'], ['cai', 'Calcium, ionised', 'calcium ionised|calcium ionized|ionised calcium|ionized calcium', 'mg/dL 1 12|mmol/L 0.3 3'],
  ['phos', 'Phosphorus', 'phosphorus|phosphate|phosphorous|inorganic phosphorus|phosphorus inorganic|phosphat|phosphore', 'mg/dL 0.3 20|mmol/L 0.1 6.5'], ['mg', 'Magnesium', 'magnesium|mg|magnesio|magnesium mg', 'mg/dL 0.3 15|mmol/L 0.1 6'],
  // liver
  ['bil.t', 'Bilirubin, total', 'bilirubin total|total bilirubin|bilirubin|bilirubin gesamt|gesamtbilirubin|bilirubine totale|bilirrubina total|bilirubina totale', 'mg/dL 0.02 60|umol/L 0.3 1030'], ['bil.d', 'Bilirubin, direct', 'bilirubin direct|direct bilirubin|conjugated bilirubin|bilirubin conjugated|bilirubin direct conjugated|bilirubine conjuguee|bilirrubina directa|bilirubina diretta', 'mg/dL 0 40|umol/L 0 700'],
  ['bil.i', 'Bilirubin, indirect', 'bilirubin indirect|indirect bilirubin|unconjugated bilirubin|bilirubin unconjugated|bilirubin indirect unconjugated|bilirubin indirect calculated', 'mg/dL 0 40|umol/L 0 700'],
  ['alt', 'ALT (SGPT)', 'alt|sgpt|alanine aminotransferase|alanine transaminase|alt sgpt|alanine aminotransferase alt|alanine transaminase sgpt|gpt|alat|gpt alat|alanine aminotransferase alt sgpt|tgp|glutamic pyruvic transaminase', 'U/L 1 20000'],
  ['ast', 'AST (SGOT)', 'ast|sgot|aspartate aminotransferase|aspartate transaminase|ast sgot|aspartate aminotransferase ast|aspartate transaminase sgot|got|asat|got asat|aspartate aminotransferase ast sgot|tgo|glutamic oxaloacetic transaminase', 'U/L 1 30000'],
  ['alp', 'Alkaline phosphatase', 'alkaline phosphatase|alk phosphatase|alp|alkaline phosphatase alp|alk phos|alkalische phosphatase|phosphatases alcalines|fosfatasa alcalina|fosfatasi alcalina', 'U/L 3 6000'], ['ggt', 'GGT', 'ggt|gamma glutamyl transferase|gamma gt|ggtp|gamma glutamyl transferase ggt|gamma glutamyl transpeptidase|g g t p|gamma glutamyl transpeptidase ggt', 'U/L 1 8000'],
  ['prot', 'Protein, total', 'protein total|total protein|total proteins|total proteins|proteins total|gesamteiweiss|proteinas totales|proteine totali|gesamtprotein', 'g/dL 1.5 16'], ['alb', 'Albumin', 'albumin|albumine|albumina', 'g/dL 0.5 8'], ['glob', 'Globulin', 'globulin|globulin calculated|globulins', 'g/dL 0.3 13'], ['r.ag', 'Albumin to globulin', 'a g ratio|alb globulin ratio|albumin globulin ratio|ag ratio|albumin globulin a g ratio', 'ratio 0.05 8'],
  ['ldh', 'LDH', 'ldh|lactate dehydrogenase|lactate dehydrogenase ldh', 'U/L 20 20000'], ['amyl', 'Amylase', 'amylase', 'U/L 2 10000'], ['lip', 'Lipase', 'lipase', 'U/L 1 20000'], ['ck', 'CK', 'ck|cpk|creatine kinase|creatine phosphokinase|ck total|cpk total|creatine kinase ck', 'U/L 3 200000'],
  // thyroid and other hormones
  ['tsh', 'TSH', 'tsh|thyroid stimulating hormone|tsh ultrasensitive|thyroid stimulating hormone tsh|thyrotropin|tsh 3rd generation|tsh basal|tsh 3 generation|tsh ultra sensitive', 'uIU/mL 0.001 500'],
  ['t3', 'T3, total', 't3|t3 total|total t3|triiodothyronine|triiodothyronine t3|total triiodothyronine|total triiodothyronine t3|triiodothyronine total|tri iodothyronine|t3 total triiodothyronine', 'ng/dL 5 1000|nmol/L 0.08 16'], ['t4', 'T4, total', 't4|t4 total|total t4|thyroxine|thyroxine t4|total thyroxine|total thyroxine t4|thyroxine total|t4 total thyroxine', 'ug/dL 0.2 40|nmol/L 2 520'],
  ['ft3', 'T3, free', 'free t3|ft3|t3 free|free triiodothyronine|free triiodothyronine ft3|triiodothyronine free|t3 libre', 'pg/mL 0.2 50|pmol/L 0.3 80'], ['ft4', 'T4, free', 'free t4|ft4|t4 free|free thyroxine|free thyroxine ft4|thyroxine free|t4 libre|t4 freies', 'ng/dL 0.05 15|pmol/L 0.6 200'],
  ['prl', 'Prolactin', 'prolactin|prl', 'ng/mL 0.1 20000|uIU/mL 2 400000'], ['cort', 'Cortisol', 'cortisol|cortisol morning', 'ug/dL 0.1 200|nmol/L 3 5500'], ['lh', 'LH', 'lh|luteinizing hormone|luteinising hormone|luteinizing hormone lh', 'mIU/mL 0.01 300'], ['fsh', 'FSH', 'fsh|follicle stimulating hormone|follicle stimulating hormone fsh', 'mIU/mL 0.01 300'], ['testo', 'Testosterone, total', 'testosterone|testosterone total|total testosterone', 'ng/dL 0.5 5000|nmol/L 0.02 175'], ['amh', 'AMH', 'amh|anti mullerian hormone|anti mullerian hormone amh', 'ng/mL 0.001 100|pmol/L 0.01 720'], ['pth', 'PTH', 'pth|parathyroid hormone|parathyroid hormone intact|intact pth|pth intact', 'pg/mL 0.5 6000|pmol/L 0.05 640'],
  // vitamins and iron
  ['vitd', 'Vitamin D', 'vitamin d|25 oh vitamin d|vitamin d 25 hydroxy|25 hydroxy vitamin d|vitamin d total|vitamin d 25 oh|25 hydroxyvitamin d|25 oh vitamin d total|vitamin d total 25 hydroxy|vit d|25 hydroxy vitamin d total|25 oh cholecalciferol|vitamin d3 25 hydroxy|vitamina d|vitamine d|vitamin d 25 oh d', 'ng/mL 0.5 400|nmol/L 1 1000'],
  ['b12', 'Vitamin B12', 'vitamin b12|b12|vitamin b 12|cyanocobalamin|vit b12|cobalamin|vitamin b12 cyanocobalamin|vitamina b12|vitamine b12', 'pg/mL 10 20000|pmol/L 7 15000'], ['fol', 'Folate', 'folate|folic acid|folate folic acid|folsaure', 'ng/mL 0.1 100|nmol/L 0.2 230'],
  ['ferr', 'Ferritin', 'ferritin|ferritine|ferritina', 'ng/mL 0.2 100000'], ['iron', 'Iron', 'iron|eisen|fer|hierro|ferro serique|sideremia', 'ug/dL 2 1500|umol/L 0.3 270'], ['tibc', 'TIBC', 'tibc|total iron binding capacity|iron binding capacity total|total iron binding capacity tibc', 'ug/dL 30 1200|umol/L 5 215'], ['uibc', 'UIBC', 'uibc|unsat iron binding capacity|unsat iron binding capacity uibc|unsaturated iron binding capacity|unsaturated iron binding capacity uibc', 'ug/dL 2 1100|umol/L 0.3 200'],
  ['tsat', 'Transferrin saturation', 'transferrin saturation|iron saturation|saturation transferrin|percent transferrin saturation|transferrin saturation index', '% 0.5 110'], ['trf', 'Transferrin', 'transferrin', 'mg/dL 20 900'],
  // inflammation, clotting, others
  ['crp', 'CRP', 'crp|c reactive protein|c reactive protein crp|c reactive protein quantitative|crp quantitative|proteine c reactive|c reaktives protein|proteina c reactiva|proteina c reattiva|c reactive protein crp quantitative', 'mg/L 0 900'], ['hscrp', 'CRP, high sensitivity', 'hs crp|hscrp|high sensitivity c reactive protein|high sensitivity crp|c reactive protein high sensitivity|high sensitivity c reactive protein hs crp|cardio crp', 'mg/L 0 900'],
  ['rf', 'Rheumatoid factor', 'rheumatoid factor|ra factor|rf|rheumatoid factor ra|rheumatoid factor quantitative', 'IU/mL 0 10000', 'w'], ['aso', 'ASO', 'aso|anti streptolysin o|aso titre|anti streptolysin o aso', 'IU/mL 0 10000', 'w'],
  ['psa', 'PSA, total', 'psa|psa total|total psa|prostate specific antigen|prostate specific antigen total|prostate specific antigen psa|prostate specific antigen total psa', 'ng/mL 0 20000'], ['homo', 'Homocysteine', 'homocysteine|homocystine', 'umol/L 1 500'],
  ['pt', 'Prothrombin time', 'prothrombin time|pt|prothrombin time pt|pt patient|prothrombin time patient', 's 5 200'], ['inr', 'INR', 'inr|international normalized ratio|international normalised ratio|pt inr', 'ratio 0.4 25'], ['aptt', 'APTT', 'aptt|activated partial thromboplastin time|activated partial thromboplastin time aptt', 's 10 300'], ['ddim', 'D-dimer', 'd dimer', 'ng/mL 1 200000'],
  ['ige', 'IgE, total', 'ige|ige total|total ige|immunoglobulin e|immunoglobulin e ige', 'IU/mL 0 100000'],
  // answers in words
  ['hbsag', 'HBsAg', 'hbsag|hbs ag|hepatitis b surface antigen|hepatitis b surface antigen hbsag', '', 'w'], ['hcv', 'Hepatitis C antibodies', 'anti hcv|anti hcv antibodies|hcv antibody|hepatitis c antibody|hcv', '', 'w'], ['hiv', 'HIV 1 and 2', 'hiv|hiv 1 2|hiv i ii antibodies|hiv i ii antibodies 4th gen|hiv 1 2 antibodies 4th gen|hiv 1 2 antibody|hiv i ii|hiv 1 2 antibodies|hiv i and ii|hiv 1 and 2', '', 'w'], ['vdrl', 'VDRL', 'vdrl|rpr|vdrl rpr', '', 'w'], ['dengue', 'Dengue NS1', 'dengue ns1 antigen|dengue ns1|ns1 antigen', '', 'w'], ['malaria', 'Malaria', 'malarial parasite|malaria parasite|malaria antigen|malarial antigen', '', 'w'],
  // urine
  ['u.ph', 'pH, urine', 'ph|reaction ph|ph urine|urine ph', 'ratio 3 11', 'u'], ['u.sg', 'Specific gravity, urine', 'specific gravity|sp gravity|specific gravity urine|urine specific gravity', 'ratio 0.99 1.07', 'u'],
  ['u.pro', 'Protein, urine', 'protein|protein urine|urine protein|proteins|albumin|albumin urine|urine albumin', '', 'uw'], ['u.glu', 'Glucose, urine', 'glucose|sugar|glucose urine|urine glucose|urine sugar', '', 'uw'], ['u.ket', 'Ketones, urine', 'ketones|ketone|ketone bodies|ketones urine|acetone', '', 'uw'], ['u.bil', 'Bilirubin, urine', 'bilirubin|bile pigment|bile pigments|bilirubin urine', '', 'uw'], ['u.bld', 'Blood, urine', 'occult blood|blood occult|haemoglobin|hemoglobin', '', 'uw'], ['u.nit', 'Nitrite, urine', 'nitrite|nitrites|nitrite urine', '', 'uw'], ['u.leu', 'Leucocyte esterase, urine', 'leucocyte esterase|leukocyte esterase|leucocytes|leukocytes', '', 'uw'], ['u.uro', 'Urobilinogen, urine', 'urobilinogen', '', 'uw'],
  ['u.acr', 'Albumin to creatinine, urine', 'albumin creatinine ratio|microalbumin creatinine ratio|acr|urine albumin creatinine ratio|urine acr|albumin creatinine ratio urine|microalbumin creatinine ratio urine|urine microalbumin creatinine ratio', 'mg/g 0 30000', 'u'],
];

/** Words that say how or in what it was measured, and nothing about what it is. "Urine", "free", "total", "direct", "fasting" are never among them. */
const ASIDE = new Set('serum plasma sr edta whole venous sample specimen level levels value estimation estimated? test assay hplc clia eclia cmia elisa elfa fia ria god pod ise ifcc uv kinetic enzymatic photometry spectrophotometry turbidimetry immunoturbidimetry nephelometry colorimetric method automated analyzer calculated? citrate fluoride naf by the of in chemiluminescence chemiluminescent immunoassay microparticle enhanced fluorescence'.split(' ').filter((w) => !w.endsWith('?')));
/** "R.B.C." is RBC, and "S.G.O.T." is SGOT. Two letters stay two: "S. K" is no word. */
const initials = (s: string): string => s.replace(/(?<![\p{L}\p{N}])\p{L}(?: \p{L}(?![\p{L}\p{N}])){2,}/gu, (x) => x.replace(/ /g, ''));
export const wordsOf = (s: string): string[] => initials(fold(s)).split(' ').filter((w, i) => w && !ASIDE.has(w) && !(w === 's' && !i));

export const TESTS: Test[] = TABLE.map(([id, name, as, units, more = '']) => {
  const cells = /\/ul/.test(units);
  return { id, name, as: as.split('|').map(wordsOf), in: units ? units.split('|').map((u) => { const [, unit, lo, hi] = /^(.*) (\S+) (\S+)$/.exec(u)!, is = unitOf(unit, cells); if (!is) throw new Error(`no such unit: ${unit}`); return { of: is.of, e: is.e, lo: +lo, hi: +hi }; }) : [], ...(more.includes('u') ? { urine: true as const } : {}), ...(more.includes('w') ? { words: true as const } : {}), ...(cells ? { cells: true as const } : {}), ...(more.includes('1') ? { single: true as const } : {}) };
});
const BY = new Map(TESTS.map((t) => [t.id, t]));
export const testOf = (id: string): Test | undefined => BY.get(id);

/** Every word of the printed name has to be understood: each belongs to a name of this one test that is there whole. "Non-HDL cholesterol" is not the HDL, and "Cholesterol" with a word nobody knows beside it is nothing. */
export function named(printed: string, urine = false): Test | undefined {
  const words = wordsOf(printed), own = urine || words.includes('urine'), has = new Set(words); if (!words.length || words.length > 14) return undefined;
  // HDL to LDL is another figure than LDL to HDL. The words are the same, so in a ratio they have to stand in the order of the name.
  const inOrder = (a: string[]) => !a.includes('ratio') || a.filter((w) => w !== 'ratio').every((w, i, all) => !i || words.indexOf(all[i - 1]) <= words.indexOf(w));
  const hit = TESTS.filter((t) => { if (!!t.urine !== own) return false; const covered = new Set(own ? ['urine'] : []); for (const a of t.as) if (a.every((w) => has.has(w)) && inOrder(a)) for (const w of a) covered.add(w); return covered.size > (own ? 1 : 0) && words.every((w) => covered.has(w)); });
  // "Cholesterol / HDL" is one figure over another, and neither of them.
  const parts = printed.split('/').map((s) => s.trim()).filter(Boolean); if (parts.length === 2 && !has.has('ratio')) { const [a, b] = parts.map((s) => named(s, urine)); if (a && b && a !== b) return undefined; }
  if (hit.length < 2) return hit[0];
  // "Haemoglobin A1c" holds the name of haemoglobin too, but does not cover it. Two that both cover all of it are told apart by the one that has the whole of it as a name.
  const whole = hit.filter((t) => t.as.some((a) => a.length === words.length && a.every((w) => has.has(w)))); return whole.length === 1 ? whole[0] : undefined;
}
