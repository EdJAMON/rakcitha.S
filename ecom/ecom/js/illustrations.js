const ILLUSTRATION_PALETTES = [
  { bg: '#e4f3ef', primary: '#2a9d8f', secondary: '#f4a261', accent: '#e76f51', ink: '#264653', light: '#ffffff' },
  { bg: '#e8eefb', primary: '#5574c9', secondary: '#f2a65a', accent: '#de6b75', ink: '#293b68', light: '#ffffff' },
  { bg: '#f8ebdf', primary: '#d88755', secondary: '#4f9d8f', accent: '#e4bd53', ink: '#594335', light: '#ffffff' },
  { bg: '#f4e8f1', primary: '#af68a4', secondary: '#73a6c2', accent: '#e9a75f', ink: '#573f5d', light: '#ffffff' },
  { bg: '#e9f1dc', primary: '#789b50', secondary: '#e4a449', accent: '#d97867', ink: '#40553b', light: '#ffffff' },
  { bg: '#e1f0f3', primary: '#398da2', secondary: '#e1a553', accent: '#d96b71', ink: '#294c5b', light: '#ffffff' },
  { bg: '#f7e9e4', primary: '#d57763', secondary: '#6e9a86', accent: '#e5b34f', ink: '#59413d', light: '#ffffff' },
  { bg: '#eee9df', primary: '#7d779f', secondary: '#c99557', accent: '#75a69a', ink: '#48465d', light: '#ffffff' }
];

function illustrationKind(product) {
  const category = String(product.category || '').toLowerCase();
  const gender = String(product.gender || '').toLowerCase();
  const text = `${product.subcategory || ''} ${product.title || ''}`.toLowerCase().replace(/[^a-z0-9]+/g, ' ');
  const has = pattern => pattern.test(text);

  if (has(/\bsunglasses?\b|\bsunnies\b/)) return 'sunglasses';
  if (has(/\bsmart ?watches?\b|\bsmartwatch\b/)) return 'smartwatch';
  if (has(/\bearbuds?\b|\bair ?dopes?\b/)) return 'earbuds';
  if (has(/\bheadphones?\b|\bearphones?\b|\bheadsets?\b|\baudio\b/)) return 'headphones';
  if (has(/\bspeakers?\b/)) return 'speaker';
  if (has(/\bpower ?banks?\b/)) return 'powerbank';
  if (has(/\bmixer\b|\bgrinders?\b|\bblenders?\b/)) return 'mixer';
  if (has(/\bpressure cookers?\b/)) return 'pressure-cooker';
  if (has(/\bbulbs?\b|\blight bulbs?\b/)) return 'bulb';
  if (has(/\bflasks?\b|\bthermos\b/)) return 'flask';
  if (has(/\bcricket\b|\bbats?\b/)) return 'cricket-bat';
  if (has(/\bbadminton\b|\bracquets?\b|\brackets?\b/)) return 'badminton';
  if (has(/\bfootball\b|\bsoccer\b/)) return 'football';
  if (has(/\byoga mats?\b/)) return 'yoga-mat';
  if (has(/\bdumbbells?\b|\bweights?\b/)) return 'dumbbell';
  if (has(/\bsarees?\b/)) return 'saree';
  if (has(/\bco ?ord\b|\bcoordinated\b/)) return 'coord';
  if (has(/\bkurta\b|\bkurtas\b|\bethnic wear\b/)) return 'kurta';
  if (has(/\bjeans\b|\bdenim\b|\bpalazzos?\b/)) return 'jeans';
  if (has(/\btrousers?\b|\bcargos?\b|\bjoggers?\b|\bchinos?\b/)) return 'trousers';
  if (has(/\bsneakers?\b|\btrainers?\b/)) return 'sneakers';
  if (has(/\bsandals?\b|\bslides?\b|\bflip flops?\b/)) return 'sandals';
  if (has(/\bhandbags?\b|\btote bags?\b|\bshoulder bags?\b|\bpurses?\b/)) return 'handbag';
  if (has(/\bbackpacks?\b|\bschool bags?\b|\bbags\b/)) return 'backpack';
  if (has(/\bjewellery\b|\bjewelry\b|\bearrings?\b|\bnecklaces?\b/)) return 'jewellery';
  if (has(/\bwatches?\b/)) return 'watch';
  if (has(/\bdresses?\b|\bgowns?\b/)) return 'dress';
  if (has(/\btops?\b|\bblouses?\b/)) return 'top';
  if (has(/\bt ?shirts?\b|\btshirts?\b|\btees\b/)) return 'tshirt';
  if (has(/\bshirts?\b/)) return 'shirt';
  if (has(/\btoys?\b|\bblocks?\b|\bcars\b|\bteddy\b/)) return 'toy';
  if (category === 'mobiles' || has(/\bsmartphones?\b|\bmobile phones?\b/)) return 'mobile';
  if (category === 'laptops' || has(/\blaptops?\b|\bnotebooks?\b/)) return 'laptop';
  if (category === 'books' || has(/\bbooks?\b|\btextbooks?\b/)) return 'book';
  if (category === 'sports' && has(/\bfitness\b/)) return 'dumbbell';
  if (category === 'women' && gender === 'women' && has(/\bfootwear\b/)) return 'sandals';
  if (category === 'men' && has(/\bfootwear\b/)) return 'sneakers';
  if (category === 'kids' && has(/\bfootwear\b/)) return 'sneakers';
  if (category === 'women' && has(/\bbags\b/)) return 'handbag';
  if (category === 'kids' && has(/\bbags\b/)) return 'backpack';
  if (category === 'men' && has(/\bbags\b/)) return 'backpack';
  if (category === 'kids' && has(/\bwear\b/)) return 'tshirt';
  return 'box';
}

function illustrationArt(kind, c) {
  const garmentStroke = `stroke="${c.ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
  const designs = {
    tshirt: `<path d="m75 52 22-12h6l22 12 22 17-13 18-12-8v73H78V79l-12 8-13-18z" fill="${c.primary}" ${garmentStroke}/><path d="m86 45 14 15 14-15" fill="none" ${garmentStroke}/><path d="M88 102h24" stroke="${c.light}" stroke-width="4" opacity=".7"/>`,
    shirt: `<path d="m75 52 22-12h6l22 12 22 17-13 18-12-8v73H78V79l-12 8-13-18z" fill="${c.primary}" ${garmentStroke}/><path d="m86 44 14 16 14-16-5 25-9 10-9-10z" fill="${c.light}" ${garmentStroke}/><path d="M100 60v85m0-60h4m-4 18h4m-4 18h4" stroke="${c.ink}" stroke-width="2.5"/>`,
    jeans: `<path d="M70 45h60l-6 55 10 54h-27l-7-43-7 43H66l10-54z" fill="${c.primary}" ${garmentStroke}/><path d="M100 46v42m-23-21h17m12 0h17m-36 4v26m23-26v26" fill="none" ${garmentStroke}/><path d="M83 47v18m34-18v18" stroke="${c.light}" stroke-width="3" opacity=".75"/>`,
    trousers: `<path d="M70 44h60l-5 58 11 52h-28l-8-44-8 44H64l11-52z" fill="${c.secondary}" ${garmentStroke}/><path d="M100 45v45m-26-26h21m10 0h21" fill="none" ${garmentStroke}/><path d="M81 107h13m12 0h13" stroke="${c.ink}" stroke-width="2"/>`,
    kurta: `<path d="m80 42 17-8h6l17 8 15 18-11 13-9-7 8 88H77l8-88-9 7-11-13z" fill="${c.primary}" ${garmentStroke}/><path d="M94 36v26l6 10 6-10V36m-6 36v78" fill="none" ${garmentStroke}/><circle cx="100" cy="82" r="2" fill="${c.accent}"/><circle cx="100" cy="94" r="2" fill="${c.accent}"/><circle cx="100" cy="106" r="2" fill="${c.accent}"/>`,
    saree: `<path d="M69 48h48l12 28-13 68H75l11-48-23 42-16-12 32-52z" fill="${c.primary}" ${garmentStroke}/><path d="m111 49 33 29-20 65h-25l11-43-27-33z" fill="${c.secondary}" ${garmentStroke}/><path d="m127 76 17 2-20 65h-12z" fill="${c.accent}"/><path d="M78 53h29" stroke="${c.light}" stroke-width="4" opacity=".8"/>`,
    top: `<path d="m79 48 16-9h10l16 9 14 16-12 12-10-8 5 69H82l5-69-10 8-12-12z" fill="${c.accent}" ${garmentStroke}/><path d="M91 42q9 15 18 0m-9 24v54" fill="none" ${garmentStroke}/><path d="M87 116h26" stroke="${c.light}" stroke-width="4" opacity=".7"/>`,
    coord: `<path d="m76 41 18-8h12l18 8 11 15-12 12-9-6v37H86V62l-9 6-12-12z" fill="${c.primary}" ${garmentStroke}/><path d="M83 104h34l8 49h-22l-5-31-5 31H71z" fill="${c.secondary}" ${garmentStroke}/><path d="M90 45q10 12 20 0" fill="none" ${garmentStroke}/>`,
    dress: `<path d="m80 41 16-8h8l16 8 12 16-12 13-9-7 8 25 26 63H55l26-63 8-25-9 7-12-13z" fill="${c.primary}" ${garmentStroke}/><path d="M91 41q9 13 18 0m-13 32h8m-39 60h70" fill="none" ${garmentStroke}/><path d="M77 106h46" stroke="${c.light}" stroke-width="4" opacity=".7"/>`,
    sneakers: `<path d="M49 117q20 2 32-23l17 11q12 8 34 11l17 3q10 2 10 12v13H50q-10 0-10-10v-9q0-8 9-8z" fill="${c.primary}" ${garmentStroke}/><path d="M44 137h115v8H49q-8 0-8-7zm45-31 10 8m5-5 9 8m5-5 9 7" fill="${c.light}" ${garmentStroke}/><path d="M68 126h43" stroke="${c.ink}" stroke-width="3"/>`,
    sandals: `<path d="M78 38q18-8 29 6l12 47q17 24 11 57-3 15-22 12-26-4-34-31-8-27-5-59 2-24 9-32z" fill="${c.secondary}" ${garmentStroke}/><path d="M75 72q22 15 41 5M72 91q19-9 45 8m-43 7q24-9 48 9" fill="none" ${garmentStroke}/><circle cx="98" cy="55" r="7" fill="${c.accent}"/>`,
    watch: `<rect x="83" y="31" width="34" height="138" rx="14" fill="${c.secondary}" ${garmentStroke}/><rect x="62" y="61" width="76" height="78" rx="20" fill="${c.primary}" ${garmentStroke}/><rect x="70" y="69" width="60" height="62" rx="14" fill="${c.ink}"/><circle cx="100" cy="100" r="20" fill="${c.light}"/><path d="M100 85v16l12 8" fill="none" stroke="${c.accent}" stroke-width="4" stroke-linecap="round"/>`,
    smartwatch: `<rect x="83" y="30" width="34" height="140" rx="14" fill="${c.secondary}" ${garmentStroke}/><rect x="59" y="57" width="82" height="86" rx="22" fill="${c.ink}" ${garmentStroke}/><rect x="67" y="65" width="66" height="70" rx="16" fill="${c.primary}"/><circle cx="100" cy="100" r="18" fill="${c.light}"/><path d="M100 87v14l11 6" fill="none" stroke="${c.accent}" stroke-width="4" stroke-linecap="round"/><circle cx="100" cy="124" r="3" fill="${c.light}"/>`,
    handbag: `<path d="M51 79h98l10 74H41z" fill="${c.primary}" ${garmentStroke}/><path d="M72 81V66a28 28 0 0 1 56 0v15" fill="none" ${garmentStroke}/><path d="M59 96h82v47H59z" fill="${c.secondary}" opacity=".72"/><circle cx="100" cy="119" r="7" fill="${c.accent}"/>`,
    backpack: `<path d="M66 70q0-29 34-29t34 29l13 78q1 10-10 10H63q-11 0-10-10z" fill="${c.primary}" ${garmentStroke}/><path d="M78 72q0-19 22-19t22 19M60 88h80M69 101h62v39H69z" fill="none" ${garmentStroke}/><path d="M88 103h24v20H88z" fill="${c.secondary}" ${garmentStroke}/><path d="M61 87q-13 4-13 25v29m91-54q13 4 13 25v29" fill="none" ${garmentStroke}/>`,
    sunglasses: `<path d="M48 79h43q10 0 12 12l3 22q2 18-15 18H69q-14 0-18-15l-7-25q-3-12 4-12zm104 0h-43q-10 0-12 12l-3 22q-2 18 15 18h22q14 0 18-15l7-25q3-12-4-12z" fill="${c.primary}" ${garmentStroke}/><path d="M99 91q-1-8-4-10m10 10q1-8 4-10" fill="none" ${garmentStroke}/><path d="M55 89h34m22 0h34" stroke="${c.light}" stroke-width="4" opacity=".7"/>`,
    jewellery: `<path d="M57 53q43 83 86 0" fill="none" stroke="${c.primary}" stroke-width="7" stroke-linecap="round"/><circle cx="100" cy="130" r="17" fill="${c.accent}" ${garmentStroke}/><path d="m100 117 5 9 10 2-7 7 2 10-10-5-9 5 2-10-7-7 10-2z" fill="${c.light}"/><circle cx="72" cy="91" r="5" fill="${c.secondary}"/><circle cx="128" cy="91" r="5" fill="${c.secondary}"/>`,
    toy: `<circle cx="100" cy="93" r="43" fill="${c.secondary}" ${garmentStroke}/><circle cx="66" cy="58" r="20" fill="${c.secondary}" ${garmentStroke}/><circle cx="134" cy="58" r="20" fill="${c.secondary}" ${garmentStroke}/><circle cx="86" cy="88" r="5" fill="${c.ink}"/><circle cx="114" cy="88" r="5" fill="${c.ink}"/><ellipse cx="100" cy="104" rx="13" ry="9" fill="${c.accent}"/><path d="M84 118q16 13 32 0m-50 37q-8-22 9-31m50 0q17 9 9 31" fill="none" stroke="${c.primary}" stroke-width="12" stroke-linecap="round"/>`,
    mobile: `<rect x="61" y="26" width="78" height="148" rx="14" fill="${c.ink}" ${garmentStroke}/><rect x="68" y="39" width="64" height="120" rx="7" fill="${c.primary}"/><circle cx="100" cy="166" r="4" fill="${c.light}"/><rect x="88" y="31" width="24" height="3" rx="2" fill="${c.light}"/><circle cx="122" cy="48" r="4" fill="${c.accent}"/><path d="M77 132q22-30 45-3" fill="none" stroke="${c.light}" stroke-width="5" opacity=".75"/>`,
    laptop: `<path d="M50 43q0-9 10-9h80q10 0 10 9v87H50z" fill="${c.ink}" ${garmentStroke}/><rect x="59" y="44" width="82" height="72" rx="4" fill="${c.primary}"/><path d="m37 132h126l12 17q2 5-6 5H31q-8 0-6-5z" fill="${c.secondary}" ${garmentStroke}/><path d="M77 143h46" stroke="${c.ink}" stroke-width="3" stroke-linecap="round"/><path d="M69 102h62" stroke="${c.light}" stroke-width="4" opacity=".7"/>`,
    earbuds: `<rect x="54" y="112" width="92" height="48" rx="20" fill="${c.primary}" ${garmentStroke}/><path d="M67 111V76q0-17 16-17t16 17v24q0 12-12 12h-2V84q0-7-6-7t-6 7v26m41 1V76q0-17 16-17t16 17v24q0 12-12 12h-2V84q0-7-6-7t-6 7v26" fill="${c.light}" ${garmentStroke}/><path d="M92 137h16" stroke="${c.accent}" stroke-width="4" stroke-linecap="round"/>`,
    headphones: `<path d="M54 104V91a46 46 0 0 1 92 0v13" fill="none" stroke="${c.ink}" stroke-width="12" stroke-linecap="round"/><rect x="42" y="95" width="31" height="62" rx="14" fill="${c.primary}" ${garmentStroke}/><rect x="127" y="95" width="31" height="62" rx="14" fill="${c.primary}" ${garmentStroke}/><rect x="50" y="107" width="15" height="38" rx="7" fill="${c.secondary}"/><rect x="135" y="107" width="15" height="38" rx="7" fill="${c.secondary}"/>`,
    speaker: `<rect x="61" y="37" width="78" height="128" rx="18" fill="${c.primary}" ${garmentStroke}/><circle cx="100" cy="83" r="25" fill="${c.ink}"/><circle cx="100" cy="83" r="14" fill="${c.secondary}"/><circle cx="100" cy="83" r="5" fill="${c.light}"/><circle cx="100" cy="132" r="16" fill="${c.ink}"/><circle cx="100" cy="132" r="8" fill="${c.accent}"/><circle cx="100" cy="51" r="3" fill="${c.light}"/>`,
    powerbank: `<rect x="42" y="70" width="116" height="64" rx="20" fill="${c.primary}" ${garmentStroke}/><rect x="53" y="80" width="94" height="44" rx="13" fill="${c.ink}"/><rect x="82" y="87" width="36" height="6" rx="3" fill="${c.light}"/><circle cx="69" cy="104" r="4" fill="${c.accent}"/><circle cx="83" cy="104" r="4" fill="${c.secondary}"/><circle cx="97" cy="104" r="4" fill="${c.primary}"/><path d="M119 103h17" stroke="${c.light}" stroke-width="4" stroke-linecap="round"/>`,
    mixer: `<path d="M63 101h74l8 46q1 8-8 8H63q-9 0-8-8z" fill="${c.primary}" ${garmentStroke}/><path d="M72 100 78 48h44l7 52z" fill="${c.light}" ${garmentStroke}/><path d="M78 48h44l-5-12H83z" fill="${c.secondary}" ${garmentStroke}/><path d="M82 61h30" stroke="${c.primary}" stroke-width="4"/><circle cx="100" cy="127" r="10" fill="${c.accent}"/><path d="m100 121 4 6-4 6-4-6z" fill="${c.light}"/>`,
    'pressure-cooker': `<path d="M59 82h82l-5 60q-1 12-13 12H77q-12 0-13-12z" fill="${c.secondary}" ${garmentStroke}/><path d="M52 77h96v12H52zM79 67h42v10H79z" fill="${c.ink}" ${garmentStroke}/><path d="M88 62q0-14 12-14t12 14" fill="none" ${garmentStroke}/><path d="M47 98H59m82 0h12" stroke="${c.ink}" stroke-width="9" stroke-linecap="round"/><path d="M78 104h44" stroke="${c.light}" stroke-width="4" opacity=".8"/>`,
    bulb: `<path d="M73 87a27 27 0 1 1 54 0q0 16-13 29-5 5-5 13H91q0-8-5-13Q73 103 73 87z" fill="${c.secondary}" ${garmentStroke}/><path d="M91 129h18v18H91zM89 147h22v8H89zM92 137h16" fill="none" ${garmentStroke}/><path d="m91 87 9 10 9-10m-9 10v17" fill="none" stroke="${c.accent}" stroke-width="4" stroke-linecap="round"/>`,
    flask: `<path d="M83 42h34v20l13 17v65q0 12-12 12H82q-12 0-12-12V79l13-17z" fill="${c.primary}" ${garmentStroke}/><path d="M83 42h34v17H83z" fill="${c.secondary}" ${garmentStroke}/><path d="M82 91h36m-36 9h36" stroke="${c.light}" stroke-width="4" opacity=".8"/><path d="M87 34h26v8H87z" fill="${c.ink}" ${garmentStroke}/>`,
    book: `<path d="M44 52q30-12 56 4v101q-26-16-56-4z" fill="${c.primary}" ${garmentStroke}/><path d="M156 52q-30-12-56 4v101q26-16 56-4z" fill="${c.secondary}" ${garmentStroke}/><path d="M100 56v101m-44-85q17-4 32 3m-32 13q17-4 32 3m44-19q-17-4-32 3m32 13q-17-4-32 3" fill="none" stroke="${c.light}" stroke-width="3"/><path d="M80 43h40" stroke="${c.accent}" stroke-width="5" stroke-linecap="round"/>`,
    'cricket-bat': `<path d="M91 37q9-9 18 0l6 57 16 47q4 12-8 16l-16 5q-12 3-16-9L80 106l6-61q1-5 5-8z" fill="${c.secondary}" ${garmentStroke}/><path d="m88 45 24-5m-20 17 24-5m-16 75 20-7" fill="none" stroke="${c.ink}" stroke-width="3"/><circle cx="53" cy="133" r="17" fill="${c.accent}" ${garmentStroke}/><path d="M45 130q9-7 17 1" fill="none" stroke="${c.light}" stroke-width="3"/>`,
    badminton: `<ellipse cx="91" cy="78" rx="38" ry="49" fill="none" stroke="${c.primary}" stroke-width="8"/><path d="m116 116 38 40" stroke="${c.ink}" stroke-width="10" stroke-linecap="round"/><path d="m66 48 49 60m-35-79 32 94M54 65l73 27M52 83l76-15M66 108l56-48" fill="none" stroke="${c.secondary}" stroke-width="2"/><path d="m45 42 14-11 17 5-12 13z" fill="${c.accent}" ${garmentStroke}/><path d="M53 30v-9m4 8 4-9m4 10 8-7" stroke="${c.light}" stroke-width="3"/>`,
    football: `<circle cx="100" cy="100" r="59" fill="${c.primary}" ${garmentStroke}/><path d="m100 67 21 15-8 25H87l-8-25z" fill="${c.light}" ${garmentStroke}/><path d="m100 67-1-25m22 40 26-9M113 107l16 27M87 107l-17 27M79 82 53 73m76 61 19 10m-77-10-19 10" fill="none" ${garmentStroke}/><path d="m100 42 16 5 10 17-5 18m-42 0-5-18 10-17" fill="none" stroke="${c.light}" stroke-width="3"/>`,
    'yoga-mat': `<path d="M74 48h48v94H74z" fill="${c.primary}" ${garmentStroke}/><ellipse cx="98" cy="142" rx="24" ry="14" fill="${c.secondary}" ${garmentStroke}/><ellipse cx="98" cy="142" rx="11" ry="6" fill="${c.light}"/><path d="M82 58h31m-31 12h31m-31 12h31m-31 12h31m-31 12h31" stroke="${c.light}" stroke-width="3" opacity=".7"/><path d="M122 56q25 0 25 24v62" fill="none" stroke="${c.accent}" stroke-width="6" stroke-linecap="round"/>`,
    dumbbell: `<path d="M62 88v24m76-24v24M48 77v46m18-56v66m68-66v66m18-46v46" fill="none" stroke="${c.primary}" stroke-width="11" stroke-linecap="round"/><path d="M68 100h64" stroke="${c.ink}" stroke-width="12" stroke-linecap="round"/><path d="M46 81v38m108-38v38" stroke="${c.secondary}" stroke-width="5" stroke-linecap="round"/>`,
    heels: `<path d="M47 125q24 2 43-21l12-16 20 9q13 6 22 17l19 11q9 5 5 16H52q-10 0-10-8v-4q0-5 5-4z" fill="${c.primary}" ${garmentStroke}/><path d="m115 97 14 4 9 20-8 20h-8l5-20-10-7m-39 16h31" fill="none" ${garmentStroke}/><path d="M50 142h105" stroke="${c.light}" stroke-width="4"/>`,
    jhumka: `<path d="M78 42q22-18 44 0v19q-22 18-44 0z" fill="${c.secondary}" ${garmentStroke}/><path d="M88 61q12 11 24 0v24q20 13 14 37-6 28-26 28t-26-28q-6-24 14-37z" fill="${c.primary}" ${garmentStroke}/><circle cx="100" cy="111" r="13" fill="${c.accent}"/><path d="M85 93h30m-26 39 11 9 11-9" fill="none" stroke="${c.light}" stroke-width="4" stroke-linecap="round"/>`,
    blocks: `<rect x="46" y="95" width="55" height="55" rx="8" fill="${c.primary}" ${garmentStroke}/><rect x="101" y="95" width="55" height="55" rx="8" fill="${c.accent}" ${garmentStroke}/><rect x="74" y="40" width="55" height="55" rx="8" fill="${c.secondary}" ${garmentStroke}/><circle cx="73" cy="119" r="8" fill="${c.light}"/><circle cx="129" cy="119" r="8" fill="${c.light}"/><path d="M91 59h20m-10-10v20" stroke="${c.light}" stroke-width="7" stroke-linecap="round"/>`,
    box: `<path d="m45 70 55-29 55 29-55 30z" fill="${c.secondary}" ${garmentStroke}/><path d="m45 70 55 30v62l-55-31z" fill="${c.primary}" ${garmentStroke}/><path d="m100 100 55-30v61l-55 31z" fill="${c.accent}" ${garmentStroke}/><path d="m77 53 55 30m-32 17v63" stroke="${c.light}" stroke-width="5" opacity=".75"/>`
  };
  return designs[kind] || designs.box;
}

function getIllustration(product = {}) {
  product = product || {};
  const id = String(product.id || product.title || 'product');
  let hash = 2166136261;
  for (let index = 0; index < id.length; index += 1) {
    hash ^= id.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const palette = ILLUSTRATION_PALETTES[(hash >>> 0) % ILLUSTRATION_PALETTES.length];
  const gradientId = `product-gradient-${(hash >>> 0).toString(36)}`;
  const kind = illustrationKind(product);
  return `<svg class="product-illustration" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false"><defs><linearGradient id="${gradientId}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${palette.bg}"/><stop offset="1" stop-color="${palette.light}"/></linearGradient></defs><rect width="200" height="200" fill="url(#${gradientId})"/><circle cx="31" cy="43" r="23" fill="${palette.primary}" opacity=".09"/><circle cx="167" cy="152" r="32" fill="${palette.accent}" opacity=".1"/><circle cx="154" cy="39" r="10" fill="${palette.secondary}" opacity=".16"/><g transform="translate(15 15) scale(.85)">${illustrationArt(kind, palette)}</g></svg>`;
}

// Department page artwork and filter choices are kept together for easy removal.
const DEPARTMENT_PAGE_DATA = {
  Men: {
    key: 'men',
    title: "Men's Fashion",
    subtitle: 'Trending styles from Rs 299',
    categories: [
      ['T-shirts', 'T-shirts'], ['Shirts', 'Shirts'], ['Jeans', 'Jeans'],
      ['Trousers', 'Trousers and Cargos'], ['Ethnic Wear', 'Ethnic Wear'],
      ['Footwear', 'Footwear'], ['Watches', 'Watches'], ['Bags', 'Bags']
    ],
    collections: [
      ['Street Style', 'T-shirts', ['tshirt', 'jeans', 'sunglasses']],
      ['Office Ready', 'Shirts', ['shirt', 'watch', 'trousers']],
      ['Gym and Sports', 'Footwear', ['sneakers', 'tshirt', 'watch']],
      ['Festive Kurtas', 'Ethnic Wear', ['kurta', 'watch', 'sunglasses']]
    ]
  },
  Women: {
    key: 'women',
    title: "Women's Fashion",
    subtitle: 'Ethnic and western wear from Rs 349',
    categories: [
      ['Kurtas', 'Kurtas and Kurta Sets'], ['Sarees', 'Sarees'], ['Tops', 'Tops and Tees'],
      ['Jeans and Palazzos', 'Jeans and Palazzos'], ['Co-ord Sets', 'Co-ord Sets'],
      ['Footwear', 'Footwear'], ['Handbags', 'Handbags'], ['Jewellery', 'Jewellery']
    ],
    collections: [
      ['Daily Kurtis', 'Kurtas and Kurta Sets', ['kurta', 'handbag', 'jewellery']],
      ['Party Wear', 'Sarees', ['saree', 'heels', 'jhumka']],
      ['Casual Co-ords', 'Co-ord Sets', ['coord', 'handbag', 'sneakers']],
      ['Wedding and Festive', 'Sarees', ['saree', 'jhumka', 'heels']]
    ]
  },
  Kids: {
    key: 'kids',
    title: "Kids' Corner",
    subtitle: 'Fun styles for little ones from Rs 199',
    categories: [
      ['Boys Wear', 'Boys Wear'], ['Girls Wear', 'Girls Wear'], ['School Bags', 'School Bags'],
      ['Footwear', 'Footwear'], ['Toys', 'Toys']
    ],
    collections: [
      ['School Days', 'School Bags', ['backpack', 'shirt', 'sneakers']],
      ['Party Time', 'Girls Wear', ['dress', 'jhumka', 'sneakers']],
      ['Cool Sneakers', 'Footwear', ['sneakers', 'tshirt', 'backpack']],
      ['Toy Land', 'Toys', ['toy', 'blocks', 'tshirt']]
    ]
  }
};

const DEPARTMENT_TILE_COLORS = ['#d9edff', '#fde2e8', '#e4f2dc', '#fff0d4', '#eee4ff', '#d9f3f0', '#ffe4d7', '#e4e9ff'];
const DEPARTMENT_ART_PALETTES = {
  men: { bg: '#d9edff', primary: '#347fc4', secondary: '#f0a94b', accent: '#e86d66', ink: '#18334e', light: '#ffffff' },
  women: { bg: '#ffe2eb', primary: '#d94f83', secondary: '#8f61bc', accent: '#f2a15b', ink: '#54364d', light: '#ffffff' },
  kids: { bg: '#fff0bd', primary: '#f28c38', secondary: '#53a8d1', accent: '#e85d60', ink: '#344861', light: '#ffffff' }
};
const departmentPhotoRequests = new Map();

function useDepartmentHeroPhoto(hero, art, department) {
  if (location.protocol === 'file:') return;
  const photoPath = `images/banner-${department}.jpg`;
  if (!departmentPhotoRequests.has(department)) {
    const request = fetch(photoPath, { cache: 'no-store' })
      .then(response => response.ok ? response.blob() : null)
      .then(blob => blob ? URL.createObjectURL(blob) : null)
      .catch(() => null); // Keep the inline SVG visible when an optional photo is unavailable.
    departmentPhotoRequests.set(department, request);
  }
  departmentPhotoRequests.get(department).then(photoUrl => {
    if (!photoUrl || !hero.isConnected) return;
    const photo = new Image();
    photo.onload = () => {
      hero.style.backgroundImage = `linear-gradient(110deg,rgba(14,24,42,.35),rgba(14,24,42,.12)),url("${photoUrl}")`;
      hero.style.backgroundPosition = 'center';
      hero.style.backgroundSize = 'cover';
      art.hidden = true;
    };
    photo.src = photoUrl;
  });
}

function categoryIcon(name, department) {
  const category = DEPARTMENT_PAGE_DATA[department] ? department.toLowerCase() : 'men';
  const iconKind = illustrationKind({ category: department || 'Men', gender: department || 'Men', title: name, subcategory: name });
  const palette = DEPARTMENT_ART_PALETTES[category];
  return `<svg class="department-category-icon" viewBox="0 0 200 200" aria-hidden="true" focusable="false"><g transform="translate(15 15) scale(.85)">${illustrationArt(iconKind, palette)}</g></svg>`;
}

function departmentArtItems(items, palette) {
  return items.map(([kind, x, y, scale, color]) => {
    const itemPalette = { ...palette, ...(color ? { primary: color } : {}) };
    return `<g transform="translate(${x} ${y}) scale(${scale})">${illustrationArt(kind, itemPalette)}</g>`;
  }).join('');
}

function departmentHeroArt(department) {
  const palette = DEPARTMENT_ART_PALETTES[department];
  const art = {
    men: [['tshirt', 0, 35, .9, '#347fc4'], ['jeans', 105, 12, .9, '#5275ba'], ['sneakers', 230, 69, .88, '#f0a94b'], ['watch', 365, 4, .74, '#299b91'], ['sunglasses', 450, 82, .78, '#18334e']],
    women: [['kurta', 0, 22, .9, '#d94f83'], ['saree', 110, 22, .88, '#8f61bc'], ['handbag', 242, 69, .82, '#f2a15b'], ['heels', 355, 79, .84, '#d94f83'], ['jhumka', 470, 24, .76, '#8f61bc']],
    kids: [['tshirt', 0, 35, .88, '#f28c38'], ['toy', 108, 24, .86, '#d49b4c'], ['blocks', 228, 49, .85, '#53a8d1'], ['backpack', 352, 19, .82, '#e85d60'], ['sneakers', 466, 77, .77, '#53a8d1']]
  }[department];
  return `<svg class="department-hero-art" viewBox="0 0 640 250" aria-hidden="true" focusable="false"><circle cx="318" cy="128" r="112" fill="#fff" opacity=".12"/><circle cx="500" cy="62" r="34" fill="#fff" opacity=".1"/><path d="M24 201q95-44 188-5t190-2 209 1" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="4 12" opacity=".35"/>${departmentArtItems(art, palette)}</svg>`;
}

function menHeroArt() { return departmentHeroArt('men'); }
function womenHeroArt() { return departmentHeroArt('women'); }
function kidsHeroArt() { return departmentHeroArt('kids'); }

function collectionScene(title, department, kinds) {
  const palette = DEPARTMENT_ART_PALETTES[department];
  const itemColors = department === 'men'
    ? ['#347fc4', '#f0a94b', '#e86d66']
    : department === 'women' ? ['#d94f83', '#8f61bc', '#f2a15b'] : ['#f28c38', '#53a8d1', '#e85d60'];
  const items = kinds.map((kind, index) => [kind, index * 112 - 5, -12 + (index % 2) * 8, .78, itemColors[index % itemColors.length]]);
  const marks = title.length % 2
    ? '<circle cx="342" cy="34" r="15" fill="#fff" opacity=".48"/><path d="m320 115 10-18 10 18z" fill="#fff" opacity=".44"/>'
    : '<path d="m324 28 7 15 16 2-12 11 3 16-14-8-14 8 3-16-12-11 16-2z" fill="#fff" opacity=".5"/><circle cx="341" cy="124" r="9" fill="#fff" opacity=".45"/>';
  return `<svg class="collection-art" viewBox="0 0 360 150" aria-hidden="true" focusable="false"><circle cx="280" cy="83" r="67" fill="#fff" opacity=".3"/>${marks}${departmentArtItems(items, palette)}</svg>`;
}

function renderDepartmentPage(category) {
  const container = document.getElementById('departmentShowcase');
  if (!container) return;
  const page = DEPARTMENT_PAGE_DATA[category];
  document.body.classList.remove('page-men', 'page-women', 'page-kids');
  if (!page) {
    container.hidden = true;
    container.innerHTML = '';
    return;
  }
  document.body.classList.add(`page-${page.key}`);
  const heroArt = page.key === 'men' ? menHeroArt() : page.key === 'women' ? womenHeroArt() : kidsHeroArt();
  const categoryTiles = page.categories.map(([label, subcategory], index) =>
    `<button class="department-category-tile" type="button" data-subcategory="${subcategory}" style="--tile-color:${DEPARTMENT_TILE_COLORS[index % DEPARTMENT_TILE_COLORS.length]}" aria-label="Shop ${label}"><span class="department-category-circle">${categoryIcon(label, category)}</span><span>${label}</span></button>`
  ).join('');
  const priceTiles = [
    ['Under Rs 299', '298'], ['Under Rs 499', '498'], ['Under Rs 999', '998'], ['Under Rs 1,999', '1998']
  ].map(([label, max], index) =>
    `<button class="department-price-card price-tone-${index + 1}" type="button" data-page-price-max="${max}"><span>${label}</span><small>Shop the edit <b aria-hidden="true">→</b></small></button>`
  ).join('');
  const collections = page.collections.map(([title, subcategory, kinds], index) =>
    `<button class="department-collection-card collection-tone-${index + 1}" type="button" data-subcategory="${subcategory}" aria-label="Explore ${title}"><span class="department-collection-art">${collectionScene(title, page.key, kinds)}</span><span class="department-collection-copy"><strong>${title}</strong><small>Explore this edit <b aria-hidden="true">→</b></small></span></button>`
  ).join('');
  container.innerHTML = `
    <section class="department-hero">
      <div class="department-hero-copy"><p class="department-kicker">THE ${page.key.toUpperCase()} EDIT</p><h1>${page.title}</h1><p>${page.subtitle}</p></div>
      ${heroArt}
    </section>
    <section class="department-module">
      <div class="department-section-heading"><p class="eyebrow">Find your favourites</p><h2>Shop by category</h2></div>
      <div class="department-category-rail">${categoryTiles}</div>
    </section>
    <section class="department-module department-price-module">
      <div class="department-section-heading"><p class="eyebrow">Good finds, great prices</p><h2>Shop by price</h2></div>
      <div class="department-price-grid">${priceTiles}</div>
    </section>
    <section id="departmentCollections" class="department-module department-collections-module">
      <div class="department-section-heading"><p class="eyebrow">A little inspiration</p><h2>Style collections</h2></div>
      <div class="department-collection-grid">${collections}</div>
    </section>`;
  container.hidden = false;
  useDepartmentHeroPhoto(container.querySelector('.department-hero'), container.querySelector('.department-hero-art'), page.key);
}
