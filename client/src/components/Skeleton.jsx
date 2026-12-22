import { LISTS, boardFor, boardName, boardTone } from '../lib/board';
import { getTodayLocal } from '../lib/periods';
import { useBoardColour } from '../lib/useBoardColour';

const Bone = ({ children }) => <span className="bone">{children}</span>;

// This month's board in blocks, shown while the ledger loads and while the app
// checks who's signed in. It's built from the board's own classes, with words
// about as long as the real ones, so the board arrives in the same places
// instead of jumping into them.
export function BoardSkeleton() {
  const today = getTodayLocal();
  const board = boardFor(today, 'monthly');
  useBoardColour(boardTone(board));
  return (
    <main className="board" data-skeleton aria-busy="true">
      <p className="sr-only">Loading…</p>
      <div aria-hidden="true" className="contents">
        <div className="bar">
          <span className="pill text-name"><Bone>{boardName(board, today)}</Bone></span>
          <span className="flex-1" />
          <span className="round"><span className="avatar opacity-50" /></span>
        </div>
        <div className="band">
          <div className="result">
            <p><Bone>You made</Bone></p>
            <p className="result-amount"><Bone>₱00,000.00</Bone></p>
          </div>
          <div className="today-button"><span><Bone>Today</Bone></span><b><Bone>Nothing yet</Bone></b></div>
          <p className="result-line"><Bone>₱0,000.00 more than last month</Bone></p>
        </div>
        <div className="tabs">
          {LISTS.map(({ key, tab }) => <span key={key} className="pill flex-auto bg-band"><Bone>{tab}</Bone></span>)}
        </div>
        <div className="lists">
          {LISTS.map(({ key, title }) => (
            <div key={key} className="list skeleton-list">
              <div className="list-head">
                <div>
                  <p className="font-bold"><Bone>{title}</Bone></p>
                  <p className="text-small"><Bone>₱00,000.00, 00 sales</Bone></p>
                </div>
              </div>
              <div className="list-cards">
                {[0, 1, 2].map((card) => (
                  <div key={card} className="card">
                    <div className="card-face">
                      <span className="size-tag"><Bone>Extra Large</Bone></span>
                      <span className="card-main"><Bone>10 trays</Bone><Bone>₱0,000.00</Bone></span>
                    </div>
                  </div>
                ))}
              </div>
              <div className="pill my-2" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}
