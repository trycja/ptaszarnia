// Przybliżone cechy ptaków do definicji i drzewa decyzyjnego.
// Środowisko, siedlisko, wielkość i charakterystyka pochodzą z rodziny; pora roku ze statusu w Polsce.
// Wygląd (kolory, oczy) jest uzupełniony ręcznie tylko dla popularnych gatunków.
const SIZES = ["mała", "średnia", "duża", "bardzo duża"];
const SIZE_HINTS = ["do 15 cm", "15–35 cm", "35–70 cm", "ponad 70 cm"];
const SEASONS = ["wiosna", "lato", "jesień", "zima"];
const HABITATS = {
  wodne: ["rzeka", "jezioro", "morze"],
  lądowe: ["pola", "las", "miasto"]
};
const GROUPS = ["drapieżne", "buszujące", "otwarta woda", "brzegowe", "latające", "naziemne"];
const COLORS = ["czarny", "biały", "szary", "brązowy", "rdzawy", "żółty", "zielony", "niebieski", "czerwony"];
const EYES = ["ciemne", "żółte", "czerwone", "pomarańczowe"];

// rodzina: [środowisko (w/l), siedliska, wielkość 0–3, grupa]
const familyTraits = {
  Anatidae: ["w", ["jezioro", "rzeka", "morze"], 2, "otwarta woda"],
  Phasianidae: ["l", ["las", "pola"], 1, "naziemne"],
  Phoenicopteridae: ["w", ["jezioro"], 3, "brzegowe"],
  Podicipedidae: ["w", ["jezioro"], 1, "otwarta woda"],
  Otididae: ["l", ["pola"], 3, "naziemne"],
  Cuculidae: ["l", ["las"], 1, "buszujące"],
  Pteroclidae: ["l", ["pola"], 1, "naziemne"],
  Columbidae: ["l", ["miasto", "las", "pola"], 1, "naziemne"],
  Gruidae: ["l", ["pola", "jezioro"], 3, "brzegowe"],
  Rallidae: ["w", ["jezioro", "rzeka"], 1, "brzegowe"],
  Burhinidae: ["l", ["pola"], 1, "brzegowe"],
  Recurvirostridae: ["w", ["jezioro"], 1, "brzegowe"],
  Haematopodidae: ["w", ["morze"], 1, "brzegowe"],
  Charadriidae: ["w", ["jezioro", "morze", "pola"], 1, "brzegowe"],
  Scolopacidae: ["w", ["jezioro", "rzeka", "morze"], 1, "brzegowe"],
  Glareolidae: ["l", ["pola"], 1, "latające"],
  Stercorariidae: ["w", ["morze"], 2, "latające"],
  Alcidae: ["w", ["morze"], 1, "otwarta woda"],
  Laridae: ["w", ["morze", "jezioro", "rzeka", "miasto"], 2, "latające"],
  Gaviidae: ["w", ["morze", "jezioro"], 2, "otwarta woda"],
  Hydrobatidae: ["w", ["morze"], 0, "latające"],
  Procellariidae: ["w", ["morze"], 2, "latające"],
  Ciconiidae: ["l", ["pola", "miasto"], 3, "brzegowe"],
  Sulidae: ["w", ["morze"], 3, "latające"],
  Phalacrocoracidae: ["w", ["jezioro", "rzeka", "morze"], 2, "otwarta woda"],
  Threskiornithidae: ["w", ["jezioro"], 2, "brzegowe"],
  Pelecanidae: ["w", ["jezioro"], 3, "otwarta woda"],
  Ardeidae: ["w", ["jezioro", "rzeka"], 2, "brzegowe"],
  Caprimulgidae: ["l", ["las"], 1, "latające"],
  Apodidae: ["l", ["miasto"], 1, "latające"],
  Tytonidae: ["l", ["miasto", "pola"], 2, "drapieżne"],
  Strigidae: ["l", ["las"], 2, "drapieżne"],
  Pandionidae: ["w", ["jezioro", "rzeka"], 2, "drapieżne"],
  Accipitridae: ["l", ["las", "pola"], 2, "drapieżne"],
  Upupidae: ["l", ["pola"], 1, "naziemne"],
  Coraciidae: ["l", ["las"], 1, "latające"],
  Meropidae: ["l", ["pola"], 1, "latające"],
  Alcedinidae: ["w", ["rzeka"], 0, "brzegowe"],
  Picidae: ["l", ["las"], 1, "buszujące"],
  Falconidae: ["l", ["pola"], 1, "drapieżne"],
  Vireonidae: ["l", ["las"], 0, "buszujące"],
  Oriolidae: ["l", ["las"], 1, "buszujące"],
  Laniidae: ["l", ["pola"], 1, "drapieżne"],
  Corvidae: ["l", ["las", "miasto", "pola"], 2, "naziemne"],
  Remizidae: ["l", ["jezioro"], 0, "buszujące"],
  Paridae: ["l", ["las", "miasto"], 0, "buszujące"],
  Panuridae: ["l", ["jezioro"], 0, "buszujące"],
  Alaudidae: ["l", ["pola"], 0, "naziemne"],
  Acrocephalidae: ["l", ["jezioro", "rzeka"], 0, "buszujące"],
  Locustellidae: ["l", ["jezioro", "pola"], 0, "buszujące"],
  Hirundinidae: ["l", ["miasto", "pola", "jezioro"], 0, "latające"],
  Aegithalidae: ["l", ["las"], 0, "buszujące"],
  Cettiidae: ["l", ["las"], 0, "buszujące"],
  Phylloscopidae: ["l", ["las"], 0, "buszujące"],
  Sylviidae: ["l", ["las", "pola"], 0, "buszujące"],
  Bombycillidae: ["l", ["las"], 1, "buszujące"],
  Regulidae: ["l", ["las"], 0, "buszujące"],
  Tichodromidae: ["l", ["las"], 0, "buszujące"],
  Sittidae: ["l", ["las"], 0, "buszujące"],
  Certhiidae: ["l", ["las"], 0, "buszujące"],
  Troglodytidae: ["l", ["las"], 0, "buszujące"],
  Sturnidae: ["l", ["miasto", "pola"], 1, "naziemne"],
  Cinclidae: ["w", ["rzeka"], 1, "brzegowe"],
  Turdidae: ["l", ["las", "miasto"], 1, "buszujące"],
  Muscicapidae: ["l", ["las", "miasto"], 0, "buszujące"],
  Prunellidae: ["l", ["las", "miasto"], 0, "buszujące"],
  Passeridae: ["l", ["miasto", "pola"], 0, "buszujące"],
  Motacillidae: ["l", ["pola", "rzeka"], 0, "naziemne"],
  Fringillidae: ["l", ["las", "miasto"], 0, "buszujące"],
  Calcariidae: ["l", ["pola"], 0, "naziemne"],
  Emberizidae: ["l", ["pola", "jezioro"], 0, "buszujące"],
  Passerellidae: ["l", ["pola"], 0, "buszujące"]
};

// Poprawki wielkości względem domyślnej dla rodziny, według początku polskiej nazwy.
const sizeRules = [
  [/^(Łabędź|Gęś|Orzeł|Bielik|Sęp|Orłosęp|Pelikan|Żuraw|Bocian|Kondor|Drop|Hubara|Flaming)/, 3],
  [/^(Cyraneczka|Płaskonos|Rożeniec|Krakwa|Świstun|Cyranka|Sterniczka|Hełmiatka|Uhla)/, 1],
  [/^(Kruk|Czapla|Gągoł|Bernikla|Edredon|Perkoz )/, 2],
  [/^(Sójka|Sroka|Kawka|Gawron|Wrona|Kuropatwa|Gołąb|Grzywacz)/, 1]
];

// Wygląd popularnych gatunków: [kolory, oczy]
const appearance = {
  "Krzyżówka": [["brązowy", "zielony", "szary"], ["ciemne"]],
  "Łabędź niemy": [["biały"], ["ciemne"]],
  "Łyska": [["czarny", "biały"], ["czerwone"]],
  "Kokoszka": [["czarny", "czerwony"], ["czerwone"]],
  "Czapla siwa": [["szary", "biały"], ["żółte"]],
  "Bocian biały": [["biały", "czarny", "czerwony"], ["ciemne"]],
  "Bocian czarny": [["czarny", "biały", "czerwony"], ["ciemne"]],
  "Kormoran": [["czarny"], ["ciemne"]],
  "Perkoz dwuczuby": [["brązowy", "biały", "rdzawy"], ["czerwone"]],
  "Mewa śmieszka": [["biały", "szary", "czarny"], ["ciemne"]],
  "Czajka": [["czarny", "biały", "zielony"], ["ciemne"]],
  "Żuraw": [["szary", "czarny", "czerwony"], ["pomarańczowe"]],
  "Myszołów": [["brązowy", "biały"], ["żółte"]],
  "Bielik": [["brązowy", "biały", "żółty"], ["żółte"]],
  "Puszczyk": [["brązowy", "szary"], ["ciemne"]],
  "Kukułka": [["szary", "biały"], ["żółte"]],
  "Jerzyk": [["czarny", "brązowy"], ["ciemne"]],
  "Zimorodek": [["niebieski", "rdzawy"], ["ciemne"]],
  "Dudek": [["rdzawy", "czarny", "biały"], ["ciemne"]],
  "Dzięcioł duży": [["czarny", "biały", "czerwony"], ["ciemne"]],
  "Dzięcioł zielony": [["zielony", "czerwony"], ["ciemne"]],
  "Wilga": [["żółty", "czarny"], ["czerwone"]],
  "Sójka": [["brązowy", "niebieski", "biały"], ["ciemne"]],
  "Sroka": [["czarny", "biały", "niebieski"], ["ciemne"]],
  "Kruk": [["czarny"], ["ciemne"]],
  "Gawron": [["czarny"], ["ciemne"]],
  "Kawka": [["czarny", "szary"], ["żółte"]],
  "Modraszka": [["niebieski", "żółty", "biały"], ["ciemne"]],
  "Bogatka": [["żółty", "czarny", "zielony", "biały"], ["ciemne"]],
  "Raniuszek": [["biały", "czarny", "rdzawy"], ["ciemne"]],
  "Skowronek": [["brązowy"], ["ciemne"]],
  "Dymówka": [["niebieski", "biały", "rdzawy"], ["ciemne"]],
  "Oknówka": [["niebieski", "biały"], ["ciemne"]],
  "Kowalik": [["szary", "rdzawy", "biały"], ["ciemne"]],
  "Strzyżyk": [["brązowy"], ["ciemne"]],
  "Szpak": [["czarny", "zielony"], ["ciemne"]],
  "Kos": [["czarny", "żółty"], ["ciemne"]],
  "Kwiczoł": [["szary", "brązowy", "rdzawy"], ["ciemne"]],
  "Rudzik": [["brązowy", "rdzawy", "szary"], ["ciemne"]],
  "Kopciuszek": [["czarny", "szary", "rdzawy"], ["ciemne"]],
  "Wróbel": [["brązowy", "szary"], ["ciemne"]],
  "Mazurek": [["brązowy", "szary", "biały"], ["ciemne"]],
  "Pliszka siwa": [["szary", "biały", "czarny"], ["ciemne"]],
  "Pliszka żółta": [["żółty", "zielony"], ["ciemne"]],
  "Świergotek drzewny": [["brązowy", "żółty"], ["ciemne"]],
  "Świergotek łąkowy": [["brązowy", "zielony"], ["ciemne"]],
  "Zięba": [["rdzawy", "niebieski", "szary"], ["ciemne"]],
  "Gil": [["czerwony", "czarny", "szary"], ["ciemne"]],
  "Dzwoniec": [["zielony", "żółty"], ["ciemne"]],
  "Szczygieł": [["czerwony", "żółty", "czarny", "biały"], ["ciemne"]],
  "Trznadel": [["żółty", "brązowy"], ["ciemne"]],
  "Potrzos": [["brązowy", "czarny", "biały"], ["ciemne"]]
};

{
  const traits = { SIZES, SIZE_HINTS, SEASONS, HABITATS, GROUPS, COLORS, EYES, familyTraits, sizeRules, appearance };
  if (typeof module !== "undefined") module.exports = traits;
  else self.Traits = traits;
}
