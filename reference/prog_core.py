"""Próg: rdzeń referencyjny. Wykonywalna wersja praw z docs/SPEC.md.

Dwa miejsca przechowywania o różnym zaufaniu:

  Keyring  zaufany: dzień świata, sekrety żywych progów i ruiny; NIGDY w kopii zapasowej
  store    niezaufany: tylko niezmienne szyfrogramy; może wyciec albo zostać cofnięty

Wszystko, co się zmienia, jest w Keyring i zapisuje się jednym atomowym zapisem.
To wzorzec do przeniesienia, nie produkt. Bez audytu.
"""
from __future__ import annotations

import base64
import json
import os
import secrets
import tempfile
from pathlib import Path

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.ciphers.aead import ChaCha20Poly1305
from cryptography.hazmat.primitives.kdf.hkdf import HKDF

DEFAULT_LIFE = 60
OWNER = "owner"


class Gone(Exception):
    """Progu nie ma: zniknął, został zamknięty, nigdy nie istniał albo nie jest Twój.

    Celowo bez rozróżnienia, żeby odmowa niczego nie zdradzała (prawo 1).
    """


class Damaged(Exception):
    """Próg żyje, ale jego szyfrogram zginął albo jest uszkodzony. To błąd magazynu, nie zniknięcie."""


def stage(elapsed: int, life: int) -> str:
    """Etap blaknięcia. Tylko liczby całkowite, żeby każda implementacja dała ten sam wynik."""
    if 3 * elapsed < life:
        return "alive"
    if 3 * elapsed < 2 * life:
        return "fading"
    if elapsed < life:
        return "crumbling"
    return "gone"


def vividness(elapsed: int, life: int) -> float:
    return max(0.0, 1 - elapsed / life)


def _key(secret: bytes, purpose: str) -> bytes:
    return HKDF(hashes.SHA256(), 32, None, purpose.encode()).derive(secret)


def _seal(secret: bytes, purpose: str, tid: str, data: bytes) -> str:
    nonce = os.urandom(12)
    box = ChaCha20Poly1305(_key(secret, purpose)).encrypt(nonce, data, f"{tid}/{purpose}".encode())
    return base64.b64encode(nonce + box).decode()


def _unseal(secret: bytes, purpose: str, tid: str, text: str) -> bytes:
    raw = base64.b64decode(text)
    return ChaCha20Poly1305(_key(secret, purpose)).decrypt(raw[:12], raw[12:], f"{tid}/{purpose}".encode())


class Keyring:
    """Pęk kluczy: cały zmienny stan świata w jednym małym pliku.

    Jego skopiowanie potrafi wskrzesić zapomniane, a utrata kończy świat. Nie zawiera nazw.
    """

    def __init__(self, path: str | Path | None = None):
        self.path = Path(path) if path else None
        state = json.loads(self.path.read_text()) if self.path and self.path.exists() else {}
        self.day: int = state.get("day", 0)
        self.last_date: str | None = state.get("last_date")
        self.thresholds: dict[str, dict] = state.get("thresholds", {})   # secret, opened, last, life, taken
        self.ruins: dict[str, dict] = state.get("ruins", {})             # gone_on, taken

    def save(self) -> None:
        if not self.path:
            return
        state = {k: getattr(self, k) for k in ("day", "last_date", "thresholds", "ruins")}
        fd, tmp = tempfile.mkstemp(dir=self.path.parent)                 # prawa 0600
        with os.fdopen(fd, "w") as f:
            json.dump(state, f)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp, self.path)                                       # albo stary stan, albo nowy


class World:
    def __init__(self, store: dict | None = None, keyring: Keyring | None = None):
        self.store = {} if store is None else store                      # id progu -> {"meta", "body"}
        self.keyring = keyring or Keyring()

    @property
    def day(self) -> int:
        return self.keyring.day

    # --- czas świata ---------------------------------------------------------------------

    def wake(self, date: str) -> None:
        """Wołane codziennie i po każdym starcie, z datą kalendarzową RRRR-MM-DD.

        Świat śpi, gdy śpi serwer: przerwa dowolnej długości postarza go najwyżej o jeden dzień.
        Dzięki temu awaria ani błędny zegar nie kasują progów.
        """
        last, self.keyring.last_date = self.keyring.last_date, date
        gone = self._age() if last is not None and date > last else []
        self._commit(gone)

    def tick(self, days: int = 1) -> None:
        for _ in range(days):
            self._commit(self._age())

    # --- progi ---------------------------------------------------------------------------

    def open_threshold(self, thing: str, content: bytes, guest: str, items: int = 1,
                       life: int = DEFAULT_LIFE, tid: str | None = None) -> str:
        """Otwiera próg dla jednego gościa. Treść dostaje własny sekret i własny szyfrogram (prawo 4)."""
        tid = tid or secrets.token_hex(16)
        secret = secrets.token_bytes(32)
        meta = json.dumps({"thing": thing, "guest": guest, "items": items}).encode()
        self.store[tid] = {"meta": _seal(secret, "meta", tid, meta), "body": _seal(secret, "body", tid, content)}
        self.keyring.thresholds[tid] = {"secret": base64.b64encode(secret).decode(), "opened": self.day,
                                        "last": self.day, "life": life, "taken": None}
        self.keyring.save()
        return tid

    def cross(self, tid: str, guest: str) -> bytes:
        """Przekroczenie: pokazuje treść i odnawia próg. Jedyna rzecz, która go odnawia."""
        content = self._read(tid, guest)
        self.keyring.thresholds[tid]["last"] = self.day
        self.keyring.save()
        return content

    def take(self, tid: str, guest: str) -> bytes:
        """Wyniesienie: przekroczenie, po którym gość zachowuje kopię (prawo 5)."""
        content = self._read(tid, guest)
        self.keyring.thresholds[tid].update(last=self.day, taken=self.day)
        self.keyring.save()
        return content

    def close(self, tid: str) -> None:
        """Właściciel zamyka próg. Działa od razu i nieodwracalnie."""
        if tid not in self.keyring.thresholds:
            raise Gone
        self._ruin(tid)
        self._commit([tid])

    def look(self) -> list[dict]:
        """Widok właściciela na cały świat. Patrzenie nie jest przekroczeniem: niczego nie odnawia."""
        out = [{"id": tid, "stage": "gone", **ruin} for tid, ruin in self.keyring.ruins.items()]
        for tid, t in self.keyring.thresholds.items():
            elapsed = self.day - t["last"]
            try:
                meta = self._meta(tid)
            except Damaged:                                              # jeden zły plik nie psuje całej mapy
                meta = {"damaged": True}
            out.append({"id": tid, "stage": stage(elapsed, t["life"]), "vividness": vividness(elapsed, t["life"]),
                        **{k: t[k] for k in ("opened", "last", "life", "taken")}, **meta})
        return sorted(out, key=lambda r: r["id"])

    # --- wewnętrzne ----------------------------------------------------------------------

    def _secret(self, tid: str) -> bytes:
        if tid not in self.keyring.thresholds:
            raise Gone
        return base64.b64decode(self.keyring.thresholds[tid]["secret"])

    def _box(self, tid: str, purpose: str) -> bytes:
        secret = self._secret(tid)
        try:
            return _unseal(secret, purpose, tid, self.store[tid][purpose])
        except (KeyError, ValueError, InvalidTag) as e:
            raise Damaged(tid) from e

    def _meta(self, tid: str) -> dict:
        return json.loads(self._box(tid, "meta"))

    def _read(self, tid: str, guest: str) -> bytes:
        if self._meta(tid)["guest"] != guest:
            raise Gone
        return self._box(tid, "body")

    def _age(self) -> list[str]:
        self.keyring.day += 1
        gone = [tid for tid, t in self.keyring.thresholds.items() if self.day - t["last"] >= t["life"]]
        for tid in gone:
            self._ruin(tid)
        return gone

    def _ruin(self, tid: str) -> None:
        t = self.keyring.thresholds.pop(tid)                             # razem z sekretem
        self.keyring.ruins[tid] = {"gone_on": self.day, "taken": t["taken"] is not None}

    def _commit(self, gone: list[str]) -> None:
        """Najpierw atomowy zapis pęku, dopiero potem sprzątanie szyfrogramów, od którego nic nie zależy."""
        self.keyring.save()
        for tid in gone:
            self.store.pop(tid, None)
