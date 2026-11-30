import { BookOpen } from 'lucide-react';
import { Card, CardHeader } from '@/components/ui/Card';

const TERMS: Array<{ term: string; def: string }> = [
  {
    term: 'Prowizyjne',
    def: 'Wpłaty obciążone prowizją — realny zarobek rejonu. Kotwica odczytu (nie „wartość netto”).',
  },
  {
    term: 'RAZEM WSZYSTKO',
    def: 'RAZEM (prowizyjne + bezprowizyjne) + ZWROTY. Rośnie też ze zwrotami — nie czytać jako sukces.',
  },
  {
    term: 'Koszyk kasowy',
    def: 'Czynności z wpływem na kwoty rejonu: pobranie w urzędzie, wpłaty zobowiązanego / po wyegzekwowaniu, zajęcia (wierzytelności, JPK, papiery, rachunek, ruchomości, wynagrodzenie, ZUS).',
  },
  {
    term: 'Wpłata wierzycielowi (po/przed)',
    def: 'Poza naszym systemem, niepełne kwoty. Rejestrujemy tylko sztukę czynności — zero wpływu na prowizyjne, RAZEM, bezprowizyjne i koszyk kasowy (nie „bez prowizji”, tylko 0 zł rejonowych).',
  },
  {
    term: 'Zajęcia',
    def: 'Czynności z „zajęcie” w nazwie. To nie to samo co koszyk kasowy (np. zajęcie nieruchomości EXFX jest zajęciem, nie kasowym).',
  },
  {
    term: 'Średnia prowizyjna na czynność',
    def: 'Prowizyjne rejonu ÷ wszystkie czynności (albo ÷ tylko zajęcia). Most warstwowy zł↔sztuki — nie wycena jednej czynności. Ustalenia majątku i wpłaty wierzycielowi (0 zł rejonowych) rozcieńczają średnią na czynność.',
  },
  {
    term: 'EXFX',
    def: 'Nieruchomości poza składem rejonu; kwoty siedzą w seriach RI/RII. Ocena składu = widok bez EXFX.',
  },
  {
    term: 'Kwity zwrotu',
    def: 'To samo co pole ZWROTY (kwota). Rejestr zwrotów dodaje przyczynę, link do wpłaty i flagę EXFX — gdy dane są dostępne.',
  },
];

export const GlossaryCard = () => (
  <Card>
    <CardHeader
      title="Słowniczek"
      subtitle="Definicje z audytu — mniej kosztu onboardingu niż kolejny wykres."
      icon={<BookOpen size={16} />}
    />
    <dl className="divide-y divide-line px-4 pb-5 sm:px-5">
      {TERMS.map((row) => (
        <div key={row.term} className="py-3">
          <dt className="text-sm font-semibold text-ink">{row.term}</dt>
          <dd className="mt-1 text-xs leading-relaxed text-ink-muted">{row.def}</dd>
        </div>
      ))}
    </dl>
  </Card>
);
