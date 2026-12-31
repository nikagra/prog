# Próg

Osobista pamięć, w której dostęp do rzeczy istnieje, dopóki ktoś z niego korzysta. Projekt zakończył się na etapie 1; wynik jest w `docs/PLAN.md`. Etapów 2–4 nie zaczynaj bez wyraźnej prośby Mikity.

Zanim zaczniesz, przeczytaj:

- `docs/PLAN.md`: stan, wynik PoC i decyzje
- `docs/SPEC.md`: pięć praw, model, zaufanie, obraz świata i etapy

Gdy zmiana posuwa projekt naprzód, zaktualizuj `docs/PLAN.md` w tym samym PR.

## Polecenia

- Zależności testów: `python3 -m venv .venv && .venv/bin/pip install -r requirements-dev.txt`
- Testy praw: `.venv/bin/python -m pytest reference -q`
- Zgodność danych z drugą implementacją: `node reference/check.mjs`
- Odtworzenie danych: `.venv/bin/python data/generate.py`
- Klient, w folderze `client/`: `npm install`, a do testów e2e raz `npx playwright install chromium-headless-shell webkit`
  - `npm run dev`: serwer deweloperski na porcie 5183. Porty 5173 i 5174 zajmuje Shiori
  - `npm test`: typy oraz testy stanów i układu
  - `npm run e2e -- --trace off`: testy w przeglądarce na porcie 5184 i zrzuty w `client/test-results/shots/`
  - `npm run build && npm run preview -- --host`: podgląd w sieci domowej, na porcie 5183
  - Parametry adresu: `?day=60` dzień na start, `?n=200` sztuczny tłum, `?fps` pomiar klatek

## Zasady, których nie wolno złamać

- Prawa ze SPEC mają pierwszeństwo przed wygodą. Gdy funkcja się z nimi kłóci, zatrzymaj się i zapytaj.
- Nie osłabiaj ani nie usuwaj testu prawa, żeby przeszedł. Jeśli test jest błędny, najpierw to uzasadnij.
- Kryptografia tylko z biblioteki `cryptography`, w kształcie z `reference/prog_core.py`. Żadnych własnych konstrukcji.
- Logika nie czyta zegara. Czas przesuwa `tick()` albo `wake(data)`.
- Pęk kluczy nigdy nie trafia do repozytorium, logów, kopii zapasowej ani odpowiedzi HTTP.
- Nazwy gości i rzeczy nie pojawiają się w logach ani jawnie w żadnym pliku.
- Każda zmiana stanu to jeden atomowy zapis pęku kluczy. Nie rozdzielaj jej na dwa miejsca.
- Import kopiuje pliki. Nie usuwaj, nie przenoś i nie zmieniaj oryginałów.
- W repozytorium są tylko zmyślone dane z `data/`. Prawdziwe zdjęcia i dokumenty zostają poza nim.

## Jak pracować

- Rób jeden etap ze SPEC naraz i nie wyprzedzaj następnego. Pomysłów z `docs/POMYSLY.md` nie realizuj bez prośby.
- To PoC. Gdy etap pokaże, że pomysł nie działa, powiedz to wprost, zamiast dokładać funkcje.
- Zanim dodasz zależność, powiedz po co. Klient: TypeScript z Vite i czystym WebGL2, testy w Vitest i Playwright w rozmiarach iPhone'a i laptopa.
- Etap kończy się dowodem: wynikiem testów, a dla obrazu także zrzutami ekranu, które sam oceniasz względem tabeli „Obraz świata”.
- Zanim ruszy następny etap, Mikita sprawdza bieżący na iPhonie i laptopie. Jego uwagi mają pierwszeństwo.
- Interfejs po polsku, identyfikatory w kodzie po angielsku.

## Gałęzie, commity i przegląd

Te same zasady co w Shiori:

- Pracuj na gałęzi i otwieraj PR do `main`. Wyjątkiem jest krok 0 z planu. Nie scalaj bez zgody Mikity i nie przepisuj wypchniętych commitów.
- Przed scaleniem zrób przegląd na laptopie: `/code-review-ad`, a jeśli nie ma go w tym folderze, `/code-review`. Sprawdź każde znalezisko w kodzie, napraw prawdziwe, a przy odrzuconych podaj powód.
- Nie rób osobnych commitów tylko o planie lub statusie. Zmiany w `docs/PLAN.md` idą razem z właściwą zmianą.
- Mikita scala PR-y przez squash and merge.
- Tytuły commitów i PR są po angielsku, z prefiksem Conventional Commits i pasującym emoji na końcu, np. `feat: fade thresholds with time 🌒`.
- Nie zmieniaj ani nie pomijaj testów tylko po to, żeby przeszły. Porażkę zgłoś razem z wynikiem.

## Słownik

| Polski | Kod |
| --- | --- |
| próg | `threshold` |
| rzecz | `thing` |
| gość, właściciel | `guest`, `owner` |
| przekroczenie | `cross` |
| wyniesienie | `take`, `taken` |
| blask | `vividness` |
| ruina | wpis ze stanem `gone` |
| pęk kluczy | `keyring` |
| magazyn | `store` |

## Układ

- `START.md`: jak prowadzić projekt w aplikacji Claude, instrukcje projektu i prompty etapów
- `docs/PLAN.md`: stan, wynik PoC i decyzje
- `docs/SPEC.md`: źródło prawdy o prawach i budowie
- `docs/POMYSLY.md`: odłożone pomysły
- `reference/`: rdzeń w Pythonie z testami praw i niezależne odtwarzanie w JavaScripcie. To wzorzec: zmieniaj go tylko razem ze SPEC
- `data/`: zmyślony świat na 180 dni, zdarzenia, stany wzorcowe i pliki zastępcze
- `course/`: lekcje o grafice Progu, każda w jednym pliku HTML. Po zmianie shaderów uruchom `node course/check.mjs`
- `client/`: świat w przeglądarce. Stany liczy przez `reference/replay.mjs`, układ jest w `src/layout.ts`, a WebGL2 w `src/render/`
