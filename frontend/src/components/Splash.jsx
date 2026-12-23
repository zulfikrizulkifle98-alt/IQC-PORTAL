/* Shown while the portal starts up and checks the sign-in. */
export default function Splash({ text = 'Loading the portal' }) {
  return (
    <div className="splash" role="status" aria-live="polite">
      <div className="splash-ring"><i /><span>IQC</span></div>
      <div className="splash-text">{text}<span className="busy-dots"><b /><b /><b /></span></div>
    </div>
  );
}
