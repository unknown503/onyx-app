import { useEffect, useState } from 'react';

import type { Block } from '../utils/blocks';

const FIRST_BATCH_ROWS = 25;
const BATCH_ROWS = 40;

export function useProgressiveRows(blocks: Block[]) {
  const [rowBudget, setRowBudget] = useState(FIRST_BATCH_ROWS);

  const rowStarts = blocks.reduce<number[]>((starts, block, index) => {
    const previous = blocks[index - 1];
    const size = previous?.type === 'task' ? previous.items.length : 1;
    starts.push(index === 0 ? 0 : starts[index - 1] + size);
    return starts;
  }, []);
  const last = blocks[blocks.length - 1];
  const totalRows = rowStarts[rowStarts.length - 1] + (last.type === 'task' ? last.items.length : 1);

  useEffect(() => {
    if (rowBudget >= totalRows) {
      return;
    }
    const frame = requestAnimationFrame(() => setRowBudget((current) => current + BATCH_ROWS));
    return () => cancelAnimationFrame(frame);
  }, [rowBudget, totalRows]);

  return { rowBudget, rowStarts };
}
