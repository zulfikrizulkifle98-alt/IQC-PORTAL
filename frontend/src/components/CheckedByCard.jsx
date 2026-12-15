import { useAuth } from '../api/authContext';
import { today } from '../lib/utils';
import { fmtDate } from '../lib/utils';

// "Checked by" on the key-in screen: nothing to type. Name = full name of the logged-in user (Users page),
// date = the inspection date of this checksheet, and the user's stamp (no hand signature).
export default function CheckedByCard({ sheet }) {
  const { user } = useAuth();
  const saved = sheet.checkedBy && sheet.checkedBy.name ? sheet.checkedBy : null;
  const name = saved ? saved.name : (user.name || user.username);
  const date = saved ? saved.date : (sheet.dateInspected || today());
  const stamp = saved ? saved.sig : user.stamp;
  return (
    <div className="cby">
      <div className="cby-h">Checked by</div>
      <div className="cby-body">
        <div className="cby-info">
          <div className="cby-name">{name}</div>
          <div className="cby-sub">Quality inspector</div>
          <div className="cby-sub">Inspection date: <b>{date ? fmtDate(date) : '-'}</b></div>
        </div>
        {stamp
          ? <img className="cby-stamp" src={stamp} alt="Your stamp" />
          : <div className="cby-nostamp">No stamp yet. Choose your stamp in the sign-off box at the top.</div>}
      </div>
      <p className="cby-note">Filled in automatically when you submit for verification.</p>
    </div>
  );
}
