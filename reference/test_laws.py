"""Testy nazwane od praw. Nowa implementacja ma przejść dokładnie te same przypadki."""
import copy
import json
import os

import pytest

from prog_core import DEFAULT_LIFE, OWNER, Damaged, Gone, Keyring, World, stage

PHOTO = b"zdjecie znad morza"


@pytest.fixture
def world():
    return World()


def alive(world, tid):
    return tid in world.keyring.thresholds


# --- prawo 1: nic nie jest publiczne -------------------------------------------------------

def test_prawo_1_obcy_nie_przekroczy_progu(world):
    t = world.open_threshold("Album: lato", PHOTO, "babcia")
    with pytest.raises(Gone):
        world.cross(t, "sasiad")
    assert world.cross(t, "babcia") == PHOTO


def test_prawo_1_wlasciciel_tez_potrzebuje_wlasnego_progu(world):
    t = world.open_threshold("Album: lato", PHOTO, "babcia")
    with pytest.raises(Gone):
        world.cross(t, OWNER)


def test_prawo_1_zaden_plik_z_osobna_nie_zdradza_nazw_ani_tresci(world):
    world.open_threshold("Album: lato", PHOTO, "babcia")
    for leaked in (json.dumps(world.store), json.dumps(world.keyring.thresholds)):
        assert "babcia" not in leaked and "lato" not in leaked and "zdjecie" not in leaked


# --- prawo 2: nieodwiedzane blaknie --------------------------------------------------------

def test_prawo_2_prog_znika_dokladnie_po_life_dniach(world):
    t = world.open_threshold("Album: lato", PHOTO, "babcia")
    world.tick(DEFAULT_LIFE - 1)
    assert alive(world, t)
    world.tick()
    assert not alive(world, t)


def test_prawo_2_przekroczenie_odnawia(world):
    t = world.open_threshold("Album: lato", PHOTO, "babcia")
    for _ in range(5):
        world.tick(DEFAULT_LIFE - 1)
        assert world.cross(t, "babcia") == PHOTO


def test_prawo_2_patrzenie_na_mape_niczego_nie_odnawia(world):
    t = world.open_threshold("Album: lato", PHOTO, "babcia")
    for _ in range(DEFAULT_LIFE):
        world.look()
        world.tick()
    assert not alive(world, t)


def test_prawo_2_nieudana_proba_niczego_nie_odnawia(world):
    t = world.open_threshold("Album: lato", PHOTO, "babcia")
    world.tick(30)
    with pytest.raises(Gone):
        world.cross(t, "sasiad")
    world.tick(30)
    assert not alive(world, t)


@pytest.mark.parametrize("elapsed,expected", [
    (0, "alive"), (19, "alive"), (20, "fading"), (39, "fading"), (40, "crumbling"), (59, "crumbling"), (60, "gone")])
def test_prawo_2_granice_etapow(elapsed, expected):
    assert stage(elapsed, 60) == expected


# --- prawo 3: zniknięcie jest prawdziwe ----------------------------------------------------

def test_prawo_3_pelna_historia_magazynu_nie_wskrzesza(world):
    t = world.open_threshold("Album: lato", PHOTO, OWNER)
    history = [copy.deepcopy(world.store)]
    for _ in range(DEFAULT_LIFE):
        world.tick()
        history.append(copy.deepcopy(world.store))
    for old_store in history:                               # każda kopia zapasowa, jaka kiedykolwiek powstała
        with pytest.raises(Gone):
            World(old_store, world.keyring).cross(t, OWNER)


def test_prawo_3_ruina_nie_pamieta_kto_ani_co(world):
    t = world.open_threshold("Album: lato", PHOTO, "babcia")
    world.tick(DEFAULT_LIFE)
    assert world.look() == [{"id": t, "stage": "gone", "gone_on": DEFAULT_LIFE, "taken": False}]


def test_prawo_3_zamkniecie_dziala_od_razu(world):
    t = world.open_threshold("CV", PHOTO, "rekruter")
    before = copy.deepcopy(world.store)
    world.close(t)
    with pytest.raises(Gone):
        World(before, world.keyring).cross(t, "rekruter")


# --- prawo 4: dwa progi to dwie rzeczy -----------------------------------------------------

def test_prawo_4_osobne_sekrety_i_szyfrogramy(world):
    a = world.open_threshold("Album: lato", PHOTO, "babcia")
    b = world.open_threshold("Album: lato", PHOTO, "ciocia")
    assert world.keyring.thresholds[a]["secret"] != world.keyring.thresholds[b]["secret"]
    assert world.store[a]["body"] != world.store[b]["body"]
    world.close(a)
    assert world.cross(b, "ciocia") == PHOTO


def test_prawo_4_babcia_pamieta_to_o_czym_zapomnial_wlasciciel(world):
    mine = world.open_threshold("Album: ogród", PHOTO, OWNER)
    hers = world.open_threshold("Album: ogród", PHOTO, "babcia")
    for _ in range(6):
        world.tick(10)
        world.cross(hers, "babcia")
    assert not alive(world, mine)
    assert world.cross(hers, "babcia") == PHOTO


# --- prawo 5: świat mówi, co z niego wyniesiono --------------------------------------------

def test_prawo_5_wyniesienie_jest_widoczne_i_zostaje_w_ruinie(world):
    t = world.open_threshold("CV", PHOTO, "rekruter", life=30)
    world.tick(2)
    world.take(t, "rekruter")
    assert world.look()[0]["taken"] == 2
    world.tick(30)
    assert world.look() == [{"id": t, "stage": "gone", "gone_on": 32, "taken": True}]


def test_prawo_5_zwykle_przekroczenie_nie_udaje_wyniesienia(world):
    t = world.open_threshold("CV", PHOTO, "rekruter")
    world.cross(t, "rekruter")
    assert world.look()[0]["taken"] is None


# --- czas świata ---------------------------------------------------------------------------

def test_czas_przerwa_serwera_nie_postarza_swiata(world):
    t = world.open_threshold("Album: lato", PHOTO, "babcia")
    world.wake("2026-03-01")
    world.wake("2026-03-01")
    assert world.day == 0
    world.wake("2026-09-01")
    assert world.day == 1 and alive(world, t)


def test_czas_bledny_zegar_nie_zatrzymuje_ani_nie_kasuje_swiata(world):
    world.wake("2026-03-01")
    world.wake("2036-01-01")
    world.wake("2026-03-02")
    world.wake("2026-03-03")
    assert world.day == 2


# --- trwałość i znane granice --------------------------------------------------------------

def test_pek_kluczy_przezywa_restart(tmp_path):
    ring = tmp_path / "keyring.json"
    w = World(keyring=Keyring(ring))
    t = w.open_threshold("Album: lato", PHOTO, "babcia")
    w.tick(10)
    again = World(w.store, Keyring(ring))
    assert again.day == 10 and again.cross(t, "babcia") == PHOTO
    assert ring.stat().st_mode & 0o077 == 0


def test_stara_kopia_magazynu_nie_cofa_czasu_i_nie_zabija_zywych(world):
    t = world.open_threshold("Album: lato", PHOTO, "babcia")
    old = copy.deepcopy(world.store)
    for _ in range(4):
        world.tick(50)
        world.cross(t, "babcia")
    restored = World(old, world.keyring)
    assert restored.day == 200 and restored.cross(t, "babcia") == PHOTO


@pytest.mark.parametrize("when", ["przed zapisem", "po zapisie"])
@pytest.mark.parametrize("action", ["close", "tick"])
def test_awaria_w_polowie_zostawia_stary_albo_nowy_stan(tmp_path, monkeypatch, when, action):
    ring = tmp_path / "keyring.json"
    w = World(keyring=Keyring(ring))
    t = w.open_threshold("Album: lato", PHOTO, "babcia")
    w.tick(DEFAULT_LIFE - 1)
    store = copy.deepcopy(w.store)                          # szyfrogramów nikt nie zdążył posprzątać
    replace = os.replace

    def crash(src, dst):
        if when == "po zapisie":
            replace(src, dst)
        raise KeyboardInterrupt

    monkeypatch.setattr(os, "replace", crash)
    with pytest.raises(KeyboardInterrupt):
        w.close(t) if action == "close" else w.tick()
    monkeypatch.undo()

    after = World(store, Keyring(ring))
    if when == "przed zapisem":
        assert after.day == DEFAULT_LIFE - 1 and after.cross(t, "babcia") == PHOTO
    else:
        assert t in after.keyring.ruins
        with pytest.raises(Gone):
            after.cross(t, "babcia")


@pytest.mark.parametrize("damage", ["brak pliku", "zmieniony bajt"])
def test_uszkodzony_magazyn_nie_odnawia_progu_i_nie_psuje_mapy(world, damage):
    bad = world.open_threshold("Album: lato", PHOTO, "babcia")
    good = world.open_threshold("CV", PHOTO, "rekruter")
    world.tick(10)
    original = copy.deepcopy(world.store[bad])
    if damage == "brak pliku":
        del world.store[bad]
    else:
        world.store[bad] = {k: ("A" if v[20] != "A" else "B").join((v[:20], v[21:])) for k, v in original.items()}
    with pytest.raises(Damaged):
        world.cross(bad, "babcia")
    rows = {r["id"]: r for r in world.look()}
    assert rows[bad]["damaged"] and rows[bad]["last"] == 0 and rows[good]["guest"] == "rekruter"
    world.store[bad] = original                             # naprawa z kopii zapasowej
    assert world.cross(bad, "babcia") == PHOTO


def test_niezmiennik_zaden_zywy_prog_nie_jest_po_terminie(world):
    for i, life in enumerate((1, 2, 14, 30, 60)):
        world.open_threshold(f"rzecz {i}", PHOTO, "babcia", life=life)
    for _ in range(70):
        world.tick()
        assert all(world.day - t["last"] < t["life"] for t in world.keyring.thresholds.values())
    assert len(world.keyring.ruins) == 5


def test_granica_kopia_peku_kluczy_wskrzesza_zapomniane(world):
    """Znane ograniczenie, nie błąd: dlatego pęk kluczy nie może trafić do kopii zapasowej."""
    t = world.open_threshold("Album: lato", PHOTO, "babcia")
    store, ring = copy.deepcopy(world.store), copy.deepcopy(world.keyring)
    world.tick(DEFAULT_LIFE)
    assert World(store, ring).cross(t, "babcia") == PHOTO
