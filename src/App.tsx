import { useEffect, useRef, useState } from 'react'
import { AudioLines, BellRing, Code2, Download, FlaskConical, FolderOpen, Settings2 } from 'lucide-react'
import { presets, type Score } from './bells/model'
import { mountChoir } from './runtime/widget'
import { readDraft, saveDraft } from './studio/project'
import { AudioDialog, ExportDialog, MixerDialog, ProjectDialog, SettingsDialog, TestDialog } from './ui/Dialogs'

type Panel = 'project' | 'test' | 'export' | 'settings' | 'mixer' | 'audio'

export default function App() {
  const [score, setScore] = useState<Score>(readDraft)
  const [panel, setPanel] = useState<Panel | null>(null)
  const initial = useRef(score)
  const surface = useRef<HTMLDivElement>(null)
  const widget = useRef<ReturnType<typeof mountChoir>>(null)
  const close = () => setPanel(null)

  useEffect(() => {
    const mounted = mountChoir(surface.current!, initial.current, { studio: true, onChange: setScore })
    widget.current = mounted
    return () => { mounted.destroy(); widget.current = null }
  }, [])

  useEffect(() => {
    widget.current?.update(score)
    saveDraft(score)
  }, [score])

  function open(next: Panel) {
    widget.current?.pause()
    setPanel(next)
  }

  function load(next: Score) {
    widget.current?.rewind()
    setScore(next)
  }

  return <>
    <header className="topbar">
      <div className="topbar-inner">
        <div className="brand">
          <span className="brand-mark"><BellRing size={21} aria-hidden="true" /></span>
          <h1>New Year <span>Bell Choir Studio</span></h1>
        </div>
        <div className="top-actions">
          <button type="button" className="button quiet" onClick={() => open('project')}>
            <FolderOpen size={17} aria-hidden="true" /> Project
          </button>
          <button type="button" className="button" onClick={() => open('test')}>
            <FlaskConical size={17} aria-hidden="true" /> Test embed
          </button>
          <button type="button" className="button primary" onClick={() => open('export')}>
            <Code2 size={17} aria-hidden="true" /> Export code
          </button>
        </div>
      </div>
    </header>
    <main className="workspace">
      <div className="score-heading">
        <div><h2>{score.title}</h2>{score.greeting && <p>{score.greeting}</p>}</div>
        <div className="score-actions">
          <select aria-label="Load score preset" value="" onChange={event => {
            if (event.currentTarget.value) load(presets[Number(event.currentTarget.value) - 1])
          }}>
            <option value="">Load a score</option>
            {presets.map((preset, index) => <option key={preset.title} value={index + 1}>
              {index === presets.length - 1 ? 'Blank score' : preset.title}
            </option>)}
          </select>
          <button type="button" className="button" onClick={() => open('mixer')}><AudioLines size={17} aria-hidden="true" /> Mixer</button>
          <button type="button" className="button" onClick={() => open('audio')}><Download size={17} aria-hidden="true" /> Render WAV</button>
          <button type="button" className="icon-button" aria-label="Score settings" title="Score settings" onClick={() => open('settings')}>
            <Settings2 size={17} aria-hidden="true" />
          </button>
        </div>
      </div>
      <div ref={surface} />
    </main>
    {panel === 'settings' && <SettingsDialog score={score} close={close} change={setScore} />}
    {panel === 'mixer' && <MixerDialog score={score} close={close} change={setScore} strike={index => widget.current?.strike(index)} />}
    {panel === 'audio' && <AudioDialog score={score} close={close} />}
    {panel === 'project' && <ProjectDialog score={score} close={close} load={load} />}
    {panel === 'test' && <TestDialog score={score} close={close} />}
    {panel === 'export' && <ExportDialog score={score} close={close} />}
  </>
}
