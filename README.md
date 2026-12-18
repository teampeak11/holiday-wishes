# Kartka świąteczna Peak11

Strona: **<https://teampeak11.github.io/holiday-wishes/>**

Kartka z życzeniami, które czyta głos (George z ElevenLabs), i mail do wysyłki przez Woodpeckera, który do niej prowadzi.

## Co gdzie jest

```text
docs/                strona; GitHub Pages publikuje ten folder z gałęzi main
  index.html         kartka; tekst i czasy słów są w CONFIG na początku skryptu
  audio/             nagrane życzenia
  email-*.jpg/png    obrazki maili, ładowane ze strony (nie zmieniaj nazw ani nie usuwaj)
email/               mail: woodpecker-en.html (HTML), plain-en.txt (sam tekst), wersje PL
                     woodpecker-en/pl-minimal.html: wariant z samym logo i przyciskiem na tle z poziomicami
                     (email-logo.png, email-bg.jpg; Outlook na komputerze pokaże zamiast tła jednolity fiolet)
tools/voice/         generator nagrania (ElevenLabs)
```

Każdy push do `main` aktualizuje stronę po 1–2 minutach.

## Wysyłka w Woodpeckerze

1. W kroku z mailem przełącz edytor na widok HTML (`</>`) i wklej całą zawartość `email/woodpecker-en.html`.
2. Sprawdź, czy `{{FIRST_NAME}}` jest rozpoznany jako snippet. Jeśli nie, wstaw go przez `{{ }}`. Ustaw fallback dla odbiorców bez imienia.
3. Temat, np. *Our holiday wishes, this time to listen to*.
4. Przed kampanią wyślij test z Woodpeckera na Gmaila, Outlooka i telefon. Jeśli edytor zepsuje układ, użyj `plain-en.txt`.

Głosu nie da się odtworzyć w samym mailu, bo programy pocztowe nie uruchamiają JavaScriptu. Dlatego przycisk i nagłówek otwierają stronę.
Znaki spoza ASCII (np. „·”, polskie litery) są w plikach zapisane jako encje HTML, żeby nie psuły się przy złym kodowaniu. Poprawiając tekst w pliku, też używaj encji.

## Zmiana tekstu albo głosu

1. Tekst i pauzy ustaw w `tools/voice/script.json`.
2. Wygeneruj nagranie. Potrzebny jest macOS, Node 18+ i klucz API w pliku `.env` (`ELEVENLABS_API_KEY=…`), który nie trafia do repo.

   ```bash
   cd tools/voice
   node elevenlabs.mjs ../../voice-samples/elevenlabs JBFqnCBsd6RMkjVDRZzb:george 0.95
   cp ../../voice-samples/elevenlabs/george.m4a ../../docs/audio/greeting.m4a
   ```

3. Przepisz `at` i `words` z `voice-samples/elevenlabs/george.json` do `CONFIG.lines` w `docs/index.html` i popraw tam tekst na ekranie.
   W linii z „Merry Christmas” czasy liczą się od słowa „Merry”, bo tylko ta część jest na ekranie.
