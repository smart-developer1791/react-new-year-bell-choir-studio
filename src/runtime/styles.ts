export const choirStyles = `
  :host { all: initial; display: block; min-width: 0; color-scheme: dark; }
  *, *::before, *::after { box-sizing: border-box; }
  .instrument {
    container: bell-choir / inline-size;
    color: #f3ecd9;
    background: #232826;
    border: 1px solid #736554;
    border-radius: 13px;
    overflow: hidden;
    font: 400 .9375rem / 1.45 system-ui, sans-serif;
  }
  .widget-head { padding: 15px 19px; background: #263231; border-bottom: 1px solid #6c604d; }
  .widget-head h2 { margin: 0; font: 700 clamp(1.3rem, 3.8cqi, 2rem) / 1.08 Georgia, serif; overflow-wrap: anywhere; }
  .widget-head p { margin: 5px 0 0; color: #e2d7bf; }
  .cabinet {
    display: grid;
    grid-template-columns: minmax(0, .66fr) minmax(0, 1.72fr) minmax(0, .73fr);
    gap: clamp(5px, 1.35cqi, 17px);
    align-items: center;
    padding: 12px clamp(9px, 3cqi, 35px) 13px;
    background:
      radial-gradient(ellipse at 42% 28%, #324745 0%, #23302f 48%, #192220 100%),
      #253131;
  }
  .voice-panel, .bar-panel { display: grid; gap: 14px; align-content: center; min-width: 0; }
  .tempo {
    display: grid; gap: 4px; padding: 10px 11px; border: 1px solid #756951; border-radius: 7px;
    background: linear-gradient(160deg, #253632, #111e1c); box-shadow: inset 0 1px 5px #0e1716, 0 1px 0 #b5a28845;
  }
  .tempo strong { color: #f4d197; font: 650 clamp(1.25rem, 3.6cqi, 2.45rem) / 1.1 ui-monospace, monospace; font-variant-numeric: tabular-nums; }
  .tempo span, .readout { color: #d3ddc7; font: 580 .81rem / 1.25 ui-monospace, monospace; }
  .volume { display: grid; gap: 4px; color: #ecdfc8; font-size: .86rem; font-weight: 650; min-width: 0; }
  input { margin: 0; accent-color: #e4ba83; width: 100%; }
  button, input { font: inherit; }
  button { cursor: pointer; color: inherit; }
  button:focus-visible, input:focus-visible, canvas:focus-visible { outline: 2px solid #edc994; outline-offset: 3px; }
  .wheel { width: min(100%, 533px); margin-inline: auto; position: relative; aspect-ratio: 1; }
  .dial { width: 100%; height: 100%; display: block; border-radius: 50%; touch-action: manipulation; cursor: pointer; }
  .dial:focus-visible { outline-offset: -2px; }
  .hub {
    position: absolute; inset: 50% auto auto 50%; transform: translate(-50%, -50%);
    width: 19%; aspect-ratio: 1; border-radius: 50%; border: 1px solid #a68b66;
    display: grid; place-items: center; align-content: center; gap: 2px; padding: 0;
    background: radial-gradient(circle at 35% 22%, #ffe6b7, #bb905c 84%);
    box-shadow: 0 5px 12px #080c09a6, inset 0 1px #fff3ccbd, inset 0 0 10px #ffe4a24d;
    color: #292719; font-weight: 790; line-height: 1.08; font-size: clamp(.62rem, 1.42cqi, 1rem);
  }
  .hub:hover { filter: brightness(1.12); }
  .hub-glyph { font-size: clamp(.8rem, 2.8cqi, 1.48rem); line-height: 1; }
  .bar-buttons, .bar-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; }
  .button {
    background: #283b35; border: 1px solid #778574; border-radius: 5px;
    min-height: 33px; white-space: nowrap; padding: 5px 8px; color: #f3e7d0;
    font-weight: 650; font-size: .84rem;
  }
  .button:hover:not(:disabled) { background: #354c40; border-color: #c4b38d; }
  button:disabled { opacity: .46; cursor: default; }
  .bar-buttons button[aria-pressed="true"] { border-color: #ddb985; color: #1b2b21; background: #e2c697; }
  .keys {
    display: grid; grid-template-columns: repeat(6,minmax(0,1fr)); gap: 6px; padding: 10px 12px;
    border-block-start: 1px solid #6e6a51;
    background: linear-gradient(#1e2b27, #25342e);
  }
  .bell-key {
    min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center;
    gap: 0 6px; text-align: left; padding: 5px 9px;
    background: #2b3c35; border: 1px solid #556d5e; border-radius: 6px;
    box-shadow: inset 0 1px 1px #a4baa82b, 0 2px 3px #0d161240;
  }
  .bell-key:hover, .bell-key[data-ring="true"] {
    background: #435448; border-color: var(--color); box-shadow: inset 0 0 10px #c6aa7c2d, 0 0 10px #d9b68645;
  }
  .bell-key canvas { grid-row: span 2; display: block; width: min(100%, 67px); height: auto; margin-inline: auto; }
  .bell-key strong { color: var(--color); font-size: .96rem; font-weight: 760; }
  .bell-key kbd { color: #e4ddd0; font: 600 .72rem / 1.3 ui-monospace, monospace; text-align: right; }
  .hint-row {
    display: flex; justify-content: space-between; flex-wrap: wrap; gap: 5px 12px; min-height: 34px;
    color: #e5d6be; background: #1c2925; padding: 6px 12px; font-size: .82rem;
  }
  .cell-status { color: #f1d49f; }
  .audio-error { margin: 0; padding: 5px 12px 9px; color: #f7b393; font-size: .86rem; }
  [hidden] { display: none !important; }
  @container bell-choir (max-width: 690px) {
    .cabinet { grid-template-columns: 1fr 1fr; gap: 8px 11px; padding: 8px 10px 10px; align-items: start; }
    .wheel { grid-column: 1 / -1; grid-row: 1; width: min(100%, 450px); }
    .voice-panel, .bar-panel { gap: 6px; }
    .tempo { padding: 6px 7px; }
    .keys { grid-template-columns: repeat(3,minmax(0,1fr)); padding: 8px; gap: 5px; }
    .bell-key canvas { width: min(100%, 53px); }
    .hub { font-size: clamp(.69rem, 3.2cqi, .94rem); }
    .hub-glyph { font-size: clamp(.92rem, 4.7cqi, 1.32rem); }
    .button { min-height: 31px; padding-inline: 5px; }
  }
  @container bell-choir (max-width: 360px) {
    .tempo span { font-size: .73rem; }
    .bar-actions { gap: 4px; }
    .bar-actions .button { font-size: .78rem; padding-inline: 4px; }
  }
`
