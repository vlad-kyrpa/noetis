import type { ReactElement } from 'react';
import type { SplitPanesProps } from './types';
import './SplitPanes.css';

/** Two side-by-side columns for areas that show a list next to the open panel. */
export function SplitPanes({ primary, secondary }: SplitPanesProps): ReactElement {
  return (
    <div className="split-panes">
      <div className="split-panes-column">{primary}</div>
      <div className="split-panes-column">{secondary}</div>
    </div>
  );
}
