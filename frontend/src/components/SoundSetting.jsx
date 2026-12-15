import { useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { playChime, setSoundOn, soundOn } from '../lib/alertSound';
import { btnGhost, panel } from './styles';

/** Settings card: sound for the "Material arrived" pop-up, with a test button. */
export default function SoundSetting() {
  const [on, setOn] = useState(soundOn());
  const [msg, setMsg] = useState('');
  const toggle = () => { const v = !on; setOn(v); setSoundOn(v); setMsg(''); if (v) test(); };
  const test = () => { const ok = playChime(true); setMsg(ok ? 'Playing the sound now.' : 'No sound? Tap the page once, check the phone is not on silent, then try again.'); };
  return (
    <section className={panel + ' p-4 space-y-3'}>
      <h2 className="font-semibold">Arrival alert sound</h2>
      <p className="text-sm text-mute">A chime plays when new material arrives (Logkeeper or a colleague's new receiving). This is saved on this phone or computer only.</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btnGhost} onClick={toggle}>{on ? <Volume2 size={17} /> : <VolumeX size={17} />} Sound is {on ? 'on' : 'off'}</button>
        <button type="button" className={btnGhost} onClick={test}>Test sound</button>
      </div>
      {msg && <p className="text-sm text-mute">{msg}</p>}
    </section>
  );
}
