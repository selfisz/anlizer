import { useCallback, useEffect, useState } from 'react';
import { createSeedRefunds } from '@/data/refunds';
import { clearRefunds, loadRefunds, saveRefunds } from '@/lib/storage';
import type { RefundRecord } from '@/types';

export const useRefunds = () => {
  const [refunds, setRefunds] = useState<RefundRecord[]>(() => loadRefunds());

  useEffect(() => {
    saveRefunds(refunds);
  }, [refunds]);

  const upsertRefund = useCallback((record: RefundRecord) => {
    setRefunds((current) => {
      const without = current.filter((r) => r.id !== record.id);
      return [...without, record].sort(
        (a, b) =>
          b.year - a.year ||
          b.month - a.month ||
          a.region.localeCompare(b.region) ||
          b.amount - a.amount,
      );
    });
  }, []);

  const removeRefund = useCallback((id: string) => {
    setRefunds((current) => current.filter((r) => r.id !== id));
  }, []);

  const resetToSeed = useCallback(() => {
    clearRefunds();
    setRefunds(createSeedRefunds());
  }, []);

  return { refunds, upsertRefund, removeRefund, resetToSeed };
};
