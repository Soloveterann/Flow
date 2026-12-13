import {useMemo} from 'react';
import {buildHeatmap, DAILY_GOAL} from '../domain/activity';

export interface ActivityHeatmapProps {
  counts: Map<string, number>;
  weeks?: number;
}

const DAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'];
const fmt = new Intl.DateTimeFormat(undefined, {month: 'short', day: 'numeric'});
const monthFmt = new Intl.DateTimeFormat(undefined, {month: 'short'});

function level(count: number): number {
  if (count <= 0) return 0;
  if (count < DAILY_GOAL * 0.25) return 1;
  if (count < DAILY_GOAL * 0.6) return 2;
  if (count < DAILY_GOAL) return 3;
  return 4;
}

/** Practice calendar: one column per week, cells cascade in diagonally. */
export function ActivityHeatmap({counts, weeks = 16}: ActivityHeatmapProps) {
  const columns = useMemo(() => buildHeatmap(counts, weeks), [counts, weeks]);

  return (
    <div className="fx-heat" role="img" aria-label={`Practice activity for the last ${weeks} weeks`}>
      <div className="fx-heat-days" aria-hidden="true">
        {DAY_LABELS.map((d, i) => (
          <span key={i}>{d}</span>
        ))}
      </div>
      <div className="fx-heat-scroll">
        <div className="fx-heat-months" aria-hidden="true" style={{gridTemplateColumns: `repeat(${weeks}, minmax(0, 16px))`}}>
          {columns.map((col, i) => {
            const first = col[0].date;
            const show = first.getDate() <= 7 || (i === 0 && first.getDate() <= 21);
            return <span key={col[0].key}>{show ? monthFmt.format(first) : ''}</span>;
          })}
        </div>
        <div className="fx-heat-grid" style={{gridTemplateColumns: `repeat(${weeks}, minmax(0, 16px))`}}>
          {columns.map((col, w) => (
            <div key={col[0].key} className="fx-heat-col">
              {col.map((cell, d) => (
                <span
                  key={cell.key}
                  className={`fx-heat-cell l${cell.future ? 'x' : level(cell.count)}`}
                  style={{animationDelay: `${Math.min(70, (w + d) * 3)}ms`}}
                  title={cell.future ? undefined : `${fmt.format(cell.date)} · ${cell.count} reps`}
                />
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="fx-heat-legend" aria-hidden="true">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map(l => (
          <span key={l} className={`fx-heat-cell l${l}`} />
        ))}
        <span>More</span>
      </div>
    </div>
  );
}
