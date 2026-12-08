# Ptaszarnia

Polska aplikacja do nauki rozpoznawania ptaków (zbudowana na bazie szablonu `bird_memory`: katalog ptaków, agent i logika eBird).

## Uruchomienie

Strona statyczna – uruchom dowolny serwer w katalogu, np. `npx serve .`, i otwórz `index.html`. Testy: `node --test tests`. Zdjęcia wymagają internetu. Interfejs jest przeznaczony do orientacji poziomej (w pionie na telefonie pojawia się prośba o obrót).

## Funkcje

- **Zdjęcia** z Wikimedia Commons: do 12 zdjęć gatunku, przewijane (strzałki, gest, klawisze ←/→) z autorem i licencją.
- **Definicja ptaków** (filtr): pora roku, środowisko (wodne – rzeka/jezioro/morze, lądowe – pola/las/miasto), wielkość, główna charakterystyka (drapieżne, buszujące, otwarta woda, brzegowe, latające, naziemne).
- **Drzewo decyzyjne** (opcja): po definicji opisujesz ptaka ze zdjęcia – środowisko, siedlisko, wielkość, charakterystyka, a potem wygląd (kolor, oczy). Każda poprawna odpowiedź zawęża listę kandydatów.
- **Tryb łatwy**: 4 możliwości z tej samej rodziny; **tryb trudny** (przełącznik): wpisujesz nazwę (ignorowane wielkość liter, ogonki; literówka = „Prawie”).
- **Ptaki podstawowe** (np. „Świergotek”) i **rozszerzone** (np. „Świergotek łąkowy”).
- **Listy**: wszystkie, Więckowice i Biebrza (obserwacje eBird z ostatnich 30 dni) oraz filtr po typie ptaka (lęgowe, przelotne i zimujące, rzadkie…).

## eBird

`worker.mjs` to proxy Cloudflare (klucz API nie trafia do przeglądarki). Wdrożenie: `npx wrangler deploy` – worker ma tę samą nazwę (`bird-words-ebird-proxy`) co w poprzednim projekcie, więc korzysta z już ustawionego sekretu `EBIRD_API_KEY` (nowy sekret: `npx wrangler secret put EBIRD_API_KEY`). Następnie wpisz adres Workera w meta `ebird-api` w `index.html`. Ustaw `ALLOWED_ORIGINS` w `wrangler.jsonc`. Lokalizacje są w `worker.mjs`. Bez adresu lub przy błędzie używane są ptaki lęgowe i przelotne.

## Dane i ograniczenia

Katalog (`birds.js`) pochodzi z Wikipedii (CC BY-SA 4.0), patrz szablon `bird_memory`. Cechy w `traits.js` są **przybliżone**: środowisko, siedlisko, wielkość i charakterystyka wynikają z rodziny, a pora roku ze statusu w Polsce; kolor i oczy ustawiono ręcznie tylko dla ok. 50 popularnych gatunków (dla pozostałych krok „kolor/oczy” w drzewie ich nie dopasuje).

## Opisy gatunków

`descriptions.js` (opis po odpowiedzi w quizie) jest wygenerowany jednorazowo przez `scripts/fetch-data.mjs`: wstęp artykułu z Wikipedii (pl, w razie braku en; CC BY-SA 4.0) oraz, jeśli podasz klucz, kody gatunków z eBird (`/product/spplist/PL` + taksonomia) używane do linków i weryfikacji `birds.js`. Uruchomienie: `node scripts/fetch-data.mjs` albo z eBird: ` $env:EBIRD_API_KEY="..."; node scripts/fetch-data.mjs ` (PowerShell). Wygenerowano bez klucza eBird; 8 gatunków (m.in. część trznadli) nie ma opisu, bo Wikipedia używa innej nazwy naukowej.
