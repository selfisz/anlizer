# Analiza Rejonów — PWA

Aplikacja PWA do analizy danych finansowych **Rejonu I** i **Rejonu II** za 2026 rok: wpłaty prowizyjne
i bezprowizyjne, zwroty, liczba przelewów oraz wskaźniki pochodne. Wszystko liczone w przeglądarce —
bez backendu, bez wysyłania danych na zewnątrz.

## Pojęcia

| Pojęcie | Znaczenie |
|---|---|
| PROWIZYJNE | wpłaty obciążone prowizją |
| BEZPROWIZYJNE | wpłaty bez prowizji |
| RAZEM | PROWIZYJNE + BEZPROWIZYJNE |
| ZWROTY | kwota zwrotów zaksięgowanych w miesiącu |
| RAZEM WSZYSTKO | RAZEM + ZWROTY — skala obsłużonego obrotu, **nie** wartość netto |
| ZDP | liczba przelewów w miesiącu |

Wartość netto (RAZEM − ZWROTY) jest pokazywana osobno, bo RAZEM WSZYSTKO rośnie wraz ze zwrotami
i w miesiącu z dużą liczbą zwrotów wygląda jak sukces.

## Co jest w aplikacji

**Pulpit** — osiem kart KPI (wpłaty razem, zwroty, stopa zwrotów, liczba przelewów, średnia wartość
przelewu, udział bezprowizyjnych, wartość netto, zwroty na przelew), każda z dynamiką m/m, wykresem
przebiegu i rozbiciem na rejony. Nad kartami stały wynik kontroli spójności danych (RAZEM =
PROWIZYJNE + BEZPROWIZYJNE oraz RAZEM WSZYSTKO = RAZEM + ZWROTY). Pod kartami trend miesięczny
z przełącznikiem metryki, wykres wpłat wobec obrotu obsłużonego, zwroty ze stopą zwrotów i pasmami
alertowymi, lista alertów progowych oraz porównanie rejonów.

**Wykresy** — struktura prowizyjne/bezprowizyjne, wolumen wobec wartości jednostkowej, narastająco YTD,
wkład miesięcy w wynik okresu, ujęcie kwartalne (z przełącznikiem „średnio na miesiąc” dla niepełnych
kwartałów), korelacja liczby przelewów z kwotą wraz z regresją i R², udział rejonów miesiąc po miesiącu
oraz mapa cieplna anomalii (z-score).

**Tabela** — wszystkie dane źródłowe i wskaźniki pochodne, sortowanie po każdej kolumnie, wiersz sum
i eksport do CSV (średnik, przecinek dziesiętny, BOM — otwiera się wprost w Excelu w wersji polskiej).

**Dane** — dane za styczeń–listopad 2026 są wbudowane jako startowe. Można ręcznie dodać lub edytować
miesiąc, zaimportować plik CSV (separator `;`, `,` lub tabulator; kwoty w formacie polskim lub z kropką),
usunąć wiersz, przywrócić dane startowe oraz ustawić progi alertowe osobno dla każdego rejonu.
Dane użytkownika trafiają do `localStorage` i nie opuszczają urządzenia.

Dodatkowo: tryb jasny i ciemny, pełna responsywność (dolna nawigacja na telefonie), wskaźniki
w przeliczeniu na dzień roboczy (kalendarz świąt PL liczony algorytmem Meeusa), flaga „dane niepełne”
wykluczająca miesiąc z porównań m/m.

## PWA

Manifest, ikony (192, 512 i maskowalna 512), service worker generowany przez `vite-plugin-pwa`
w trybie `generateSW` z automatyczną aktualizacją. Aplikacja działa w pełni offline — zasoby i czcionka
Inter są hostowane lokalnie i trafiają do precache. Na telefonie instaluje się jako aplikacja
(`display: standalone`); w przeglądarkach wspierających `beforeinstallprompt` w nagłówku pojawia się
przycisk „Zainstaluj”.

## Stos

Vite 5 · React 18 · TypeScript 5 (tryb `strict`) · Tailwind CSS 3 · Recharts 2 · lucide-react ·
vite-plugin-pwa. Dokładne wersje są przypięte w [`package.json`](./package.json).

## Live (GitHub Pages)

Po wdrożeniu z `main`: **https://selfisz.github.io/anlizer/**

W ustawieniach repozytorium → Pages → Source wybierz **GitHub Actions** (nie „Deploy from a branch”).
Workflow `.github/workflows/deploy-pages.yml` buduje `dist` przy każdym pushu na `main`.

Aplikacja ma `base: '/anlizer/'` — lokalnie i na Pages działa pod tą ścieżką.

## Uruchomienie lokalne

```bash
npm install
npm run dev        # http://127.0.0.1:5173/anlizer/
npm run build      # typecheck + build produkcyjny do dist/
npm run preview    # podgląd builda (z service workerem)
npm run typecheck
npm run icons      # regeneracja ikon i ekranów startowych iOS
```

### Instalacja na iPhonie

1. Otwórz https://selfisz.github.io/anlizer/ w Safari.
2. Udostępnij → „Dodaj do ekranu początkowego”.
3. Uruchom ikonę — tryb standalone, offline, dane w localStorage.

## Struktura

```
src/
  components/
    charts/    wykresy Recharts + wspólna ramka, paleta i tooltip
    layout/    nagłówek, nawigacja, powiadomienia PWA
    panels/    formularz miesiąca, import CSV, progi, zarządzanie danymi
    ui/         prymitywy interfejsu (karta, przycisk, pole, badge, sparkline)
    views/      pulpit, wykresy, dane
  data/        dane startowe 2026
  hooks/       motyw, zbiór danych, PWA, media query
  lib/         wskaźniki, statystyka, szeregi, kalendarz, CSV, progi, magazyn
```

## Źródło danych

Dane startowe pochodzą z zestawienia za styczeń–listopad 2026 dla obu rejonów. Wszystkie 44 sumy
kontrolne (22 wiersze × 2 testy) są poprawne — aplikacja przelicza je przy każdym wczytaniu danych
i pokazuje wynik na pulpicie. Progi alertowe odpowiadają wartościom wyznaczonym w raporcie
analitycznym regułą Q3 + 1,5·IQR, osobno dla każdego rejonu.
