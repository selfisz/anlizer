import type { ReactElement, ReactNode } from 'react';
import { ResponsiveContainer } from 'recharts';
import { Card, CardHeader } from '@/components/ui/Card';

interface ChartFrameProps {
  title: string;
  subtitle?: ReactNode;
  insight?: ReactNode;
  actions?: ReactNode;
  height?: number;
  children: ReactElement;
  className?: string;
}

export const ChartFrame = ({
  title,
  subtitle,
  insight,
  actions,
  height = 288,
  children,
  className,
}: ChartFrameProps) => (
  <Card className={className}>
    <CardHeader title={title} subtitle={subtitle} actions={actions} />
    <div className="panel-scroll overflow-x-auto px-1 pb-2 pt-3 sm:overflow-visible sm:px-2">
      <div className="min-w-[320px] sm:min-w-0" style={{ height }}>
        <ResponsiveContainer width="100%" height="100%">
          {children}
        </ResponsiveContainer>
      </div>
    </div>
    {insight ? (
      <p className="border-t border-line px-4 py-3 text-xs leading-relaxed text-ink-muted sm:px-5">{insight}</p>
    ) : null}
  </Card>
);
