# Dziennik Daniela Hryciuka

## Panel administracyjny

W Windows kliknij dwukrotnie plik `Uruchom-panel.cmd` w folderze repozytorium. Skrypt odnajdzie Node.js w systemie lub środowisku Codex. Jeśli Node.js nie jest dostępny, zainstaluj wersję LTS z https://nodejs.org/.

Możesz też uruchomić panel w PowerShellu, jeśli polecenie Node.js jest dostępne

```powershell
node scripts/editor.mjs
```

Otwórz adres wyświetlony w terminalu, zwykle http://127.0.0.1:4176/ . Panel działa lokalnie i wymaga Node.js oraz repozytorium Git. Zakończ go klawiszami Ctrl+C.

1. Wybierz wpis z listy albo kliknij „Nowy wpis”. Wpisz tytuł, wybierz temat i datę.
2. Dodaj krótki opis oraz treść w edytorze wizualnym. Zaznacz tekst i użyj przycisków formatowania.
3. Wybierz zdjęcie główne. Przycisk „Zdjęcie” dodaje zdjęcie do treści.
4. Zaznaczenie „Zapisz jako szkic” pozostawia wpis poza publicznym blogiem. Odznacz je, gdy wpis ma trafić na stronę.
5. „Zapisz wpis” zapisze treść w `content/posts` i wygeneruje strony. Zdjęcia trafiają do `media/posts`. „Opublikuj na GitHub” zapisuje gotowy wpis i wysyła zmiany bloga do repozytorium. Wymaga działającego logowania Git na komputerze.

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
