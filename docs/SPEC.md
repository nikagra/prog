# Próg: specyfikacja

W „Tlön, Uqbar, Orbis Tertius” Borges wspomina próg, który trwał, dopóki odwiedzał go żebrak, a zniknął po jego śmierci. Ten projekt traktuje to zdanie jak wymaganie: **dostęp do rzeczy istnieje, dopóki ktoś z niego korzysta.**

## Pięć praw

Prawa mają pierwszeństwo przed wygodą, wydajnością i nowymi funkcjami. Każde ma testy w `reference/test_laws.py`.

| Prawo | Co znaczy w systemie | Skąd w „Fikcjach” |
| --- | --- | --- |
| 1. Nic nie jest publiczne | Każda rzecz leży za progiem, a próg ma dokładnie jednego gościa. Właściciel też jest gościem i ma własne progi. Odmowa nie zdradza powodu. | „Biblioteka Babel”: gdzie dostępne jest wszystko, nic nie da się znaleźć |
| 2. Nieodwiedzane blaknie | Próg żyje `life` dni od ostatniego przekroczenia. Oglądanie mapy nie jest przekroczeniem. | „Tlön”: próg i żebrak |
| 3. Zniknięcie jest prawdziwe | System niszczy jedyny sekret progu. Nie otworzy go nikt, także właściciel, nawet z pełną historią magazynu. | „Funes pamiętliwy”: kto nie umie zapominać, nie umie myśleć |
| 4. Dwa progi to dwie rzeczy | Ta sama treść za dwoma progami ma dwa sekrety i dwa szyfrogramy. Każdy żyje i znika osobno. | „Tlön” (hrönir) i „Pierre Menard” |
| 5. Świat mówi, co z niego wyniesiono | Pobranie jest osobnym, jawnym gestem. Żywy próg pokazuje, kiedy coś wyniesiono, ruina już tylko to, że tak się stało. | Przedmioty z Tlönu znajdowane w zwykłym świecie |

Z praw 1 i 4 wynika coś, czego nie trzeba programować: babcia może pamiętać to, o czym właściciel już zapomniał.

## Czas świata

- Jednostką jest dzień świata, liczba całkowita od 0. Kod nigdy nie czyta zegara w środku logiki.
- Świat śpi, gdy śpi serwer. Po przerwie dowolnej długości mija najwyżej jeden dzień świata, więc awaria ani błędny zegar nie kasują progów.
- Kolejność w dniu: najpierw starzenie, potem zdarzenia w kolejności zapisu, na końcu obraz świata.

## Blaknięcie

`elapsed = dzień − ostatnie przekroczenie` (samo otwarcie progu liczy się jak przekroczenie).

| Etap | Warunek na liczbach całkowitych | Dla `life = 60` |
| --- | --- | --- |
| `alive` | `3·elapsed < life` | dni 0–19 |
| `fading` | `3·elapsed < 2·life` | dni 20–39 |
| `crumbling` | `elapsed < life` | dni 40–59 |
| `gone` | pozostałe | od dnia 60 |

Blask do rysowania: `vividness = max(0, 1 − elapsed / life)`. Domyślne `life` to 60 dni; każdy próg może mieć własne.

Dozwolone zdarzenia na żywym progu:

- **przekroczenie** (`cross`) pokazuje treść i ustawia ostatnie przekroczenie na dziś,
- **wyniesienie** (`take`) to przekroczenie, po którym gość zachowuje kopię,
- **zamknięcie** (`close`) przez właściciela działa od razu i nieodwracalnie.

Każde zdarzenie na progu, którego nie ma, jest odrzucane i niczego nie zmienia. Znikniętego progu nie da się odnowić; można tylko otworzyć nowy.

## Zaufanie i kryptografia

| Miejsce | Zaufanie | Zawartość |
| --- | --- | --- |
| Pęk kluczy (`keyring`) | Zaufany, tylko na domowym serwerze, nigdy w kopii zapasowej | Cały zmienny stan: dzień świata, dla żywych progów sekret (32 losowe bajty) i daty, dla ruin dzień i znak wyniesienia. Bez nazw |
| Magazyn (`store`) | Niezaufany, może wyciec lub zostać cofnięty | Tylko niezmienne szyfrogramy: treść oraz nazwy rzeczy i gościa |

- Klucze: HKDF-SHA256 z sekretu progu, osobno dla `meta`, `body` i każdego pliku albumu (`item/0001`).
- Szyfrowanie: ChaCha20-Poly1305, losowy nonce 12 bajtów, dane dodatkowe `<id progu>/<cel>`.
- Każda zmiana stanu to jeden atomowy zapis pęku. Awaria przed nim nie zmienia nic, awaria po nim zostawia ruinę. Próg po terminie nigdy nie zostaje żywy.
- Szyfrogramy znikniętych progów usuwa się później. Bezpieczeństwo od tego nie zależy.
- Uszkodzony magazyn to błąd, nie zniknięcie, i nie odnawia progu.
- Nazwy gości i rzeczy nie trafiają do logów.
- Utrata pęku kluczy kończy świat. Oryginały leżą poza nim, więc progi można otworzyć od nowa.

## Czego system nie obiecuje

- Nie cofnie zrzutu ekranu, kopii ani pamięci gościa. Interfejs mówi to wprost przy otwieraniu progu.
- Stara kopia pęku kluczy razem z magazynem wskrzesza zapomniane rzeczy. Trzeba go wykluczyć z Time Machine, migawek btrfs/ZFS i kopii maszyny wirtualnej.
- Nadpisanie pliku na SSD nie gwarantuje fizycznego skasowania. Klucz główny w TPM to pomysł na później.
- Kto przejmie działający serwer, widzi żywe progi.

## Obraz świata

Pusta równina o zmierzchu, na niej framugi bez ścian. Używane stoją w jasnym kręgu, zapomniane odchodzą ku horyzontowi. To nie dekoracja: każda cecha obrazu coś znaczy.

| Dane | Obraz |
| --- | --- |
| Próg | Własny kierunek na okręgu. Progi jednego gościa stoją obok siebie |
| Zużyta część życia, `1 − blask` | Odległość od kręgu. Na horyzoncie próg znika |
| Blask | Światło we framudze i na ziemi przed nią |
| Etap | Stan framugi: cała, przykurzona, krusząca się |
| Liczba elementów za progiem | Wysokość bramy, logarytmicznie. Szeroki dostęp widać z daleka |
| Wyniesienie | Ślady stóp prowadzące od progu na zewnątrz |
| Ruina | Niski stos kamieni za horyzontem, bez napisu |

- Promień kręgu rośnie z liczbą progów, żeby używane się nie zasłaniały. Układ, w którym wszystkie zbiegają się do środka, jest nieczytelny.
- Kamera patrzy z góry pod kątem około 35° i można ją obracać.
- Miejsce ruiny wynika z jej identyfikatora, a nie z kierunku dawnego progu, bo kierunek zdradzałby gościa.
- Dotknięcie progu pokazuje gościa, rzecz, ostatnie przekroczenie, dzień zniknięcia i przycisk zamknięcia. Etap 1 nie ma tego przycisku, bo bez serwera byłby atrapą.
- Istnieje też zwykła lista z tymi samymi danymi, dla czytników ekranu i testów. Jest pomocnicza.
- 200 progów ma działać płynnie na telefonie.

`docs/szkic-dzien-120.png` i `docs/szkic-dni-0-60-120-180.png` powstały z danych przykładowych według tej tabeli. Pokazują układ i znaczenie, a nie docelową jakość.

## Etapy

Projekt zakończył się na etapie 1. Etapy 2–4 zostają jako opis pomysłu; powód jest w [PLAN.md](PLAN.md).

**1. Świat z danych.** Przeglądarka odtwarza `data/events.jsonl` i ma suwak czasu. Bez serwera i kryptografii. Gotowe, gdy stany zgadzają się z `data/expected_states.json` dla wszystkich dni, a obraz spełnia tabelę powyżej.

**2. Rdzeń i serwer.** Najpierw decyzja właściciela: pierwszy prawdziwy próg jest kopią czy przejściem do istniejącego narzędzia (`docs/POMYSLY.md`). Potem serwer HTTP na bazie `reference/prog_core.py`, szyfrogramy na dysku, pęk kluczy w osobnym pliku. Widok właściciela działa tylko z tego samego komputera. Gotowe, gdy wszystkie testy praw przechodzą także przez HTTP, a świat z etapu 1 pokazuje progi z serwera.

**3. Gość.** Zaproszenie jako link, przekroczenie na telefonie, przycisk „Zabierz ze sobą”. Gotowe, gdy osoba nietechniczna wchodzi bez instrukcji.

- Jednorazowy token jest w części adresu po `#`, więc nie trafia do logów, a podgląd linku w komunikatorze go nie zużywa.
- Pierwsze wejście wiąże próg z urządzeniem przez ciasteczko `HttpOnly`, `Secure`, `SameSite=Strict`.
- Przekroczeniem jest dopiero otwarcie treści, nie załadowanie strony.
- Odpowiedzi z treścią mają `Cache-Control: no-store`.
- Właściciel loguje się kluczem dostępu (passkey), zanim jego widok wyjdzie poza domowy komputer.

**4. Prawdziwe życie.** Import z folderu, uruchomienie w domu, dostęp przez VPN, kopie zapasowe bez pęku kluczy. Gotowe, gdy próba odtworzenia kopii pokazuje, że zapomniane nie wraca.

**Później:** `docs/POMYSLY.md`.

## Poza zakresem

- Blockchain, własny token, własna kryptografia, własny język.
- Profile publiczne, polubienia i liczniki.
- Powiadomienia namawiające gości do powrotu. Blaknięcie jest zamierzone; o kruszących się progach wie tylko właściciel.
- Rola jedynej kopii zdjęć. Import kopiuje pliki i nigdy nie rusza oryginałów.
