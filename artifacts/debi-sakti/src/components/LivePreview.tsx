import { useState } from 'react';
import { Link } from 'wouter';
import { Play } from 'lucide-react';
import { kaliPujaEvent } from '../event-calendar';
import { ShareAndDevotion } from '../phase-one/ShareAndDevotion';

export function LivePreview() {
  const [playing, setPlaying] = useState(false);
  return <><div className="page-hero"><div className="wrap">
    <span className="eyebrow">Live experience · coming soon</span><h1>Live from Kalighat · preview</h1>
    <p>{kaliPujaEvent.title} · {kaliPujaEvent.dateLabel}</p>
    <p>No stream, live attendance count, confirmed programme or public prayer feed is connected.</p>
  </div></div><section className="section"><div className="wrap grid grid-2">
    <div><div className="live-screen"><div><span className="tag">SIMULATED PLAYER · NOT LIVE</span>
      <h2 className="serif">A place to gather</h2><p>{playing ? 'Preview selected. No video stream is available.' : 'Player placeholder only.'}</p>
      <button className="btn" onClick={() => setPlaying(value => !value)}><Play size={14}/>{playing ? 'CLOSE PREVIEW' : 'VIEW PLAYER PREVIEW'}</button>
    </div></div><p>Programme, availability and streaming arrangements are unconfirmed. The approved venue is The Hindu Mission, adjacent to Kalighat Temple; no institutional endorsement is implied.</p>
      <Link className="btn btn-outline" href={kaliPujaEvent.href}>BACK TO EVENT</Link></div>
    <ShareAndDevotion title={`${kaliPujaEvent.title} · live preview`} attribution="Date and venue: approved event brief. Streaming and programme unconfirmed."/>
  </div></section></>;
}
