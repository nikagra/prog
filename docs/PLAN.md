# Próg: plan

Gdzie projekt stoi i co dalej. Każdy wątek zaczyna od tego pliku. Prawa i budowa są w [SPEC.md](SPEC.md), odłożone pomysły w [POMYSLY.md](POMYSLY.md), a droga do wyboru Progu w [analizie](https://claude.ai/artifact/QE7UW7GFHBfNffZKrweHrL).

## Stan (2026-12-29): projekt zakończony

- **Próg zostaje skończonym dziełem:** światem w przeglądarce z suwakiem od dnia 0 do 180. Etapów 2–4 nie robimy.
- **Uruchomienie:** polecenia klienta są w [CLAUDE.md](../CLAUDE.md). Kod leży w `client/`.
- **Zgodność:** klient daje wszystkie 436 stanów z `expected_states.json`. Ten plik ma tylko co dziesiąty dzień, więc `replay.mjs` porównano też z rdzeniem w Pythonie dla wszystkich 181 dni (4153 stany).
- **Folder:** `~/Projects/prog` na MacBooku i publiczne repozytorium [nikagra/prog](https://github.com/nikagra/prog), gałąź `main`.

## Wynik PoC

1. **Czy widok świata mówi więcej niż zwykła lista uprawnień? Nie.** Mikita sprawdził etap 1: te same fakty widać na liście, a rozbudowana tabela odpowiada na więcej pytań, bo można ją filtrować, sortować i przeszukiwać. Widok potrzebowałby do tego interfejsu, który zrobiłby z niego gorszą tabelę. Przyjemniej się za to na niego patrzy i wizualizacja broni się sama.
2. **Czy nieużywany dostęp ma znikać sam? Nie sprawdziliśmy tego w użyciu**, ale do zdjęć pomysł nie pasuje. Rzadko się do nich wraca, a brak odwiedzin nie znaczy, że przestały być ważne.

Wygasanie nieużywanych dostępów to osobny pomysł na później, opisany w [POMYSLY.md](POMYSLY.md).

## Kroki

- [x] **0. Fundament**
- [x] **1. Świat z danych:** suwak czasu w przeglądarce, bez serwera.
- [x] **Decyzja Mikity po etapie 1:** kończymy na nim.

Etapy 2–4 (serwer, gość, prawdziwe życie) są opisane w SPEC, ale nie powstaną.

## Decyzje

| Data | Decyzja | Powód |
| --- | --- | --- |
| 2026-12-27 | Bez blockchaina | To, co w nim zapisane, nie zniknie, a o odsprzedaży gier i tak decydują wydawcy |
| 2026-12-27 | Próg zamiast panelu udostępnień | Bliższy Mikicie i łatwiej przy nim o motywację |
| 2026-12-27 | To PoC, nie produkt | Osobne narzędzie ma wąskie zastosowanie |
| 2026-12-28 | Projekt prowadzi aplikacja Claude, a pracę wykonuje Claude Code na laptopie | Tak samo jak w Shiori |
| 2026-12-28 | Repozytorium jest publiczne, a prawdziwe dane trzymamy osobno | Prywatnego nie dało się od razu dodać do projektu w aplikacji Claude, a w repozytorium i tak są tylko zmyślone dane |
| 2026-12-28 | Równina jest wypukła, a mgła gęstnieje od środka świata | Horyzont jest z każdej strony, więc zapomniane progi z przodu nie rosną i nie wychodzą z kadru |
| 2026-12-28 | Jeden słup bramy nie kruszy się do końca | Wysokość mówi, jak szeroki jest dostęp, także tuż przed zniknięciem |
| 2026-12-28 | Karta progu nie ma przycisku zamknięcia | Bez serwera byłby atrapą |
| 2026-12-29 | Próg kończy się na etapie 1 jako dzieło, bez serwera | Widok nie mówi więcej niż lista, ale przyjemniej się na niego patrzy |
