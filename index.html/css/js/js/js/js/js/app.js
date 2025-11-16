// Main UI wiring, dashboard, export/import, and download
window.KeyZen = window.KeyZen || {};
KeyZen.UI = (function(){
  const DOM = {
    modeSelect: document.getElementById('modeSelect'),
    levelSelect: document.getElementById('levelSelect'),
    durationSelect: document.getElementById('durationSelect'),
    startBtn: document.getElementById('startBtn'),
    resetBtn: document.getElementById('resetBtn'),
    quote: document.getElementById('quote'),
    typing: document.getElementById('typing'),
    wpm: document.getElementById('wpm'),
    acc: document.getElementById('acc'),
    errs: document.getElementById('errs'),
    time: document.getElementById('time'),
    bestLabel: document.getElementById('bestLabel'),
    xpVal: document.getElementById('xpVal'),
    xpBar: document.getElementById('xpBar'),
    badgesWrap: document.getElementById('badgesWrap'),
    sessCount: document.getElementById('sessCount'),
    streakDisplay: document.getElementById('streakDisplay'),
    chartWpm: document.getElementById('chartWpm'),
    chartAcc: document.getElementById('chartAcc'),
    exportBtn: document.getElementById('exportBtn'),
    importBtn: document.getElementById('importBtn'),
    importFile: document.getElementById('importFile'),
    clearBtn: document.getElementById('clearBtn'),
    resultsPanel: document.getElementById('resultsPanel'),
    lastSession: document.getElementById('lastSession'),
    downloadBtn: document.getElementById('downloadBtn'),
    resetLocalBtn: document.getElementById('resetLocalBtn'),
    soundPack: document.getElementById('soundPack'),
    vol: document.getElementById('vol')
  };

  // populate levelSelect
  function populateLevels(){
    const list = KeyZen.Levels.list();
    DOM.levelSelect.innerHTML = '';
    list.forEach(l => {
      const opt = document.createElement('option');
      opt.value = l.id; opt.textContent = l.name;
      DOM.levelSelect.appendChild(opt);
    });
  }

  // handle start
  DOM.startBtn.addEventListener('click', () => {
    const mode = DOM.modeSelect.value;
    const level = DOM.levelSelect.value;
    DOM.modeLabel && (DOM.modeLabel.textContent = mode);
    let text = '';
    if(mode === 'lesson' || mode === 'story'){
      text = KeyZen.Levels.get(level).text;
    } else if(mode === 'timed'){
      text = generateWords(350);
    } else if(mode === 'zen'){
      text = generateWords(600);
    } else if(mode === 'code'){
      text = KeyZen.Levels.get('code').text;
    }
    KeyZen.Engine.start(text);
    // attach input handler
    DOM.typing.removeEventListener('input', KeyZen.Engine.onInput);
    DOM.typing.addEventListener('input', KeyZen.Engine.onInput);
  });

  DOM.resetBtn.addEventListener('click', () => {
    DOM.typing.value = '';
    DOM.typing.disabled = true;
    KeyZen.UI.updateDashboard();
  });

  // export/import
  DOM.exportBtn.addEventListener('click', () => {
    const data = {
      sessions: JSON.parse(localStorage.getItem('kz_sessions') || '[]'),
      meta: JSON.parse(localStorage.getItem('kz_meta') || '{}')
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'keyzen-export.json'; document.body.appendChild(a); a.click(); a.remove();
  });

  DOM.importBtn.addEventListener('click', () => DOM.importFile.click());
  DOM.importFile.addEventListener('change', (e) => {
    const f = e.target.files[0]; if(!f) return;
    const r = new FileReader();
    r.onload = () => {
      try {
        const data = JSON.parse(r.result);
        if(data.sessions) localStorage.setItem('kz_sessions', JSON.stringify(data.sessions));
        if(data.meta) localStorage.setItem('kz_meta', JSON.stringify(data.meta));
        alert('Import complete.');
        updateAllUI();
      } catch(err){ alert('Invalid JSON'); }
    };
    r.readAsText(f);
  });

  DOM.clearBtn.addEventListener('click', () => {
    if(!confirm('Clear KeyZen local data?')) return;
    localStorage.removeItem('kz_sessions');
    localStorage.removeItem('kz_meta');
    updateAllUI();
    alert('Cleared local data.');
  });

  DOM.downloadBtn.addEventListener('click', ()=> {
    const html = '<!doctype html>\\n' + document.documentElement.outerHTML;
    const blob = new Blob([html], { type: 'text/html' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'keyzen-single.html'; document.body.appendChild(a); a.click(); a.remove();
  });

  DOM.resetLocalBtn.addEventListener('click', ()=> {
    if(!confirm('Reset local state (sessions + meta)?')) return;
    localStorage.removeItem('kz_sessions');
    localStorage.removeItem('kz_meta');
    updateAllUI();
    alert('Local state reset.');
  });

  // small helper: generate words
  const wordBank = ["the","be","to","of","and","a","in","that","have","I","it","for","not","on","with","he","as","you","do","at","this","but","his","by","from","they","speed","practice","focus","skill","learn"];
  function generateWords(n=200){
    const arr = [];
    for(let i=0;i<n;i++) arr.push(wordBank[Math.floor(Math.random()*wordBank.length)]);
    return arr.join(' ') + ' ';
  }

  // load badges
  function renderBadges(){
    const meta = JSON.parse(localStorage.getItem('kz_meta') || '{}');
    const badges = meta.badges || [];
    DOM.badgesWrap.innerHTML = '';
    const defs = [
      { id:'wpm70', label:'70 WPM Club' },
      { id:'wpm100', label:'100 WPM Club' },
      { id:'acc95', label:'Precision Typer' },
      { id:'codeMaster', label:'Code Master' },
      { id:'practice50', label:'Practice 50' },
      { id:'streak5', label:'5-Day Streak' }
    ];
    defs.forEach(d => {
      const el = document.createElement('div'); el.className = 'badge' + (badges.includes(d.id) ? ' unlocked' : '');
      el.textContent = d.label;
      DOM.badgesWrap.appendChild(el);
    });
  }

  // dashboard charts
  let chartWpm = null, chartAcc = null;
  function updateDashboard(){
    const sessions = JSON.parse(localStorage.getItem('kz_sessions') || '[]').slice(-60);
    const labels = sessions.map(s => new Date(s.ts).toLocaleString());
    const wpm = sessions.map(s => s.netWpm);
    const acc = sessions.map(s => s.accuracy);

    if(!chartWpm){
      chartWpm = new Chart(DOM.chartWpm.getContext('2d'), {
        type: 'line',
        data: { labels, datasets:[{label:'Net WPM', data:wpm, borderColor:'#5BE0FF', backgroundColor:'rgba(91,224,255,0.08)', fill:true, tension:0.3}] },
        options: { responsive:true, maintainAspectRatio:false, scales:{y:{beginAtZero:true}} }
      });
    } else { chartWpm.data.labels = labels; chartWpm.data.datasets[0].data = wpm; chartWpm.update(); }

    if(!chartAcc){
      chartAcc = new Chart(DOM.chartAcc.getContext('2d'), {
        type: 'line',
        data: { labels, datasets:[{label:'Accuracy', data:acc, borderColor:'#6ef4b1', backgroundColor:'rgba(110,244,177,0.06)', fill:true, tension:0.3}] },
        options: { responsive:true, maintainAspectRatio:false, scales:{y:{beginAtZero:true,max:100}} }
      });
    } else { chartAcc.data.labels = labels; chartAcc.data.datasets[0].data = acc; chartAcc.update(); }

    DOM.sessCount.textContent = JSON.parse(localStorage.getItem('kz_sessions')||'[]').length;
  }

  // best per mode+level
  function bestKey(mode, level){ return `kz_best_${mode}_${level}`; }
  function getBest(mode, level){ return parseFloat(localStorage.getItem(bestKey(mode,level)) || '0'); }
  function saveBest(mode, level, val){ localStorage.setItem(bestKey(mode,level), String(val)); }

  // update UI from local storage
  function updateAllUI(){
    populateLevels();
    const meta = JSON.parse(localStorage.getItem('kz_meta') || '{}');
    DOM.xpVal.textContent = meta.xp || 0;
    DOM.xpBar.style.width = ((meta.xp||0) % 100) / 100 * 100 + '%';
    DOM.streakDisplay.textContent = meta.streakCount || 0;
    renderBadges();
    updateDashboard();
    DOM.bestLabel.textContent = '—';
    DOM.resultsPanel.hidden = true;
  }

  // init
  updateAllUI();

  // expose some helpers for engine
  return {
    updateDashboard,
    getBest,
    saveBest,
    updateAllUI
  };
})();
