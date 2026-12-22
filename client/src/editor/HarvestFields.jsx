import { useId } from 'react';
import { DateField, FieldError, Stepper } from '../components/FormFields';
import { workedOut } from '../lib/drafts';
import { formatEggs, formatTrays } from '../lib/format';
import { entryDate } from '../lib/labels';

export function HarvestFields({ draft, onChange, problem, today }) {
  const errorId = useId();
  const set = (fields) => onChange({ ...draft, ...fields });
  const wrong = (field) => ({ invalid: problem?.field === field, describedBy: problem?.field === field ? errorId : undefined });
  const says = (field) => (problem?.field === field ? problem.message : null);
  // Two pairs of the same boxes, so each one's spoken name says which it is.
  const pair = (field, title) => (
    <div role="group" aria-label={title}>
      <p className="mb-1 text-name font-bold">{title}</p>
      <div className="two">
        <Stepper label="Trays" spoken={`Trays ${field}`} one={`tray ${field}`} name={`${field}Trays`} value={draft[`${field}Trays`]} onChange={(text) => set({ [`${field}Trays`]: text })} {...wrong(field)} />
        <Stepper label="Loose eggs" spoken={`Loose eggs ${field}`} one={`loose egg ${field}`} name={`${field}Pcs`} value={draft[`${field}Pcs`]} onChange={(text) => set({ [`${field}Pcs`]: text })} {...wrong(field)} />
      </div>
      <FieldError id={errorId}>{says(field)}</FieldError>
    </div>
  );
  return (
    <>
      {pair('harvested', 'Eggs harvested')}
      {pair('rejected', 'Eggs rejected')}
      <p className="worked-out">{workedOut(draft)}</p>
      <div>
        <div className="two">
          <DateField value={draft.date} today={today} onChange={(date) => set({ date })} {...wrong('date')} />
        </div>
        <FieldError id={errorId}>{says('date')}</FieldError>
      </div>
    </>
  );
}

// A saved harvest, to read. The server has no way to change one.
export function HarvestFigures({ record }) {
  const good = record.harvested - record.rejected;
  const figures = [
    ['Harvested', formatEggs(record.harvested), formatTrays(record.harvested)],
    ['Rejected', formatEggs(record.rejected), formatTrays(record.rejected)],
    ['Good eggs', formatEggs(good), formatTrays(good)],
    ['Date', entryDate(record.date), ''],
  ];
  return (
    <>
      <dl>
        {figures.map(([label, value, detail]) => (
          <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-line py-2.5">
            <dt>{label}</dt>
            <dd className="ml-auto text-right"><b>{value}</b>{detail && <span className="block text-tiny text-muted">{detail}</span>}</dd>
          </div>
        ))}
      </dl>
      <p className="text-pretty text-muted">A harvest can’t be changed. If it’s wrong, delete it and add it again.</p>
    </>
  );
}
