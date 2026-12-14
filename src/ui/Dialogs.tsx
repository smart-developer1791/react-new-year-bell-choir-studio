import { useEffect, useRef, useState, type ReactNode } from 'react'
import { BellRing, Copy, FileDown, Upload, X } from 'lucide-react'
import { scriptFile } from '../runtime/integration'
import { colors, normalize, pitchName, timbres, type Bell, type Score, type Timbre } from '../bells/model'
import { phraseLength, tickTime } from '../bells/timing'
import { renderWav } from '../bells/wav'
import { download, embedSnippet, makeScript, scriptPath, targetId, testPage } from '../studio/export'
import { packProject, unpackProject } from '../studio/project'

type Props = { score: Score; close: () => void }

function Dialog({ title, children, close, wide }: {
  title: string; children: ReactNode; close: () => void; wide?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal() }, [])
  return <dialog ref={ref} aria-labelledby="dialog-title" className={wide ? 'dialog wide' : 'dialog'} onCancel={close}>
    <header className="dialog-header">
      <h2 id="dialog-title">{title}</h2>
      <button className="icon-button" type="button" onClick={close} aria-label="Close dialog">
        <X size={20} aria-hidden="true" />
      </button>
    </header>
    {children}
  </dialog>
}

export function SettingsDialog({ score, close, change }: Props & { change: (score: Score) => void }) {
  const [draft, setDraft] = useState(score)
  const valid = draft.title.trim() && draft.bpm >= 48 && draft.bpm <= 168
  return <Dialog title="Score settings" close={close}>
    <form className="dialog-body" onSubmit={event => {
      event.preventDefault()
      if (!valid) return
      change(normalize(draft))
      close()
    }}>
      <label className="field">Score title
        <input required maxLength={64} value={draft.title} onChange={event => setDraft({ ...draft, title: event.currentTarget.value })} />
      </label>
      <label className="field">Greeting
        <textarea rows={2} maxLength={110} value={draft.greeting} onChange={event => setDraft({ ...draft, greeting: event.currentTarget.value })} />
      </label>
      <div className="trio">
        <label className="field">Tempo (BPM)
          <input required type="number" min="48" max="168" value={Number.isFinite(draft.bpm) ? draft.bpm : ''}
            onChange={event => setDraft({ ...draft, bpm: event.currentTarget.valueAsNumber })} />
        </label>
        <div className="field">
          <label htmlFor="score-meter">Meter</label>
          <select id="score-meter" value={draft.steps} onChange={event => setDraft({ ...draft, steps: Number(event.currentTarget.value) as Score['steps'] })}>
            <option value="16">4/4</option>
            <option value="12">3/4</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor="score-bars">Bars</label>
          <select id="score-bars" value={draft.bars} onChange={event => setDraft({ ...draft, bars: Number(event.currentTarget.value) as Score['bars'] })}>
            <option value="1">1 bar</option>
            <option value="2">2 bars</option>
            <option value="4">4 bars</option>
          </select>
        </div>
      </div>
      <div className="pair">
        <div className="field">
          <label htmlFor="score-swing">Swing <span className="muted">{Math.round(draft.swing * 100)}%</span></label>
          <input id="score-swing" type="range" min="0" max=".4" step=".01" value={draft.swing}
            onChange={event => setDraft({ ...draft, swing: Number(event.currentTarget.value) })} />
        </div>
        <div className="field">
          <label htmlFor="score-room">Room <span className="muted">{Math.round(draft.space * 100)}%</span></label>
          <input id="score-room" type="range" min="0" max=".78" step=".01" value={draft.space}
            onChange={event => setDraft({ ...draft, space: Number(event.currentTarget.value) })} />
        </div>
      </div>
      <label className="check"><input type="checkbox" checked={draft.loop} onChange={event => setDraft({ ...draft, loop: event.currentTarget.checked })} />
        Repeat the phrase
      </label>
      <label className="check"><input type="checkbox" checked={draft.remix} onChange={event => setDraft({ ...draft, remix: event.currentTarget.checked })} />
        Let website visitors edit the score
      </label>
      {(draft.bars < score.bars || draft.steps < score.steps) && <p className="muted" role="status">
        Applying this setting will remove hits outside the new bar or step count.
      </p>}
      <div className="dialog-actions">
        <button className="button primary" type="submit" disabled={!valid}>Apply settings</button>
      </div>
    </form>
  </Dialog>
}

export function MixerDialog({ score, close, change, strike }: Props & {
  change: (score: Score) => void; strike: (index: number) => void
}) {
  const [index, setIndex] = useState(0)
  const bell = score.bells[index]
  function patch(next: Partial<Bell>) {
    change({ ...score, bells: score.bells.map((voice, i) => i === index ? { ...voice, ...next } : voice) })
  }

  return <Dialog title="Bell mixer" close={close}>
    <div className="dialog-body">
      <div className="voice-list" role="group" aria-label="Bell channels">
        {score.bells.map((voice, pick) => <button key={pick} type="button" className="button voice-tab" aria-pressed={pick === index}
          aria-label={'Edit bell ' + (pick + 1)} onClick={() => setIndex(pick)}>
          <span style={{ backgroundColor: colors[pick] }} aria-hidden="true" /> {pitchName(voice.note)}
        </button>)}
      </div>
      <div className="pair">
        <div className="field">
          <label htmlFor="bell-note">Pitch</label>
          <select id="bell-note" value={bell.note} onChange={event => patch({ note: Number(event.currentTarget.value) })}>
            {Array.from({ length: 41 }, (_, i) => <option value={i + 48} key={i}>{pitchName(i + 48)}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="bell-timbre">Timbre</label>
          <select id="bell-timbre" value={bell.timbre} onChange={event => patch({ timbre: event.currentTarget.value as Timbre })}>
            {Object.entries(timbres).map(([key, title]) => <option value={key} key={key}>{title}</option>)}
          </select>
        </div>
      </div>
      <div className="pair">
        <div className="field">
          <label htmlFor="bell-level">Level <span className="muted">{Math.round(bell.gain * 100)}%</span></label>
          <input id="bell-level" type="range" min="0" max="1" step=".01" value={bell.gain}
            onChange={event => patch({ gain: Number(event.currentTarget.value) })} />
        </div>
        <div className="field">
          <label htmlFor="bell-pan">Pan <span className="muted">{bell.pan.toFixed(2)}</span></label>
          <input id="bell-pan" type="range" min="-1" max="1" step=".01" value={bell.pan}
            onChange={event => patch({ pan: Number(event.currentTarget.value) })} />
        </div>
      </div>
      <div className="dialog-actions">
        <label className="check"><input type="checkbox" checked={bell.muted} onChange={event => patch({ muted: event.currentTarget.checked })} />
          Mute in score
        </label>
        <label className="check"><input type="checkbox" checked={bell.solo} onChange={event => patch({ solo: event.currentTarget.checked })} />
          Solo in score
        </label>
      </div>
      <div className="dialog-actions">
        <button type="button" className="button primary" onClick={() => strike(index)}><BellRing size={16} aria-hidden="true" /> Audition bell</button>
      </div>
    </div>
  </Dialog>
}

export function AudioDialog({ score, close }: Props) {
  const [cycles, setCycles] = useState(1)
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  return <Dialog title="Render stereo WAV" close={close}>
    <div className="dialog-body">
      <div className="field">
        <label htmlFor="wav-cycles">Phrases to render</label>
        <select id="wav-cycles" value={cycles} onChange={event => setCycles(Number(event.currentTarget.value))}>
          <option value="1">1 phrase</option><option value="2">2 phrases</option><option value="4">4 phrases</option>
        </select>
      </div>
      <p className="muted">{tickTime(score, phraseLength(score) * cycles).toFixed(1)} seconds of music plus the bell decay.</p>
      <div className="dialog-actions">
        <button type="button" className="button primary" disabled={busy} onClick={async () => {
          setBusy(true)
          setProblem('')
          try {
            const wav = await renderWav(score, cycles)
            const url = URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }))
            const anchor = document.createElement('a')
            anchor.href = url
            anchor.download = 'bell-choir.wav'
            anchor.click()
            setTimeout(() => URL.revokeObjectURL(url), 10_000)
          } catch (error) {
            setProblem(error instanceof Error ? error.message : 'The WAV could not be rendered.')
          } finally {
            setBusy(false)
          }
        }}><FileDown size={17} aria-hidden="true" /> {busy ? 'Rendering…' : 'Download WAV'}</button>
      </div>
      {problem && <p className="error" role="alert">{problem}</p>}
    </div>
  </Dialog>
}

export function ProjectDialog({ score, close, load }: Props & { load: (score: Score) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [error, setError] = useState('')
  return <Dialog title="Project files" close={close}>
    <div className="dialog-body">
      <p>Save the score, bell tuning, and widget settings, or open a project you saved earlier.</p>
      <div className="dialog-actions">
        <button className="button primary" onClick={() => download(packProject(score), 'application/json', 'bell-choir.project.json')}>
          <FileDown size={17} aria-hidden="true" /> Download project JSON
        </button>
        <button className="button" onClick={() => input.current?.click()}><Upload size={17} aria-hidden="true" /> Open JSON</button>
        <input ref={input} type="file" accept=".json,application/json" hidden aria-label="Open project JSON"
          onChange={async event => {
            const file = event.currentTarget.files?.[0]
            event.currentTarget.value = ''
            if (!file) return
            try {
              if (file.size > 200_000) throw new Error('Choose a project JSON file under 200 KB.')
              load(unpackProject(await file.text()))
              close()
            } catch (problem) {
              setError(problem instanceof SyntaxError ? 'The file could not be read as JSON.' :
                problem instanceof Error ? problem.message : 'The project could not be opened.')
            }
          }} />
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  </Dialog>
}

export function ExportDialog({ score, close }: Props) {
  const [path, setPath] = useState(scriptPath)
  const [id, setId] = useState(targetId)
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const code = useRef<HTMLTextAreaElement>(null)
  let snippet = ''
  let issue = ''
  try { snippet = embedSnippet(path, id) } catch (problem) { issue = (problem as Error).message }

  return <Dialog title="Export website widget" close={close}>
    <div className="dialog-body">
      <p>Download your playable choir, upload the JavaScript file to your site, and paste the embed code where the instrument should appear.</p>
      <div className="pair">
        <label className="field">Script path or URL
          <input value={path} onChange={event => { setPath(event.currentTarget.value); setStatus('') }} />
        </label>
        <label className="field">Element ID
          <input value={id} onChange={event => { setId(event.currentTarget.value); setStatus('') }} />
        </label>
      </div>
      <label className="field">Embed code
        <textarea readOnly ref={code} rows={4} className="code" value={snippet} />
      </label>
      <div className="dialog-actions">
        <button className="button primary" disabled={busy} onClick={async () => {
          setBusy(true)
          setError('')
          try { download(await makeScript(score), 'text/javascript', scriptFile) }
          catch (problem) { setError((problem as Error).message) }
          finally { setBusy(false) }
        }}><FileDown size={17} aria-hidden="true" /> {busy ? 'Preparing…' : 'Download JS'}</button>
        <button className="button" disabled={!snippet} onClick={async () => {
          try {
            await navigator.clipboard.writeText(snippet)
            setStatus('Embed code copied.')
          } catch {
            code.current?.focus()
            code.current?.select()
            setStatus('Embed code selected for copying.')
          }
        }}><Copy size={17} aria-hidden="true" /> Copy embed code</button>
      </div>
      {(issue || error) && <p className="error" role="alert">{issue || error}</p>}
      {status && <p className="muted" role="status">{status}</p>}
    </div>
  </Dialog>
}

export function TestDialog({ score, close }: Props) {
  const [page, setPage] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    let active = true
    void makeScript(score).then(script => {
      if (active) setPage(testPage(script))
    }).catch(problem => {
      if (active) setError(problem.message)
    })
    return () => { active = false }
  }, [score])

  return <Dialog title="Test on a plain HTML page" close={close} wide>
    <div className="dialog-body">
      <div className="test-toolbar">
        <p>Ring the bells, try the host controls, or download this page to test offline.</p>
        <button className="button" disabled={!page}
          onClick={() => download(page, 'text/html', 'bell-choir-test.html')}>
          <FileDown size={17} aria-hidden="true" /> Download test HTML
        </button>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      {!error && !page && <p role="status">Preparing the test page…</p>}
      {page && <iframe className="test-frame" title="Standalone bell choir test" srcDoc={page} sandbox="allow-scripts allow-downloads" />}
    </div>
  </Dialog>
}
