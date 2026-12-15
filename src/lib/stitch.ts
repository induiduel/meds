import styles from './stitchStyles'
import selection from './stitchK3.json'

type Mode = 1 | 2 | 3 | 4
type Question = {
  id: string, stem: string, topic?: string, discipline?: string, lesson?: string,
  years?: string, examYear?: string, correctAnswer?: string, explanation?: string,
  sik_analizi?: Record<string,string|undefined>, options: Array<{key?:string,label?:string,text:string}>
}
type Entry = {id:string,lesson:string,years:string,sig:number}

// Soru ve şıklar veya anahtar değiştiğinde eski inceleme kararını uygulama.
function signature(q:Question) {
  const fields=[q.stem,...q.options.map(o=>(o.key || '')+o.text),q.correctAnswer]
  let h=2166136261
  for (const char of fields.join('\n')) h=Math.imul(h ^ char.codePointAt(0)!,16777619)
  return h >>> 0
}

export function selectK3(questions: readonly Question[]) {
  const bank = new Map(questions.map(q => [q.id,q]))
  return (selection as Entry[]).flatMap(entry => {
    const q = bank.get(entry.id)
    if (!q?.options || signature(q) !== entry.sig) return []
    return [{...q, lesson:entry.lesson, years:entry.years,
      stem:q.stem.replace(/^Kurgu Soru:\s*/i,'')}]
  })
}

const escapeText = (value:unknown) => String(value ?? '').replaceAll('&','&amp;')
  .replaceAll('<','&lt;').replaceAll('>','&gt;')
const rich = (value?:string) => escapeText(value).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/\n+/g,'<br>')
const pad = (n:number) => String(n).padStart(2,'0')
const names = ['Çıkmış Soru Arşivi','Çözümlü Çalışma Rehberi','Tablet Çalışma Modu','Hızlı Tekrar Kartları']
const labels = ['A4 ÇİFT SÜTUN','A4 ŞIK ANALİZİ','YATAY TEK SORU','TABLET HIZLI TEKRAR']

function answerLabel(q:Question) {
  return escapeText(q.correctAnswer || '?') + (q.years?.includes('Yanıt teyitsiz') ? ' (?)' : '')
}

function question(q: Question, i:number, m:Mode) {
  const number = pad(i+1)
  const year = escapeText(q.years || q.examYear || 'Yıl belirsiz')
  const lesson = escapeText(q.lesson || q.topic || q.discipline)
  const stem = rich(q.stem)
  const answer = answerLabel(q)
  const exp = (q.explanation || '').trim().split(/\n/)[0]
  const short = exp.length <= 230 ? exp : exp.match(/^.{30,227}?[.!?](?=\s)/)?.[0] || ''
  const opts = q.options.map((o,j) => {
    const key = o.key || o.label || String.fromCharCode(65+j)
    const letter = escapeText(key), text = rich(o.text), correct = q.correctAnswer === key
    if (m===1) return `<div class="opt"><span class="opt-letter">${letter}</span><span>${text}</span></div>`
    if (m===2) return `<div class="opt-row ${correct?'correct':''}"><span class="opt-circle">${letter}</span>
      <div class="opt-content"><div class="opt-title-row"><span class="opt-text">${text}</span>${correct?'<span class="correct-tag">Anahtar</span>':''}</div>
      <p class="opt-exp">${rich(q.sik_analizi?.[key]) || 'Şık açıklaması yok.'}</p></div></div>`
    if (m===3) return `<div class="opt-card"><span class="opt-letter">${letter}</span><span class="opt-label">${text}</span></div>`
    return `<div class="opt-item ${correct?'is-correct':''}"><span class="opt-dot">${letter}</span><span>${text}</span></div>`
  }).join('')
  const data = `data-index="${i}"`
  if (m===1) return `<article ${data} class="q-block"><div class="q-meta"><span class="q-num">${number}</span><span class="meta-chip">${lesson}</span><span class="meta-chip year">${year}</span></div><p class="q-stem">${stem}</p><div class="options">${opts}</div></article>`
  if (m===2) return `<section ${data} class="q-card"><div class="q-card-top"><div class="meta-group"><span class="q-badge">Soru ${number}</span><span class="meta-pill">${lesson}</span><span class="meta-pill mono">${year}</span></div><span class="status-pill status-complete">Yanıt · ${answer}</span></div>
    <p class="q-stem">${stem}</p><div class="opt-list">${opts}</div><div class="pearl-box"><div class="pearl-title">Gerekçe</div><p class="pearl-text">${rich(q.explanation) || 'Açıklama incelemede veya eksik.'}</p></div></section>`
  if (m===3) return `<section ${data} class="question-panel"><div class="q-header"><div class="meta-row"><span class="chip">Soru ${number}</span><span class="chip">${lesson}</span><span class="chip year">${year}</span></div><p class="q-stem">${stem}</p></div><div class="options-list">${opts}</div></section>
    <aside class="right-panel"><div class="answer-card"><div class="answer-head"><span class="answer-badge">Yanıt · ${answer}</span></div><p class="exp-body">${rich(exp) || 'Açıklama incelemede veya eksik.'}</p></div><div class="notes-card"><div class="notes-header"><span class="notes-title">Kişisel notlarım</span></div></div></aside>`
  return `<article ${data} class="card"><div class="card-top"><div class="meta-left"><span class="q-num">${number}</span><span class="m-chip">${lesson}</span><span class="m-chip year">${year}</span></div><p class="stem">${stem}</p><div class="opts-compact">${opts}</div></div><div class="card-foot"><span class="foot-ans">Yanıt · ${answer}</span><span class="foot-note">${rich(short)}</span></div></article>`
}

export function layoutStitch(doc:Document, qs:readonly Question[], mode:Mode, title:string) {
  if (!qs.length) throw new Error('Baskıya uygun soru bulunamadı.')
  const tablet = mode>2
  const css = doc.createElement('style')
  css.textContent = styles[mode-1] + `
    @page{size:${tablet?'1194px 834px':'A4 portrait'};margin:0}
    *{print-color-adjust:exact;-webkit-print-color-adjust:exact;overflow-wrap:anywhere}
    body{width:auto;height:auto;overflow:visible;font-family:Arial,sans-serif}
    .page{background:${tablet?'#f1f5f9':'white'};break-after:page;contain:layout;${tablet?'height:833px':'width:793px;height:1121px'}}
    .page:last-child{break-after:auto}
    .columns,.cards,.col,.grid,.split,.question-panel,.card,.right-panel{min-height:0;min-width:0}
    .col,.cards{justify-content:flex-start}
    .q-block,.q-card,.card-top,.card-foot,.answer-card,.header,.footer,.topbar{flex-shrink:0}
    .q-meta,.meta-left,.meta-group,.meta-row{flex-wrap:wrap}
    .m-chip,.meta-chip,.meta-pill,.chip{white-space:normal}
    .grid{grid-template-rows:repeat(2,minmax(0,1fr))}
    .opts-compact{grid-template-columns:repeat(2,minmax(0,1fr))}
    .question-panel{justify-content:flex-start;gap:22px}
    .question-panel .q-stem{font-size:17px}.opt-card .opt-label{font-size:15px}.question-panel .opt-card{padding:9px 12px}
    .meta-left,.meta-group,.q-meta,.meta-row{align-items:center}
    .meta-pill,.m-chip,.chip,.meta-chip{max-width:100%}
    .q-card .meta-group{max-width:85%}
    .card{gap:6px}
    .answer-strip{min-height:36px}
    .ans-pill,.foot-ans,.q-num,.q-badge{white-space:nowrap}
    .q-stem,.stem{white-space:pre-line}
    .footer{color:#475569}
    .card-foot{align-items:center}
    .notes-card{min-height:150px}
    .pearl-text,.opt-exp{font-size:12px}
    .q-card .q-stem{font-size:14px}
    .q-block .q-stem{font-size:13px}
    .q-block .opt{font-size:12px}
    .card .stem{font-size:13px}
    .card .opt-item{font-size:12px}
  `
  doc.head.append(css)
  doc.title = title+' · '+names[mode-1]
  const name = names[mode-1], label = 'MODEL 0'+mode+' · '+labels[mode-1]
  const footer = '<span>MeDSor · Çıkmış soru bankası</span><span>Yanıtlar banka kayıtlarına dayanır. Sınav yılları kesin olmayabilir.</span>'
  const pages:HTMLElement[]=[]
  function page() {
    const el=doc.createElement('div')
    el.className='page'
    const counter='<span class="counter">000 / 000</span>'
    el.innerHTML = (tablet ?
      `<header class="topbar"><div class="topbar-left"><span class="brand-pill">${name}</span><h1 class="${mode===3?'course-name':'title'}">${escapeText(title)}</h1></div><div class="topbar-right"><span class="model-badge">${label}</span><span class="${mode===3?'counter-pill':'page-badge'}">${counter}</span></div></header>` :
      `<header class="header"><div class="header-left"><div class="brand-row"><span class="badge-primary">${name}</span><h1 class="kurul-title">${escapeText(title)}</h1></div><div class="header-sub">${qs.length} soru · ${mode===1?'Cevap anahtarı sayfa sonunda':'Şıklar ve gerekçeler'}</div></div><div class="header-right"><span class="model-tag">${label}</span><span class="page-num">Sayfa ${counter}</span></div></header>`) +
      `<main class="${['columns','cards','split','grid'][mode-1]}">${mode===1?'<div class="col"></div><div class="col"></div>':''}</main>
      <footer class="footer">${mode===1?'<div class="answer-strip"><span class="answer-title">Yanıtlar</span><div class="answer-items"></div></div><div class="footer-note">'+footer+'</div>':footer}</footer>`
    doc.body.append(el)
    pages.push(el)
    return el
  }
  let sheet=page(), col=0
  const area=()=>sheet.querySelectorAll<HTMLElement>(mode===1?'.col':'main')[col]
  function fit(el:HTMLElement,index:number) {
    for(let scale=100;el.scrollHeight>el.clientHeight+1 || el.scrollWidth>el.clientWidth+1;) {
      scale-=4
      if(scale<68) throw new Error('Soru '+(index+1)+' sayfaya sığmadı. Başka bir düzen seçin.')
      el.style.zoom=scale+'%'
    }
  }
  qs.forEach((q,i)=>{
    if (i && (mode===3 || (mode===4 && i%4===0))) sheet=page()
    let box=area()
    box.insertAdjacentHTML('beforeend',question(q,i,mode))
    if(mode===3) {
      fit(box.firstElementChild as HTMLElement,i)
      fit(box.lastElementChild as HTMLElement,i)
    } else if(mode===4) fit(box.lastElementChild as HTMLElement,i)
    else {
      const node=box.lastElementChild!
      if(box.childElementCount>1 && box.scrollHeight>box.clientHeight) {
        if(mode===1 && col===0) col=1
        else {sheet=page();col=0}
        box=area()
        box.append(node)
      }
      if(mode===1) sheet.querySelector('.answer-items')!.insertAdjacentHTML('beforeend',`<span class="ans-pill">${pad(i+1)} · <span>${answerLabel(q)}</span></span>`)
      fit(box,i)
    }
  })
  pages.forEach((el,i)=>{el.querySelector('.counter')!.textContent=pad(i+1)+' / '+pages.length})
}

export async function printStitch(questions:readonly Question[], mode:Mode, title:string) {
  const frame=document.createElement('iframe')
  frame.style.cssText='position:fixed;left:-2000px;top:0;width:1200px;height:1124px;border:0'
  document.body.append(frame)
  try {
    const win=frame.contentWindow!
    layoutStitch(win.document,questions,mode,title)
    await win.document.fonts.ready
    win.addEventListener('afterprint',()=>setTimeout(()=>frame.remove(),500),{once:true})
    win.print()
  } catch(error) {
    frame.remove()
    throw error
  }
}
