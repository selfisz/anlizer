import { useState } from 'react';
import { AnomalyHeatmap } from '@/components/charts/AnomalyHeatmap';
import { ContributionChart } from '@/components/charts/ContributionChart';
import { QuarterChart, buildQuarterPoints } from '@/components/charts/QuarterChart';
import { RegionShareChart } from '@/components/charts/RegionShareChart';
import { ScatterCorrelationChart } from '@/components/charts/ScatterCorrelationChart';
import { StructureChart } from '@/components/charts/StructureChart';
import { VolumeValueChart } from '@/components/charts/VolumeValueChart';
import { YtdChart } from '@/components/charts/YtdChart';
import type { Analysis } from '@/lib/analysis';

interface ChartsViewProps {
  analysis: Analysis;
  showRegionSplit: boolean;
}

export const ChartsView = ({ analysis, showRegionSplit }: ChartsViewProps) => {
  const [perMonth, setPerMonth] = useState(false);
  const quarterPoints = buildQuarterPoints(analysis.quarters);

  return (
    <div className="space-y-5">
      <div className="grid gap-5 xl:grid-cols-2">
        <StructureChart data={analysis.monthly} />
        <VolumeValueChart data={analysis.monthly} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <YtdChart data={analysis.monthly} regions={analysis.regions} />
        <ContributionChart data={analysis.monthly} />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <QuarterChart
          data={quarterPoints}
          regions={analysis.regions}
          perMonth={perMonth}
          onTogglePerMonth={() => setPerMonth((current) => !current)}
        />
        <ScatterCorrelationChart series={analysis.scatter} />
      </div>

      {showRegionSplit ? <RegionShareChart data={analysis.monthly} /> : null}

      <AnomalyHeatmap rows={analysis.heatmap} />
    </div>
  );
};
