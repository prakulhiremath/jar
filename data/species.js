// GROWTH RECORDS HERE ARE UNVERIFIED.
// ph, t, ik and med are plausible ranges written from general knowledge to
// exercise the checks. None was read off a source. In the real build each
// field carries its own evidence tier and a DOI, and inherited values are
// marked as borrowed from a sister taxon. Replace this record by record.
//
// `look` is illustration only: the shape and colours used to draw the cells
// and to tint the page. `can` and `care` are plain-language notes on what the
// species is used for; "Sold today" means a product exists, "In research"
// means it works in studies but is not an established product.
export const SPECIES=[
 {n:'Spirulina',sci:'Limnospira platensis',grp:'blue-green algae',
  line:'A tiny green-blue spring from warm, salty, alkaline lakes.',
  can:[['Protein-rich food','Sold today'],['Natural blue food colour','Sold today'],['Cleaning nutrients from wastewater','In research']],
  care:'it can soak up heavy metals, so food-grade batches need testing.',
  v:{ph:[8.5,10.5],t:[30,38],hab:'alkaline',med:'Zarrouk',ik:150,
     look:{shape:'coil',c:'#2fd3b4',d:'#0c7f74',z:13,band:'#0b5f66'}}},
 {n:'Chlorella',sci:'Chlorella vulgaris',grp:'green algae',
  line:'A simple green ball that grows almost anywhere there is fresh water and light.',
  can:[['Food supplement','Sold today'],['Cleaning nutrients from wastewater','In research'],['Growing on CO₂-rich gas','In research']],
  care:'its tough cell wall has to be cracked before we can digest it well.',
  v:{ph:[6,8],t:[25,30],hab:'fresh',med:'BG-11',ik:120,
     look:{shape:'ball',c:'#6fd94a',d:'#2a6f1d',z:7,band:'#1f6b2c'}}},
 {n:'Haematococcus',sci:'Haematococcus lacustris',grp:'green algae',
  line:'Green when life is easy. Blood red when it is stressed.',
  can:[['Astaxanthin, a red antioxidant','Sold today'],['Pink colour in farmed salmon','Sold today']],
  care:'it grows slowly, and faster microbes easily take over.',
  v:{ph:[6.5,7.5],t:[20,25],hab:'fresh',med:'BG-11',ik:90,
     look:{shape:'ball',c:'#ff5f55',d:'#8f1220',z:11,band:'#9e1b25'}}},
 {n:'Dunaliella',sci:'Dunaliella salina',grp:'green algae',
  line:'Lives in water far saltier than the sea, and paints salt lakes pink and orange.',
  can:[['Beta-carotene, the orange in carrots','Sold today'],['Glycerol','In research']],
  care:'it has no hard cell wall, so rough pumping can burst it.',
  v:{ph:[7,8.5],t:[25,32],hab:'hypersaline',med:'f/2 + Si',ik:200,
     look:{shape:'swim',c:'#ffa23c',d:'#b5520a',z:10,band:'#a3450a'}}},
 {n:'Nannochloropsis',sci:'Nannochloropsis species',grp:'eustigmatophytes',
  line:'A speck only a few thousandths of a millimetre wide, packed with oil.',
  can:[['Omega-3 oil (EPA)','Sold today'],['Food for fish hatcheries','Sold today'],['Oil for biofuel','In research']],
  care:'being so small makes it expensive to filter out of the water.',
  v:{ph:[7.5,8.5],t:[20,26],hab:'marine',med:'f/2 + Si',ik:130,
     look:{shape:'ball',c:'#b6d13a',d:'#5c7010',z:4.5,band:'#4d6412'}}},
 {n:'Chlamydomonas',sci:'Chlamydomonas reinhardtii',grp:'green algae',
  line:'The lab favourite. It swims a breaststroke with two tiny whips.',
  can:[['Hydrogen gas, when starved of sulfur','In research'],['Teaching us how photosynthesis works','In research']],
  care:'oxygen shuts its hydrogen machinery down, which is why yields stay low.',
  v:{ph:[6.5,7.5],t:[22,25],hab:'fresh',med:'BG-11',ik:100,
     look:{shape:'swim',c:'#4fd98a',d:'#176b3f',z:10,band:'#146b45'}}},
 {n:'Botryococcus',sci:'Botryococcus braunii',grp:'green algae',
  line:'Clusters like grapes, and oozes oil between its own cells.',
  can:[['Hydrocarbon oils, close to crude oil','In research']],
  care:'it grows very slowly, which has kept it out of the fuel business.',
  v:{ph:[6.5,8],t:[22,28],hab:'fresh',med:'BG-11',ik:110,
     look:{shape:'bunch',c:'#d8c84a',d:'#6b6212',z:11,band:'#5e5a12'}}},
 {n:'Phaeodactylum',sci:'Phaeodactylum tricornutum',grp:'diatom',
  line:'A golden-brown diatom that changes shape between boat, rod and three-armed star.',
  can:[['Fucoxanthin, a golden pigment','Sold today'],['Omega-3 oil (EPA)','Sold today']],
  care:'it likes cool water, so hot summers are a problem.',
  v:{ph:[7.5,8.5],t:[18,22],hab:'marine',med:'f/2 + Si',ik:110,diatom:true,noSi:true,
     look:{shape:'boat',c:'#e0a44a',d:'#774712',z:12,band:'#6f4516'}}},
 {n:'Porphyridium',sci:'Porphyridium purpureum',grp:'red algae',
  line:'A single red cell wrapped in its own jelly coat.',
  can:[['Glowing pink dye for lab tests','Sold today'],['Skin-care ingredient','Sold today']],
  care:'the jelly makes the water thick and hard to pump or filter.',
  v:{ph:[7,8],t:[20,25],hab:'marine',med:'f/2 + Si',ik:90,
     look:{shape:'slime',c:'#ff5f9e',d:'#861f4b',z:10,band:'#8a1c4a'}}},
 {n:'Nostoc',sci:'Nostoc species',grp:'blue-green algae',
  line:'Living strings of beads. Special cells along the chain pull nitrogen out of the air.',
  can:[['Natural fertiliser for rice fields','Sold today'],['Traditional food in parts of Asia','Sold today']],
  care:'some strains make toxins, so wild ones should not be eaten.',
  v:{ph:[7,8.5],t:[23,28],hab:'fresh',med:'BG-11 (no N)',ik:100,fixesN:true,
     look:{shape:'beads',c:'#43c4a8',d:'#155a50',z:6,band:'#174f4a'}}}];

// The wider world, for the encyclopedia band.
// Counts: Guiry 2024, Journal of Phycology, from AlgaeBase as of 1 Nov 2023.
export const PHYLA=[
 ['Heterokontophyta','Diatoms, brown and golden algae. Most of them are diatoms, with shells of silica.',21052],
 ['Rhodophyta','Red algae. The source of agar and carrageenan.',7276],
 ['Chlorophyta','Green algae, such as Chlorella, Volvox and sea lettuce.',6851],
 ['Charophyta','Freshwater greens, the closest relatives of land plants.',4940],
 ['Cyanobacteria','Blue-green algae. Really bacteria, such as Spirulina and Nostoc.',4669],
 ['Dinoflagellata','Two-tailed swimmers behind red tides and glowing seas.',2956],
 ['Haptophyta','Ocean drifters. Many wear chalk plates.',517]];
