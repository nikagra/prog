# Próg: plan

Gdzie projekt stoi i co dalej. Każdy wątek zaczyna od tego pliku. Prawa i budowa są w [SPEC.md](SPEC.md), odłożone pomysły w [POMYSLY.md](POMYSLY.md), a droga do wyboru Progu w [analizie](https://claude.ai/artifact/QE7UW7GFHBfNffZKrweHrL).

## Stan (2026-12-28)

- **Kodu aplikacji jeszcze nie ma.** Gotowe są specyfikacja, rdzeń referencyjny w Pythonie z 33 testami i zmyślony świat na 180 dni.
- **Krok 0 jest zrobiony.** Przeszły 33 testy, `check.mjs` potwierdza zgodność 436 stanów i 379 zdarzeń, a `generate.py` odtwarza dane bez różnic.
- **Folder:** `~/Projects/prog` na MacBooku. Kod jest też w publicznym repozytorium [nikagra/prog](https://github.com/nikagra/prog), gałąź `main`. Prawdziwe dane trzymamy osobno.
- **Python:** na MacBooku jest tylko systemowy 3.9.6, a START.md wymaga 3.11 lub nowszego. Testy na nim przechodzą, ale przed etapem 2 trzeba zainstalować nowszy, jeśli serwer powstanie w Pythonie.
- **Dalej:** etap 1, zaczynając od planu do akceptacji Mikity.

## Na co odpowiada ten PoC

1. Czy widok świata mówi Mikicie więcej niż zwykła lista uprawnień? Pokaże to etap 1. Jeśli nie, można na nim skończyć.
2. Czy Mikita chce, żeby nieużywany dostęp znikał sam? Pokaże to dopiero prawdziwe użycie w etapie 4.

## Następne kroki

Kryteria ukończenia etapów są w SPEC, a prompty do nich w [START.md](../START.md).

- [x] **0. Fundament**
  - Załóż repozytorium git z gałęzią `main` i zrób pierwszy commit.
  - Uruchom sprawdzenia z `CLAUDE.md`. Powinny przejść 33 testy, a dane mają być zgodne.
  - Załóż repozytorium `nikagra/prog` na GitHubie i wypchnij `main`. Jeśli brakuje dostępu, powiedz Mikicie, co ma zrobić.
  - Odhacz ten krok i zaktualizuj Stan. Etapu 1 jeszcze nie zaczynaj.
- [ ] **1. Świat z danych:** suwak czasu w przeglądarce, bez serwera.
- [ ] **Decyzja Mikity po etapie 1:** czy widok mówi więcej niż lista? Sprawdza na iPhonie i laptopie.
- [ ] **Decyzja przed etapem 2:** kopia czy przejście oraz język serwera (niżej).
- [ ] **2. Rdzeń i serwer**
- [ ] **3. Gość**
- [ ] **4. Prawdziwe życie**

## Decyzje

| Data | Decyzja | Powód |
| --- | --- | --- |
| 2026-12-27 | Bez blockchaina | To, co w nim zapisane, nie zniknie, a o odsprzedaży gier i tak decydują wydawcy |
| 2026-12-27 | Próg zamiast panelu udostępnień | Bliższy Mikicie i łatwiej przy nim o motywację |
| 2026-12-27 | To PoC, nie produkt | Osobne narzędzie ma wąskie zastosowanie |
| 2026-12-28 | Projekt prowadzi aplikacja Claude, a pracę wykonuje Claude Code na laptopie | Tak samo jak w Shiori |
| 2026-12-28 | Repozytorium jest publiczne, a prawdziwe dane trzymamy osobno | Prywatnego nie dało się od razu dodać do projektu w aplikacji Claude, a w repozytorium i tak są tylko zmyślone dane |

## Otwarte pytania

- Pierwszy prawdziwy próg: kopia czy przejście do istniejącego narzędzia? Porównanie jest w [POMYSLY.md](POMYSLY.md).
- Serwer w Pythonie z FastAPI, jak rdzeń referencyjny, czy w TypeScripcie z Hono, jak Shiori?
- Czy 60 dni to dobry domyślny czas życia progu? Na razie to propozycja, a nie decyzja.
