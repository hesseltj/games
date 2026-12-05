import { useOffline } from '../offline';
import { Em } from './Obj';

/** A small note on the first screen while the app saves itself for offline play, and when it's done. */
export function OfflineNote() {
  const o = useOffline();
  if (o.status === 'saving') {
    return (
      <div className="offline-note saving" role="status">
        <span>Getting ready to play without internet… {o.percent}%</span>
        <span className="offline-bar"><span style={{ width: `${o.percent}%` }} /></span>
      </div>
    );
  }
  if (o.status === 'ready' && o.justFinished) return <div className="offline-note ready" role="status"><span><Em e="✅" /> Ready to play without internet!</span></div>;
  return null;
}

/** The status line for the Grown-ups page. */
export function OfflineStatusLine() {
  const o = useOffline();
  const text = o.status === 'ready'
    ? 'Ready ✓ Everything is saved on this device, so Brainy Town works without internet.'
    : o.status === 'saving'
      ? `Saving for offline play… ${o.percent}%. Keep the app open on Wi-Fi for a few minutes.`
      : 'Not available here (private browsing, or the browser doesn’t allow it). The app still works online.';
  return (
    <div className="offline-status">
      <p><b>Offline play:</b> {text}</p>
      {o.status !== 'unavailable' && <p className="hint">{o.protectedStorage ? 'Storage is protected: the browser won’t clear saved files or progress to free up space.' : 'Tip: add Brainy Town to the home screen so the browser keeps its files and progress.'}</p>}
    </div>
  );
}
