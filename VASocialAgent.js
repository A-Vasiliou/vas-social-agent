'use client'
import { useState } from 'react'

const BRAND = {
  bg: '#0D1B2A',
  card: '#152233',
  cardBorder: '#1E3448',
  primary: '#1C2B3A',
  secondary: '#2E4A6B',
  accent: '#4A90C4',
  accentLight: '#6AAED8',
  accentGlow: 'rgba(74,144,196,0.2)',
  white: '#FFFFFF',
  subtext: '#A8B8C8',
  muted: '#4A6278',
}

const PLATFORMS = {
  instagram: { name: 'Instagram', emoji: '📸', color: '#E1306C' },
  facebook:  { name: 'Facebook',  emoji: '👍', color: '#1877F2' },
  linkedin:  { name: 'LinkedIn',  emoji: '💼', color: '#0A66C2' },
}

const CONTENT_TYPES = [
  { id: 'project_showcase', label: '🏗️ Show Off a Project',   desc: 'Finished or in-progress work' },
  { id: 'team_spotlight',   label: '👷 Spotlight the Team',    desc: 'Feature your crew on site' },
  { id: 'before_after',     label: '✨ Before & After',        desc: 'Transformation reveal' },
  { id: 'tip_advice',       label: '💡 Industry Tip',          desc: 'Share knowledge, build authority' },
  { id: 'milestone',        label: '🏆 Milestone / Win',       desc: 'Celebrate a project win' },
  { id: 'hiring',           label: '📣 We\'re Hiring!',        desc: 'Attract quality tradespeople' },
]

const TONES = [
  { id: 'professional', label: 'Professional', emoji: '👔', desc: 'Polished & corporate' },
  { id: 'casual',       label: 'Casual',       emoji: '😎', desc: 'Friendly & approachable' },
  { id: 'bold',         label: 'Bold',         emoji: '💪', desc: 'Direct & confident' },
]

const CALENDAR_PLAN = [
  { day: 'Mon', type: 'project_showcase', platform: 'linkedin' },
  { day: 'Tue', type: 'tip_advice',       platform: 'instagram' },
  { day: 'Wed', type: 'team_spotlight',   platform: 'facebook' },
  { day: 'Thu', type: 'before_after',     platform: 'instagram' },
  { day: 'Fri', type: 'milestone',        platform: 'linkedin' },
  { day: 'Sat', type: 'project_showcase', platform: 'facebook' },
  { day: 'Sun', type: null,               platform: null },
]

async function callAI(body) {
  const res = await fetch('/api/generate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return res.json()
}

export default function VASocialAgent() {
  const [step, setStep]                   = useState('home')
  const [selectedType, setSelectedType]   = useState(null)
  const [selectedTone, setSelectedTone]   = useState('bold')
  const [projectDetails, setProjectDetails] = useState('')
  const [loading, setLoading]             = useState(false)
  const [posts, setPosts]                 = useState(null)
  const [activeTab, setActiveTab]         = useState('instagram')
  const [copied, setCopied]               = useState(null)
  const [calendarPosts, setCalendarPosts] = useState({})
  const [calendarLoading, setCalendarLoading] = useState(null)

  async function generatePosts() {
    if (!selectedType || !projectDetails.trim()) return
    setLoading(true)
    setPosts(null)
    setStep('results')

    const ct   = CONTENT_TYPES.find(c => c.id === selectedType)
    const tone = TONES.find(t => t.id === selectedTone)

    const prompt = `You are a social media expert for VAS Projects Australia — a professional commercial construction and shopfitting company based in Western Sydney/Penrith. They specialise in retail, medical, hospitality, and office fitouts across Australia. Company tagline: "We Don't See Problems, We See Solutions."

Generate social media posts for: "${ct.label}" — ${ct.desc}
Tone: ${tone.label} — ${tone.desc}
Details: "${projectDetails}"

Return ONLY a valid JSON object, no markdown, no explanation:
{
  "instagram": {
    "caption": "Punchy Instagram caption with line breaks and emojis. Engaging hook first line. End with a call to action.",
    "hashtags": ["vasprojects","shopfitting","commercialfitout","sydneybuilders","fitout","construction","retailfitout","shopfitters","buildinaustralia","westsydney"]
  },
  "facebook": {
    "caption": "Conversational Facebook caption. A bit longer. Tell the story. End with engagement question or CTA.",
    "hashtags": ["vasprojects","shopfitting","commercialfitout","sydney","construction"]
  },
  "linkedin": {
    "caption": "Professional LinkedIn caption. Lead with insight or result. Position VAS Projects as industry leaders. End with professional CTA.",
    "hashtags": ["commercialfitout","shopfitting","constructionaustralia","fitoutspecialists","vasprojects"]
  },
  "tip": "One sharp copywriting tip for this post type. Max 20 words."
}

Make captions genuinely great. Reference real industry context. ${tone.label} tone throughout.`

    try {
      const data = await callAI({
        model: 'claude-opus-4-5',
        max_tokens: 1200,
        messages: [{ role: 'user', content: prompt }],
      })
      const text  = data.content?.find(b => b.type === 'text')?.text || ''
      const clean = text.replace(/```json|```/g, '').trim()
      setPosts(JSON.parse(clean))
    } catch {
      setPosts({ error: true })
    }
    setLoading(false)
  }

  async function generateCalendarPost(day, type, platform) {
    const key = `${day}-${type}-${platform}`
    setCalendarLoading(key)
    const ct = CONTENT_TYPES.find(c => c.id === type)
    const pl = PLATFORMS[platform]

    const prompt = `Social media expert for VAS Projects Australia — commercial shopfitting company, Western Sydney. Write a short ${pl.name} post for: "${ct?.label}". Tagline: "We Don't See Problems, We See Solutions." Return ONLY JSON: {"caption": "...", "hashtags": ["tag1","tag2","tag3","tag4","tag5"]}. Max 120 words. Bold tone. No markdown.`

    try {
      const data  = await callAI({
        model: 'claude-opus-4-5',
        max_tokens: 400,
        messages: [{ role: 'user', content: prompt }],
      })
      const text  = data.content?.find(b => b.type === 'text')?.text || ''
      const clean = text.replace(/```json|```/g, '').trim()
      setCalendarPosts(prev => ({ ...prev, [key]: JSON.parse(clean) }))
    } catch {
      setCalendarPosts(prev => ({ ...prev, [key]: { error: true } }))
    }
    setCalendarLoading(null)
  }

  function copyToClipboard(text, key) {
    navigator.clipboard.writeText(text)
    setCopied(key)
    setTimeout(() => setCopied(null), 2500)
  }

  function fullPost(platform) {
    if (!posts?.[platform]) return ''
    const { caption, hashtags } = posts[platform]
    return `${caption}\n\n${hashtags.map(h => `#${h.replace(/^#/, '')}`).join(' ')}`
  }

  const css = `
    * { box-sizing: border-box; }
    body { margin: 0; }
    .nav-btn { transition: all 0.2s; }
    .nav-btn:hover { background: ${BRAND.secondary} !important; }
    .card-hover { transition: all 0.2s; cursor: pointer; }
    .card-hover:hover { border-color: ${BRAND.accent} !important; background: rgba(74,144,196,0.08) !important; transform: translateY(-1px); }
    .btn-primary { transition: all 0.2s; }
    .btn-primary:hover:not(:disabled) { filter: brightness(1.1); transform: translateY(-1px); }
    .tab-btn { transition: all 0.2s; }
    @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }
    @keyframes spin   { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }
    @keyframes fadeIn { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
    .fade-in { animation: fadeIn 0.35s ease forwards; }
    textarea:focus { outline: none; border-color: ${BRAND.accent} !important; }
  `

  return (
    <div style={{ minHeight: '100vh', background: BRAND.bg, fontFamily: "'Barlow', sans-serif", color: BRAND.white }}>
      <style>{css}</style>

      {/* ── HEADER ── */}
      <div style={{
        background: `linear-gradient(90deg, ${BRAND.primary} 0%, ${BRAND.secondary} 100%)`,
        borderBottom: `2px solid ${BRAND.accent}`,
        padding: '0 20px', height: 64,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        position: 'sticky', top: 0, zIndex: 100,
        boxShadow: '0 4px 24px rgba(0,0,0,0.5)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div style={{
            width: 36, height: 36, background: BRAND.accent, borderRadius: 6,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 20, color: BRAND.white,
          }}>V</div>
          <div>
            <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 16, letterSpacing: 2, lineHeight: 1 }}>VAS PROJECTS</div>
            <div style={{ fontSize: 10, color: BRAND.accent, letterSpacing: 2, fontWeight: 600 }}>SOCIAL MEDIA AGENT</div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          {[
            { id: 'home',     label: 'Home' },
            { id: 'generate', label: '✍️ Create' },
            { id: 'calendar', label: '📅 Schedule' },
          ].map(n => {
            const active = step === n.id || (step === 'results' && n.id === 'generate')
            return (
              <button key={n.id} className="nav-btn"
                onClick={() => { setStep(n.id); if (n.id !== 'results') setPosts(null) }}
                style={{
                  background: active ? BRAND.accent : 'transparent',
                  color: active ? BRAND.white : BRAND.subtext,
                  border: 'none', borderRadius: 6, padding: '7px 13px',
                  fontWeight: 700, fontSize: 13, cursor: 'pointer',
                  fontFamily: "'Barlow', sans-serif",
                }}>
                {n.label}
              </button>
            )
          })}
        </div>
      </div>

      <div style={{ maxWidth: 820, margin: '0 auto', padding: '28px 16px 60px' }}>

        {/* ══ HOME ══ */}
        {step === 'home' && (
          <div className="fade-in">
            <div style={{
              background: `linear-gradient(135deg, ${BRAND.secondary}, ${BRAND.primary})`,
              borderRadius: 16, padding: '40px 32px', marginBottom: 24,
              border: `1px solid ${BRAND.cardBorder}`, position: 'relative', overflow: 'hidden',
            }}>
              <div style={{
                position: 'absolute', top: -40, right: -40, width: 220, height: 220,
                background: BRAND.accentGlow, borderRadius: '50%', filter: 'blur(70px)',
              }} />
              <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 38, lineHeight: 1.1, marginBottom: 14, position: 'relative' }}>
                YOUR SOCIAL MEDIA<br />
                <span style={{ color: BRAND.accent }}>DONE IN 60 SECONDS</span>
              </div>
              <p style={{ color: BRAND.subtext, fontSize: 15, maxWidth: 460, marginBottom: 28, lineHeight: 1.6 }}>
                Tell the AI what's happening on site. It writes captions and hashtags for Instagram, Facebook, and LinkedIn — all at once.
              </p>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <button className="btn-primary" onClick={() => setStep('generate')} style={{
                  background: BRAND.accent, color: BRAND.white, border: 'none',
                  borderRadius: 8, padding: '13px 26px', fontWeight: 700, fontSize: 16,
                  cursor: 'pointer', fontFamily: "'Barlow', sans-serif",
                  boxShadow: '0 4px 16px rgba(74,144,196,0.35)',
                }}>✍️ Create a Post</button>
                <button className="btn-primary" onClick={() => setStep('calendar')} style={{
                  background: 'transparent', color: BRAND.accent, border: `2px solid ${BRAND.accent}`,
                  borderRadius: 8, padding: '13px 26px', fontWeight: 700, fontSize: 16,
                  cursor: 'pointer', fontFamily: "'Barlow', sans-serif",
                }}>📅 Weekly Schedule</button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12, marginBottom: 24 }}>
              {Object.entries(PLATFORMS).map(([k, p]) => (
                <div key={k} style={{
                  background: BRAND.card, borderRadius: 12, padding: '20px 14px',
                  border: `1px solid ${BRAND.cardBorder}`, textAlign: 'center',
                }}>
                  <div style={{ fontSize: 30, marginBottom: 8 }}>{p.emoji}</div>
                  <div style={{ fontWeight: 700, fontSize: 15 }}>{p.name}</div>
                  <div style={{ fontSize: 12, color: BRAND.subtext, marginTop: 4 }}>Auto-adapted captions</div>
                </div>
              ))}
            </div>

            <div style={{ background: BRAND.card, borderRadius: 12, padding: 24, border: `1px solid ${BRAND.cardBorder}` }}>
              <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 20, color: BRAND.accent, marginBottom: 16, letterSpacing: 1 }}>HOW IT WORKS</div>
              {[
                'Pick what you\'re posting about (project, team, tip, etc.)',
                'Type a few words about it — doesn\'t need to be perfect',
                'Hit Generate — AI writes captions for all 3 platforms',
                'Tap Copy → open your social app → paste → post ✅',
              ].map((t, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 14, marginBottom: i < 3 ? 12 : 0 }}>
                  <div style={{
                    width: 28, height: 28, background: BRAND.accent, borderRadius: '50%',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontWeight: 800, fontSize: 13, flexShrink: 0, color: BRAND.white,
                  }}>{i + 1}</div>
                  <div style={{ color: BRAND.subtext, fontSize: 15, paddingTop: 4 }}>{t}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ══ GENERATE ══ */}
        {(step === 'generate') && (
          <div className="fade-in">
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 32, letterSpacing: 1 }}>CREATE A POST</div>
              <div style={{ color: BRAND.subtext, fontSize: 14, marginTop: 4 }}>3 steps. Takes under a minute.</div>
            </div>

            {/* Step 1 */}
            <div style={{ background: BRAND.card, borderRadius: 12, padding: 22, marginBottom: 14, border: `1px solid ${BRAND.cardBorder}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <div style={{ width: 26, height: 26, background: BRAND.accent, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, color: BRAND.white }}>1</div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>What are you posting about?</div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {CONTENT_TYPES.map(ct => (
                  <div key={ct.id} className="card-hover" onClick={() => setSelectedType(ct.id)} style={{
                    background: selectedType === ct.id ? BRAND.accentGlow : BRAND.primary,
                    border: `2px solid ${selectedType === ct.id ? BRAND.accent : BRAND.cardBorder}`,
                    borderRadius: 10, padding: '12px 14px',
                  }}>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{ct.label}</div>
                    <div style={{ color: BRAND.subtext, fontSize: 12, marginTop: 3 }}>{ct.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Step 2 */}
            <div style={{ background: BRAND.card, borderRadius: 12, padding: 22, marginBottom: 14, border: `1px solid ${BRAND.cardBorder}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <div style={{ width: 26, height: 26, background: BRAND.accent, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, color: BRAND.white }}>2</div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>Give the AI some details</div>
              </div>
              <div style={{ color: BRAND.subtext, fontSize: 13, marginBottom: 14 }}>
                Anything works — e.g. "Finished a café fitout in Parramatta, 3 weeks, client was stoked"
              </div>
              <textarea value={projectDetails} onChange={e => setProjectDetails(e.target.value)}
                placeholder="What happened? Where? Any details worth mentioning? Just type it like you'd tell a mate."
                rows={5}
                style={{
                  width: '100%', background: BRAND.primary, border: `2px solid ${BRAND.cardBorder}`,
                  borderRadius: 8, color: BRAND.white, fontSize: 15, padding: 14,
                  fontFamily: "'Barlow', sans-serif", resize: 'vertical',
                  transition: 'border-color 0.2s',
                }}
              />
            </div>

            {/* Step 3 */}
            <div style={{ background: BRAND.card, borderRadius: 12, padding: 22, marginBottom: 22, border: `1px solid ${BRAND.cardBorder}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                <div style={{ width: 26, height: 26, background: BRAND.accent, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 13, color: BRAND.white }}>3</div>
                <div style={{ fontWeight: 700, fontSize: 16 }}>Pick a tone</div>
              </div>
              <div style={{ display: 'flex', gap: 10 }}>
                {TONES.map(t => (
                  <div key={t.id} className="card-hover" onClick={() => setSelectedTone(t.id)} style={{
                    flex: 1, background: selectedTone === t.id ? BRAND.accentGlow : BRAND.primary,
                    border: `2px solid ${selectedTone === t.id ? BRAND.accent : BRAND.cardBorder}`,
                    borderRadius: 10, padding: '13px 10px', textAlign: 'center',
                  }}>
                    <div style={{ fontSize: 24 }}>{t.emoji}</div>
                    <div style={{ fontWeight: 700, fontSize: 14, marginTop: 6 }}>{t.label}</div>
                    <div style={{ color: BRAND.subtext, fontSize: 12, marginTop: 3 }}>{t.desc}</div>
                  </div>
                ))}
              </div>
            </div>

            <button className="btn-primary" onClick={generatePosts}
              disabled={!selectedType || !projectDetails.trim()}
              style={{
                width: '100%', padding: 17,
                background: selectedType && projectDetails.trim() ? BRAND.accent : BRAND.muted,
                color: BRAND.white, border: 'none', borderRadius: 12,
                fontSize: 18, fontWeight: 800, cursor: selectedType && projectDetails.trim() ? 'pointer' : 'not-allowed',
                fontFamily: "'Barlow Condensed', sans-serif", letterSpacing: 2,
                boxShadow: selectedType && projectDetails.trim() ? '0 4px 20px rgba(74,144,196,0.3)' : 'none',
              }}>
              🚀 GENERATE MY POSTS
            </button>
            {(!selectedType || !projectDetails.trim()) && (
              <div style={{ textAlign: 'center', color: BRAND.muted, fontSize: 13, marginTop: 10 }}>
                {!selectedType ? '← Pick a post type above first' : '← Add some details above first'}
              </div>
            )}
          </div>
        )}

        {/* ══ RESULTS ══ */}
        {step === 'results' && (
          <div className="fade-in">
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 24 }}>
              <button onClick={() => { setStep('generate'); setPosts(null); setLoading(false) }} style={{
                background: BRAND.card, border: `1px solid ${BRAND.cardBorder}`, color: BRAND.subtext,
                borderRadius: 8, padding: '7px 14px', cursor: 'pointer', fontSize: 13,
              }}>← Back</button>
              <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 26, letterSpacing: 1 }}>
                {loading ? 'WRITING YOUR POSTS...' : 'YOUR POSTS ARE READY'}
              </div>
            </div>

            {loading && (
              <div style={{ textAlign: 'center', padding: '60px 20px' }}>
                <div style={{ fontSize: 48, display: 'inline-block', animation: 'spin 1.5s linear infinite' }}>⚙️</div>
                <div style={{ color: BRAND.accent, fontSize: 22, fontWeight: 800, fontFamily: "'Barlow Condensed', sans-serif", letterSpacing: 1, marginTop: 20 }}>AI IS WRITING...</div>
                <div style={{ color: BRAND.subtext, fontSize: 14, marginTop: 8 }}>Crafting captions for Instagram, Facebook & LinkedIn</div>
                <div style={{ display: 'flex', justifyContent: 'center', gap: 6, marginTop: 24 }}>
                  {[0, 1, 2].map(i => (
                    <div key={i} style={{ width: 8, height: 8, background: BRAND.accent, borderRadius: '50%', animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite` }} />
                  ))}
                </div>
              </div>
            )}

            {posts?.error && (
              <div style={{ background: '#2a1218', border: '1px solid #c0392b', borderRadius: 12, padding: 32, textAlign: 'center' }}>
                <div style={{ fontSize: 40 }}>⚠️</div>
                <div style={{ color: '#e74c3c', fontWeight: 700, marginTop: 12 }}>Something went wrong. Try again.</div>
                <button onClick={() => { setStep('generate'); setPosts(null) }} style={{ marginTop: 16, background: BRAND.accent, color: BRAND.white, border: 'none', borderRadius: 8, padding: '10px 24px', cursor: 'pointer', fontWeight: 700 }}>← Go Back</button>
              </div>
            )}

            {posts && !posts.error && !loading && (
              <>
                {posts.tip && (
                  <div style={{
                    background: BRAND.accentGlow, border: `1px solid ${BRAND.accent}44`,
                    borderRadius: 10, padding: '14px 18px', marginBottom: 22,
                    display: 'flex', gap: 12, alignItems: 'flex-start',
                  }}>
                    <span style={{ fontSize: 20 }}>💡</span>
                    <div>
                      <span style={{ fontWeight: 800, color: BRAND.accent, fontSize: 12, letterSpacing: 1, fontFamily: "'Barlow Condensed', sans-serif" }}>PRO TIP — </span>
                      <span style={{ color: BRAND.subtext, fontSize: 14 }}>{posts.tip}</span>
                    </div>
                  </div>
                )}

                <div style={{ display: 'flex', gap: 0, marginBottom: 18, background: BRAND.primary, borderRadius: 10, padding: 4 }}>
                  {Object.entries(PLATFORMS).map(([key, p]) => (
                    <button key={key} className="tab-btn" onClick={() => setActiveTab(key)} style={{
                      flex: 1, padding: '10px',
                      background: activeTab === key ? p.color : 'transparent',
                      color: activeTab === key ? BRAND.white : BRAND.subtext,
                      border: 'none', borderRadius: 8, fontWeight: 700, fontSize: 15,
                      cursor: 'pointer', fontFamily: "'Barlow', sans-serif",
                    }}>
                      {p.emoji} {p.name}
                    </button>
                  ))}
                </div>

                {Object.entries(PLATFORMS).map(([key, p]) =>
                  activeTab === key && posts[key] ? (
                    <div key={key} className="fade-in">
                      <div style={{ background: BRAND.card, borderRadius: 12, padding: 22, border: `1px solid ${p.color}44`, marginBottom: 14 }}>
                        <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700, color: p.color, fontSize: 12, marginBottom: 12, letterSpacing: 2 }}>
                          {p.emoji} CAPTION
                        </div>
                        <div style={{ fontSize: 15, lineHeight: 1.8, whiteSpace: 'pre-line', marginBottom: 22, color: BRAND.white }}>
                          {posts[key].caption}
                        </div>
                        <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 700, color: p.color, fontSize: 12, marginBottom: 12, letterSpacing: 2 }}>
                          # HASHTAGS
                        </div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                          {posts[key].hashtags?.map(tag => (
                            <span key={tag} style={{
                              background: `${p.color}18`, color: p.color,
                              borderRadius: 6, padding: '4px 10px', fontSize: 13, fontWeight: 600,
                              border: `1px solid ${p.color}44`,
                            }}>
                              #{tag.replace(/^#/, '')}
                            </span>
                          ))}
                        </div>
                      </div>

                      <button className="btn-primary" onClick={() => copyToClipboard(fullPost(key), key)} style={{
                        width: '100%', padding: 16, borderRadius: 12,
                        background: copied === key ? '#1a6b3a' : BRAND.accent,
                        color: BRAND.white, border: 'none', fontWeight: 800, fontSize: 16,
                        cursor: 'pointer', fontFamily: "'Barlow Condensed', sans-serif",
                        letterSpacing: 1.5, transition: 'background 0.3s',
                      }}>
                        {copied === key ? '✅ COPIED — PASTE INTO YOUR APP' : `📋 COPY ${p.name.toUpperCase()} POST`}
                      </button>
                      <div style={{ color: BRAND.muted, fontSize: 12, textAlign: 'center', marginTop: 8 }}>
                        Tap Copy → Open {p.name} → Paste → Post ✅
                      </div>
                    </div>
                  ) : null
                )}
              </>
            )}
          </div>
        )}

        {/* ══ CALENDAR ══ */}
        {step === 'calendar' && (
          <div className="fade-in">
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 32, letterSpacing: 1 }}>WEEKLY POSTING SCHEDULE</div>
              <div style={{ color: BRAND.subtext, fontSize: 14, marginTop: 4 }}>A ready-made plan for VAS Projects. Tap any day to generate the post.</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {CALENDAR_PLAN.map(({ day, type, platform }) => {
                const key = `${day}-${type}-${platform}`
                const ct  = CONTENT_TYPES.find(c => c.id === type)
                const pl  = platform ? PLATFORMS[platform] : null
                const calPost = calendarPosts[key]
                const isLoading = calendarLoading === key

                return (
                  <div key={day} style={{ background: BRAND.card, borderRadius: 12, border: `1px solid ${BRAND.cardBorder}`, overflow: 'hidden' }}>
                    <div style={{ display: 'flex', alignItems: 'center', padding: '16px 18px', gap: 14 }}>
                      <div style={{
                        width: 52, height: 52, background: type ? BRAND.secondary : BRAND.primary,
                        borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center',
                        flexShrink: 0, border: `1px solid ${type ? BRAND.accent + '55' : BRAND.cardBorder}`,
                      }}>
                        <span style={{ fontFamily: "'Barlow Condensed', sans-serif", fontWeight: 800, fontSize: 13, color: BRAND.accent, letterSpacing: 1 }}>{day}</span>
                      </div>
                      <div style={{ flex: 1 }}>
                        {type ? (
                          <>
                            <div style={{ fontWeight: 700, fontSize: 15, marginBottom: 6 }}>{ct?.label}</div>
                            <span style={{ fontSize: 12, color: pl?.color, fontWeight: 700, background: `${pl?.color}18`, padding: '3px 10px', borderRadius: 6, border: `1px solid ${pl?.color}44` }}>
                              {pl?.emoji} {pl?.name}
                            </span>
                          </>
                        ) : (
                          <div style={{ color: BRAND.muted, fontStyle: 'italic', fontSize: 14 }}>Rest day 🔋</div>
                        )}
                      </div>
                      {type && !calPost && (
                        <button className="btn-primary"
                          onClick={() => generateCalendarPost(day, type, platform)}
                          disabled={isLoading}
                          style={{
                            background: isLoading ? BRAND.muted : BRAND.accent,
                            color: BRAND.white, border: 'none', borderRadius: 8,
                            padding: '9px 16px', fontWeight: 700, fontSize: 13,
                            cursor: isLoading ? 'not-allowed' : 'pointer',
                            fontFamily: "'Barlow', sans-serif", flexShrink: 0,
                          }}>
                          {isLoading ? 'Writing...' : '✍️ Generate'}
                        </button>
                      )}
                      {calPost && !calPost.error && (
                        <button onClick={() => copyToClipboard(`${calPost.caption}\n\n${calPost.hashtags?.map(h => `#${h.replace(/^#/, '')}`).join(' ')}`, key)} style={{
                          background: copied === key ? '#1a6b3a' : BRAND.secondary,
                          color: BRAND.white, border: 'none', borderRadius: 8,
                          padding: '9px 16px', fontWeight: 700, fontSize: 13,
                          cursor: 'pointer', fontFamily: "'Barlow', sans-serif", flexShrink: 0,
                          transition: 'background 0.3s',
                        }}>
                          {copied === key ? '✅ Copied!' : '📋 Copy'}
                        </button>
                      )}
                    </div>
                    {calPost && !calPost.error && (
                      <div className="fade-in" style={{ borderTop: `1px solid ${BRAND.cardBorder}`, padding: '16px 18px', background: BRAND.primary }}>
                        <div style={{ fontSize: 14, lineHeight: 1.8, whiteSpace: 'pre-line', marginBottom: 12 }}>{calPost.caption}</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {calPost.hashtags?.map(tag => (
                            <span key={tag} style={{ background: BRAND.accentGlow, color: BRAND.accent, borderRadius: 6, padding: '2px 8px', fontSize: 12, fontWeight: 600 }}>
                              #{tag.replace(/^#/, '')}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        )}
      </div>

      <div style={{ borderTop: `1px solid ${BRAND.cardBorder}`, padding: '14px 24px', textAlign: 'center', color: BRAND.muted, fontSize: 12, background: BRAND.primary }}>
        VAS Projects Australia — Social Media Agent &nbsp;·&nbsp; vasprojects.com.au
      </div>
    </div>
  )
}
