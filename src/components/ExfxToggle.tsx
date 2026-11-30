import { Segmented } from '@/components/ui/Segmented';

export type ExfxMode = 'with' | 'without';

interface ExfxToggleProps {
  value: ExfxMode;
  onChange: (value: ExfxMode) => void;
  size?: 'sm' | 'md';
  className?: string;
}

export const ExfxToggle = ({ value, onChange, size = 'sm', className }: ExfxToggleProps) => (
  <Segmented
    ariaLabel="Widoczność EXFX w seriach rejonów"
    size={size}
    className={className}
    options={[
      { value: 'with', label: 'z EXFX', hint: 'Serie RI/RII jak w źródle — z kwotami EXFX' },
      {
        value: 'without',
        label: 'bez EXFX',
        hint: 'Odejmij kwoty i ZDP EXFX (nieruchomości poza składem rejonu)',
      },
    ]}
    value={value}
    onChange={onChange}
  />
);
