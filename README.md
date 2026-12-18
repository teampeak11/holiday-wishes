# Kartka świąteczna Peak11: strona + mail (Woodpecker)

Strona: **<https://teampeak11.github.io/holiday-wishes/>**

## Co jest w środku

```text
docs/                  strona publikowana przez GitHub Pages (statyczne pliki, nic nie trzeba budować)
  index.html           kartka (z oryginalnego artefaktu, przygotowana pod publiczny hosting)
  favicon.svg
  fonts/               font Outfit trzymany lokalnie (bez Google Fonts)
  og-image.jpg         podgląd linku w Slacku, LinkedInie i iMessage (1200×630)
  email-header.jpg     nagłówek maila (1200×800, w mailu wyświetlany jako 600×400; dół przechodzi w kolor karty)
  audio/greeting.m4a   nagrane życzenia (głos George, ElevenLabs)
email/
  woodpecker-en.html   mail w stylu strony: wklej w widoku HTML Woodpeckera
  woodpecker-pl.html   to samo po polsku
  plain-en.txt         wersja bez grafiki (sam tekst i link)
  plain-pl.txt
tools/voice/           generatory głosu (ElevenLabs i Kokoro, Node.js)
```

Lokalny podgląd: `cd docs && python3 -m http.server 8000` i otwórz <http://localhost:8000>

## Publikacja

GitHub Pages publikuje folder `docs/` z gałęzi `main`. Każdy push do `main` aktualizuje stronę po minucie lub dwóch.
Obrazek w mailu też ładuje się z Pages, więc nie zmieniaj nazwy `email-header.jpg` ani jej nie usuwaj, dopóki maile są w obiegu.

Własna domena, np. `wishes.peak11.com`:

1. W DNS dodaj rekord CNAME `wishes` → `teampeak11.github.io`.
2. W repo: Settings → Pages → Custom domain. Zaznacz „Enforce HTTPS”.
3. Podmień adres w plikach i wypchnij zmiany:

   ```bash
   grep -rl "teampeak11.github.io/holiday-wishes" docs email | xargs sed -i '' 's#https://teampeak11.github.io/holiday-wishes/#https://wishes.peak11.com/#g'
   ```

Zrób to przed wysyłką maili. Stary adres będzie potem przekierowywał, ale obrazek w już wysłanych mailach może przestać się ładować.

## Głos

Strona odtwarza nagranie `docs/audio/greeting.m4a`: głos **George** („Warm, Captivating Storyteller”, brytyjski, męski)
z ElevenLabs, wygenerowany na firmowym koncie z płatnym planem, który pozwala na użycie komercyjne.
Słowa na ekranie pojawiają się w rytm nagrania dzięki czasom `at` i `words` w `CONFIG.lines` w `docs/index.html`.
Czasy słów pochodzą bezpośrednio z ElevenLabs.

Scenariusz (tylko po angielsku, według briefu):

| Głos mówi | Na ekranie |
| --- | --- |
| At Peak Eleven, we usually say: | mała linia nad nagłówkiem |
| Think forward. / Business forward. | nagłówek; zmienia się tylko pierwsze słowo, „forward.” zostaje |
| But at this magical time of year, we say: | mała linia się podmienia, nagłówek wciąż „Business forward.” |
| Hope forward. / Live forward. | nagłówek, ta sama gra słów |
| Wishing you a Merry Christmas and a Happy New Year. | nagłówek „Merry Christmas and a Happy New Year.” |
| The Peak Eleven Team. | podpis „The Peak11 Team.” |
| Digital Transformation Consultancy specializing in voice-controlled systems. | kursywą pod przyciskiem |
| Want to learn more? Talk to us at Peak Eleven dot com. | pod przyciskiem, z linkiem do peak11.com |

Każdy wpis w `CONFIG.lines` ma `say` (co mówi głos), `key` (początek zdania, po którym agent ElevenLabs rozpoznaje linię)
i jedno z pól mówiących, gdzie tekst trafia na ekranie: `lead`, `head`, `sign`, `tag` albo `cta`.

O tym, co gra, decyduje `CONFIG` na początku skryptu w `docs/index.html`, w tej kolejności:

1. **`agentId`**: agent ElevenLabs. Mówi życzenia, a potem klient może z nim porozmawiać (strona prosi o mikrofon).
   Agent musi być publiczny, a domena strony musi być dopisana do dozwolonych hostów w ustawieniach agenta.
2. **`audio`** (stan obecny): nagranie. Brzmi tak samo na każdym urządzeniu.
3. **Puste `audio`**: wbudowany głos przeglądarki. Brzmi różnie na różnych urządzeniach, a na Windowsie dość sztucznie.

### Inny głos albo inny tekst

Generatory są w `tools/voice/`. Tekst i pauzy po każdym zdaniu (w ms) ustawiasz w `tools/voice/script.json`. Oba generatory czytają ten plik.

**ElevenLabs** (obecny głos). Klucz API musi być w pliku `.env` w katalogu głównym repo (`ELEVENLABS_API_KEY=…`).
Plik jest w `.gitignore`, więc nigdy nie trafi do publicznego repo.

```bash
cd tools/voice
node elevenlabs.mjs ../../voice-samples/elevenlabs JBFqnCBsd6RMkjVDRZzb:george 0.95   # id_głosu:nazwa, tempo
cp ../../voice-samples/elevenlabs/george.m4a ../../docs/audio/greeting.m4a
```

ID głosów znajdziesz w ElevenLabs, w bibliotece głosów (Voices → … → Copy voice ID). Można podać kilka naraz, po przecinku.

**Kokoro** (otwarty model na licencji Apache 2.0, działa lokalnie i bez konta):

```bash
cd tools/voice && npm install
node generate.mjs ../../voice-samples af_heart 0.9
afconvert -f m4af -d aac@44100 -b 96000 ../../voice-samples/af_heart.wav ../../docs/audio/greeting.m4a
```

Po wygenerowaniu przepisz `at` i `words` z pliku `<głos>.json` do `CONFIG.lines` i wypchnij zmiany.
Jeśli zmieniasz tekst, popraw też `say`, `key` i tekst na ekranie w `CONFIG.lines`, tak żeby zgadzały się z `script.json`.
W linii z „Merry Christmas” `at` i `words` zaczynają się od słowa „Merry”, a nie od „Wishing”, bo tylko ta część jest na ekranie.

## Mail w Woodpeckerze

Mail wygląda jak strona: ciemnofioletowa karta z delikatnym gradientem, nagłówek z logo i „Joyful Holidays.”, biały przycisk w obwódce, „Merry Christmas and a Happy New Year.” i podpis zespołu.
Dół nagłówka przechodzi w kolor karty, a tekst powitania lekko na niego nachodzi (ujemny margines). Outlook na Windowsie ignoruje ujemne marginesy, więc tam odstęp pod obrazkiem będzie po prostu trochę większy.
Układ na telefonie nie zależy od bloku `<style>`, bo aplikacja Gmail go pomija. Marginesy boczne są małe, a szerokość tekstu na komputerze trzyma `max-width` na wewnętrznym `div`.
Przycisk ma `white-space:nowrap`, więc się nie łamie, a „then press play.” przechodzi do nowej linii w całości.
Blok `<style>` tylko zmniejsza zamknięcie na telefonach w programach, które go obsługują (np. Apple Mail). W Gmailu zamknięcie łamie się na trzy linie.
Jest zbudowany z tabel i stylów wpisanych bezpośrednio w znaczniki, bo tylko takie HTML programy pocztowe wyświetlają w miarę jednakowo.
Przycisk jest prawdziwym przyciskiem HTML, nie obrazkiem, więc działa także wtedy, gdy Outlook zablokuje obrazki.
Polskie litery i znak „·” są w plikach zapisane jako encje HTML (np. `&#243;` to „ó”, `&middot;` to „·”), więc nie psują się przy złym kodowaniu, np. jako „Â·”.
Jeśli poprawiasz tekst, zrób to w edytorze Woodpeckera albo też wpisuj encje.

1. Kampania → krok z mailem → przełącz edytor na widok HTML (ikona `</>`) → wklej całą zawartość `email/woodpecker-en.html`.
2. Wróć do widoku tekstowego i sprawdź, czy `{{FIRST_NAME}}` jest rozpoznany jako snippet.
   Jeśli nie, usuń go i wstaw imię przez niebieskie `{{ }}`. Ustaw też fallback dla odbiorców bez imienia.
3. Temat (propozycje):
   - EN: *Our holiday wishes, this time to listen to* / *A holiday card that speaks* / *{{FIRST_NAME}}, we recorded our wishes for you*
   - PL: *Nasze świąteczne życzenia, tym razem do posłuchania* / *Kartka świąteczna, która mówi*
4. **Zanim wyślesz kampanię, wyślij test do siebie** na Gmaila, Outlooka i iPhone'a.
   Edytor Woodpeckera może przy zapisie usunąć część stylów. Sprawdź, czy tło jest fioletowe, przycisk biały, a obrazek się wyświetla.
   Jeśli Woodpecker psuje układ, użyj `plain-*.txt`.

Wersja PL zaczyna się od „Dzień dobry,” bez imienia. Woodpecker wstawia imię w mianowniku, więc wyszłoby „Cześć Anna” zamiast „Cześć Anno”.
Mail bez grafiki (`plain-*.txt`) ma najlepszą dostarczalność. Użyj go, jeśli lista jest duża albo mailbox jest świeży.

### Czy w mailu da się odtworzyć głos przyciskiem?

W praktyce nie. Programy pocztowe nie uruchamiają JavaScriptu. Element `<audio>` działa tylko w Apple Mail, a Gmail i Outlook go usuwają.
Dlatego przycisk „Hear Our Wishes” i nagłówek w mailu otwierają stronę, na której gra głos.

## Opcjonalnie: imię klienta na stronie

Link `https://teampeak11.github.io/holiday-wishes/?name={{FIRST_NAME}}` pokazuje w lewym górnym rogu „Season's greetings, Anna”.
Niewypełniony `{{FIRST_NAME}}` jest ignorowany. Uwaga na fallback: jeśli w Woodpeckerze jest ustawiony np. „there”, strona pokaże „Season's greetings, there”.
Używaj tego tylko wtedy, gdy wszyscy odbiorcy mają imię.

## Font

Oryginał miał w pierwszej kolejności font Gilroy (marka Peak11), ale artefakt nie zawierał jego plików, więc i tak wyświetlał Outfit.
Jeśli macie licencję webfontową na Gilroy, dodaj pliki `.woff2` do `docs/fonts/` i odkomentuj reguły na górze `index.html`.
Pamiętaj, że repo jest publiczne, więc pliki fontu będzie mógł pobrać każdy. Sprawdź, czy licencja na to pozwala.
