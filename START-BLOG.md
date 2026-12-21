# Dziennik Daniela Hryciuka

## Podgląd i pisanie na komputerze

W folderze repozytorium uruchom w PowerShellu:

```powershell
node scripts/editor.mjs
```

Otwórz adres wyświetlony w terminalu, zwykle http://127.0.0.1:4176/ . Edytor działa lokalnie i wymaga Node.js. Zakończ go klawiszami Ctrl+C.

1. Wpisz tytuł, wybierz temat i datę.
2. Dodaj krótki opis oraz treść. Pusta linia oddziela akapity. Nagłówek zaczyna się od `## `.
3. Wybierz zdjęcie główne. Aby wstawić zdjęcie w treści, ustaw kursor w polu treści i wybierz plik przy „Dodaj zdjęcie do treści”.
4. Zaznaczenie „Zapisz jako szkic” pozostawia wpis poza publicznym blogiem. Odznacz je, gdy wpis ma trafić na stronę.
5. Zapis wygeneruje pliki HTML, mapę witryny i zapisze treść w `content/posts`. Zdjęcia trafiają do `media/posts`.

Edytor umożliwia ponowne otwarcie istniejącego wpisu. Zmiana treści zachowuje jego adres. Wpisy przykładowe można edytować lub oznaczyć jako szkice.

## Publikacja

Po sprawdzeniu zmian w repozytorium:

```powershell
git status
git add .
git commit -m "Aktualizacja bloga"
git push origin main
```

GitHub Pages publikuje zapisane pliki z gałęzi skonfigurowanej w ustawieniach Pages. Edytor lokalny nie wysyła niczego automatycznie.

## Generowanie bez edytora

Wpisy znajdują się w `content/posts/*.json`. Po zmianach uruchom `node scripts/build.mjs`. Generator tworzy statyczne strony wpisów i tematów oraz `sitemap.xml`. Treść obsługuje akapity, nagłówki `##` i `###`, listy, pogrubienia, kursywę, cytaty, linki HTTPS i obrazy z lokalnych folderów.

## Galerie

Galeria pod adresem `gallery.html` i jej zdjęcia pozostają w repozytorium. Menu „Galerie” prowadzi do albumów. Dotychczasowy generator zdjęć oraz aplikacja DH Uploader pozostają dostępne. Hasło FIGA nie jest już wymagane do otwarcia stron bloga i galerii.

## Wyszukiwarki

Każdy wpis ma własny adres, tytuł, opis, adres kanoniczny i dane BlogPosting. Mapa witryny jest generowana razem z wpisami. Po publikacji sprawdź domenę w Google Search Console i prześlij `https://dhryciuk.eu/sitemap.xml`. Pozycje w wynikach zależą między innymi od jakości i unikalności treści. Nie ma gwarancji konkretnego miejsca.
