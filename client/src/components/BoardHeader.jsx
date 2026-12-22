import { ChevronDown, Search, TrendingDown } from 'lucide-react';
import { formatCount } from '../lib/format';
import { TrayIcon } from './Egg';

// The top of the board: which one it is, and how it went. While there's
// something typed in Search, a result that isn't about the cards below would
// mislead, so it says how many were found instead.
export function BoardHeader({ name, result, todayText, query, found, account, onPeriods, onToday, onSearch, onQuery, onCloseSearch }) {
  const looking = Boolean(query?.trim());
  return (
    <header>
      {query === null ? (
        <div className="bar">
          <h1 className="min-w-0 text-name">
            <button type="button" className="board-name pill on-band on-colour text-left" aria-label={`${name}, see other dates`} onClick={onPeriods}>
              <TrayIcon />
              {name}
              <ChevronDown size={18} className="shrink-0" aria-hidden="true" />
            </button>
          </h1>
          <span className="flex-1" />
          <button type="button" className="round on-band on-colour" aria-label="Search all records" onClick={onSearch}>
            <Search size={22} aria-hidden="true" />
          </button>
          {account}
        </div>
      ) : (
        <div className="bar" role="search">
          <h1 className="sr-only">Search</h1>
          <input
            type="text"
            name="search"
            autoFocus
            autoComplete="off"
            enterKeyHint="search"
            aria-label="Search all records"
            placeholder="Search all records"
            className="box ml-1.5 min-w-0 flex-1"
            value={query}
            onChange={(event) => onQuery(event.target.value)}
            // The results are already there; Enter puts the phone's keyboard away.
            onKeyDown={(event) => { if (event.key === 'Enter') event.currentTarget.blur(); }}
          />
          <button type="button" className="pill on-band on-colour" onClick={onCloseSearch}>Cancel</button>
        </div>
      )}
      <div className="band">
        {looking ? (
          <p className="result text-name font-bold" role="status">{foundText(found)}, from all dates</p>
        ) : (
          <>
            <div className="result">
              <p className="result-said flex items-center gap-1.5">
                {!result.made && <TrendingDown size={20} aria-hidden="true" />}
                {result.made ? 'You made' : 'You lost'}
              </p>
              <p className="result-amount">{result.amount}</p>
            </div>
            {todayText && (
              <button type="button" className="today-button on-colour" data-today onClick={onToday}>
                <span>Today</span> <b>{todayText}</b>
              </button>
            )}
            <p className="result-line">{result.line}</p>
          </>
        )}
      </div>
    </header>
  );
}

function foundText(found) {
  if (found === 0) return 'No records match';
  return `${formatCount(found)} ${found === 1 ? 'record matches' : 'records match'}`;
}
