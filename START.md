# Jak zacząć

> Projekt zakończył się na etapie 1. Wynik jest w [docs/PLAN.md](docs/PLAN.md), a instrukcje i prompty niżej zostają jako zapis tego, jak powstawał.

Próg prowadzisz tak jak Shiori: projekt w aplikacji Claude zbiera rozmowę i wątki, a pracę wykonuje Claude Code na laptopie. Na laptopie potrzebne są Python 3.11 lub nowszy i Node 22.12 lub nowszy.

1. **Udostępnij folder.** W aplikacji Claude na laptopie otwórz Settings › Claude Code (w części wersji: Code) i znajdź Remote Control. Ustaw **Continue and start new sessions** i dodaj `~/Projects/prog` do listy **Folders**.

2. **Załóż projekt.** Wybierz Projects › New project.

   - Name: `Próg`
   - What do you want to work on?: `Sprawdzić, czy widok progów mówi więcej niż lista uprawnień`
   - Project coordinator: zostaw włączony, jeśli widzisz ten przełącznik

3. **Wklej instrukcje projektu** z następnej sekcji w Project settings › General › Project instructions.

4. **Wyślij pierwszą wiadomość.** W rozmowie projektu wybierz **+** › **Work in a local folder** (na telefonie **Work locally**) i napisz:

   ```text
   Zrób krok 0 z docs/PLAN.md w folderze prog.
   ```

5. **Dodaj repozytorium**, gdy krok 0 je założy: Project settings › Environment. Jeśli nie ma go na liście, daj do niego dostęp aplikacji Claude na GitHubie. Od tej pory wątki mogą pracować także w chmurze.

Potem wysyłaj do projektu prompty kolejnych etapów, zawsze jeden naraz.

Wątek na laptopie działa, dopóki komputer nie śpi, a aplikacja Claude jest otwarta. Pomaga ustawienie **Keep computer awake for Claude Code** › **While Remote Control is on**. W trybie auto wątek uruchamia polecenia i zmienia pliki w tym folderze bez pytania o każdy krok, dlatego udostępnij tylko `prog`, a nie cały `Projects`.

## Instrukcje projektu

```text
Projekt buduje Próg: PoC osobistej pamięci, w której dostęp do rzeczy istnieje, dopóki ktoś z niego korzysta. Ma sprawdzić, czy widok progów mówi mi więcej niż zwykła lista uprawnień.

Gdzie
- Kod leży w ~/Projects/prog na moim MacBooku, a od kroku 0 także w publicznym repozytorium nikagra/prog, gałąź main. Prawdziwe dane trzymamy osobno, poza repozytorium.
- Każdy wątek zaczyna od CLAUDE.md i docs/PLAN.md. Stan, decyzje i następne kroki zapisuje w docs/PLAN.md, a nie tylko w pamięci projektu, bo wątki na laptopie jej nie wczytują.
- Wątki uruchamiaj na laptopie, a w chmurze tylko na moją prośbę. Nad jedną rzeczą pracuje albo laptop, albo chmura, a drugie miejsce tylko pobiera zmiany.

Jak
- Jeden wątek naraz i jeden krok naraz, w kolejności z docs/PLAN.md.
- Etap zaczyna się od planu, a kod powstaje po mojej zgodzie. Niczego nie scalaj bez pytania.
- Wątek kończy się krótkim raportem: co działa, wynik testów, zrzuty ekranu w rozmiarze iPhone'a i laptopa, co wymaga mojej decyzji.
- Gdy brakuje dostępu, narzędzia albo zgody, napisz czego i zatrzymaj się. Nie zgaduj i nie podstawiaj atrap.
- Gdy wynik przeczy pomysłowi, powiedz to wprost.
- Do etapu 4 używaj tylko zmyślonych danych z data/.

Pisz do mnie po polsku. Czytam „Kwantowego złodzieja”, więc nie zdradzaj fabuły.
```

## Prompt: etap 1, świat z danych

```text
Przeczytaj CLAUDE.md, docs/PLAN.md, docs/SPEC.md, reference/replay.mjs i data/world.json. Obejrzyj oba szkice w docs/.

Zaplanuj etap 1 ze SPEC: świat w przeglądarce, który odtwarza data/events.jsonl i ma suwak czasu od dnia 0 do 180. Bez serwera i bez kryptografii. Stany licz przez reference/replay.mjs.

W planie pokaż: listę plików, jak z tabeli „Obraz świata” powstaje scena i shadery oraz jak sprawdzisz wynik. Szkice pokazują układ, nie jakość: zaproponuj, jak zrobić to lepiej. Zadaj mi najwyżej trzy pytania, tylko jeśli odpowiedź zmienia plan. Kod pisz dopiero po mojej zgodzie.

Etap jest skończony, gdy:
- stany w kliencie zgadzają się z data/expected_states.json dla wszystkich dni,
- przesuwając suwak widzę, jak nieodwiedzane progi oddalają się, gasną, kruszą i zamieniają w ruiny,
- bez czytania napisów odróżniam szeroki, zapomniany dostęp od wąskiego i używanego,
- dotknięcie progu pokazuje gościa, rzecz, ostatnie przekroczenie i dzień zniknięcia,
- działa płynnie na telefonie.

Na koniec zrób zrzuty dla dni 0, 60, 120 i 180, w rozmiarze iPhone'a i laptopa, i sam je skrytykuj względem SPEC, zanim uznasz etap za gotowy. Potem uruchom podgląd w sieci domowej i podaj adres, żebym sprawdził go na iPhonie.
```

## Prompt: etap 2, rdzeń i serwer

```text
Przeczytaj CLAUDE.md, docs/PLAN.md, docs/SPEC.md i docs/POMYSLY.md. Zanim zaplanujesz etap 2, zadaj mi dwa pytania i wyjaśnij, co z nich wynika: czy pierwszy prawdziwy próg ma być kopią, czy przejściem do istniejącego narzędzia, oraz czy serwer powstaje w Pythonie, czy w TypeScripcie.

Potem zaplanuj etap 2: serwer na bazie reference/prog_core.py, szyfrogramy na dysku, pęk kluczy w osobnym pliku poza katalogiem magazynu.

Zacznij od testów: przenieś wszystkie przypadki z reference/test_laws.py tak, żeby działały przez HTTP, i pokaż, że bez serwera nie przechodzą. Dodaj test, który po każdym zdarzeniu przeszukuje magazyn i logi pod kątem nazw gości i rzeczy.

Etap jest skończony, gdy przechodzą testy praw w obu wersjach, a świat z etapu 1 pokazuje progi z serwera. Zabicie procesu w dowolnym momencie ma zostawiać stary albo nowy stan, nigdy żywy próg po terminie: udowodnij to testem, który naprawdę zabija proces.
```

## Prompt: etap 3, gość

```text
Przeczytaj CLAUDE.md, docs/PLAN.md i docs/SPEC.md. Zaplanuj etap 3: zaproszenie jako link, przekroczenie progu na telefonie i przycisk „Zabierz ze sobą”.

Sprawdź testami: link działa raz, przesłany dalej nie działa, podgląd w komunikatorze go nie zużywa, samo załadowanie strony nie jest przekroczeniem, a odmowa wygląda tak samo dla progu cudzego, zamkniętego i zapomnianego.

Ekran gościa ma być zrozumiały dla kogoś, kto nigdy nie słyszał o tym projekcie. Zanim uznasz etap za gotowy, opisz krok po kroku, co widzi babcia od kliknięcia linku do zobaczenia zdjęcia.
```

## Prompt: etap 4, prawdziwe życie

```text
Przeczytaj CLAUDE.md, docs/PLAN.md i docs/SPEC.md. Zaplanuj etap 4: import z folderu, uruchomienie na domowym Linuksie jako usługa, dostęp przez VPN i kopie zapasowe bez pęku kluczy.

Etap jest skończony, gdy próba generalna na świeżej maszynie pokazuje: kopia magazynu odtworzona bez pęku nie otwiera niczego, a po przerwie w działaniu serwera żaden próg nie zniknął przez samą przerwę. Import uruchomiony dwa razy nie tworzy duplikatów i nie zmienia żadnego pliku źródłowego.

Przed pierwszym użyciem prawdziwych danych zrób przegląd bezpieczeństwa w osobnej, świeżej sesji i pokaż mi znalezione problemy.
```
