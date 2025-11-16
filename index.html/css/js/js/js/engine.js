// Core typing engine (local-only)
window.KeyZen = window.KeyZen || {};
KeyZen.Engine = (function(){
  let state = {
    text: '',
    index: 0,
    errors: 0,
    running: false,
    startTs: 0,
    timerId: null,
    prevLen: 0
  };

  function start(text){
    state.text = text || '';
    state.index = 0;
    state.errors = 0;
    state.running = true;
    state.startTs = Date.now();
    state.prevLen = 0;
    renderTextUI(text);
  }

  function renderTextUI(text){
    const quoteEl = document.getElementById('quote');
    quoteEl.innerHTML = '';
    for(let i=0;i<text.length;i++){
      const sp = document.createElement('span');
      sp.className = 'char';
      sp.id = 'ch' + i;
      sp.textContent = text[i];
      quoteEl.appendChild(sp);
    }
    if(text.length) document.getElementById('ch0').classList.add('current');
    // prepare input
    const input = document.getElementById('typing');
    input.value = '';
    input.disabled = false;
    input.focus();
    // reset stats display
    document.getElementById('wpm').textContent = '0.0';
    document.getElementById('acc').textContent = '100%';
    document.getElementById('errs').textContent = '0';
    document.getElementById('time').textContent = '0.0s';

    // start timer
    clearInterval(state.timerId);
    state.timerId = setInterval(updateTimeDisplay, 100);
  }

  function updateTimeDisplay(){
    const elapsedSec = (Date.now() - state.startTs) / 1000;
    document.getElementById('time').textContent = elapsedSec.toFixed(1) + 's';
  }

  function onInput(e){
    if(!state.running) return;
    const typedRaw = e.target.value || '';
    // only process the last char entered
    if(typedRaw.length === 0) return;
    const ch = typedRaw[typedRaw.length - 1];
    // clear input buffer for simplicity
    e.target.value = '';
    const idx = state.index;
    const expected = state.text[idx] || '';
    const correct = (ch === expected);
    const el = document.getElementById('ch' + idx);
    if(el){
      el.classList.remove('current');
      el.classList.add(correct ? 'correct' : 'incorrect');
    }
    state.index++;
    const next = document.getElementById('ch' + state.index);
    if(next) next.classList.add('current');
    if(!correct) state.errors++;

    // stats
    updateStats();

    // 3D visual + sound
    if(window.KeyZen && KeyZen.Three){
      try { KeyZen.Three.handleKey(ch, correct); } catch(e){}
    }
    if(window.KeyZen && KeyZen.Audio){
      try { KeyZen.Audio.playKey(correct); } catch(e){}
    }

    if(state.index >= state.text.length){
      finishSession();
    }
  }

  function updateStats(){
    const elapsedMin = Math.max(0.0001, (Date.now() - state.startTs) / 1000 / 60);
    const typed = state.index;
    const gross = (typed / 5) / elapsedMin;
    const net = Math.max(0, gross - (state.errors / elapsedMin));
    const acc = typed ? ((typed - state.errors) / typed * 100) : 100;
    document.getElementById('wpm').textContent = net.toFixed(1);
    document.getElementById('acc').textContent = acc.toFixed(0) + '%';
    document.getElementById('errs').textContent = state.errors;
  }

  function finishSession(){
    state.running = false;
    clearInterval(state.timerId);
    document.getElementById('typing').disabled = true;

    const elapsedMin = Math.max(0.0001, (Date.now() - state.startTs) / 1000 / 60);
    const typed = state.index;
    const gross = (typed / 5) / elapsedMin;
    const net = Math.max(0, gross - (state.errors / elapsedMin));
    const acc = typed ? ((typed - state.errors) / typed * 100) : 100;

    const session = {
      ts: Date.now(),
      mode: document.getElementById('modeSelect').value || 'lesson',
      level: document.getElementById('levelSelect').value || 'home',
      netWpm: parseFloat(net.toFixed(1)),
      grossWpm: parseFloat(gross.toFixed(1)),
      accuracy: parseFloat(acc.toFixed(1)),
      errors: state.errors,
      elapsedSec: Math.round((Date.now() - state.startTs)/1000)
    };

    // save session
    const sessions = JSON.parse(localStorage.getItem('kz_sessions') || '[]');
    sessions.push(session);
    localStorage.setItem('kz_sessions', JSON.stringify(sessions));

    // update meta (xp, streak)
    updateMetaOnSession(session);

    // achievements
    if(window.KeyZen && KeyZen.Achievements){
      try { KeyZen.Achievements.evaluate(session); } catch(e){}
    }

    // show results
    showSessionResults(session);
  }

  // meta (xp, streaks)
  function updateMetaOnSession(session){
    const meta = JSON.parse(localStorage.getItem('kz_meta') || '{}');
    meta.xp = meta.xp || 0;
    meta.streakCount = meta.streakCount || 0;
    meta.lastSessionDate = meta.lastSessionDate || null;
    // xp earned simple formula
    const xpEarned = Math.max(1, Math.round(session.netWpm / 2) + Math.max(0, 10 - session.errors));
    meta.xp += xpEarned;
    // streak update
    const today = new Date(); today.setHours(0,0,0,0);
    const last = meta.lastSessionDate ? new Date(meta.lastSessionDate) : null;
    const yesterday = new Date(today); yesterday.setDate(yesterday.getDate() - 1);
    if(!last){
      meta.streakCount = 1;
    } else {
      const lastDay = new Date(last); lastDay.setHours(0,0,0,0);
      if(lastDay.getTime() === today.getTime()){
        // already counted today
      } else if(lastDay.getTime() === yesterday.getTime()){
        meta.streakCount = (meta.streakCount || 0) + 1;
      } else {
        meta.streakCount = 1;
      }
    }
    meta.lastSessionDate = today.toISOString();
    localStorage.setItem('kz_meta', JSON.stringify(meta));
    // update UI
    document.getElementById('xpVal').textContent = meta.xp;
    document.getElementById('xpBar').style.width = ((meta.xp % 100) / 100) * 100 + '%';
    document.getElementById('streakDisplay').textContent = meta.streakCount;
  }

  function showSessionResults(session){
    const panel = document.getElementById('resultsPanel');
    panel.hidden = false;
    document.getElementById('lastSession').innerHTML = `WPM: <strong>${session.netWpm}</strong>, Acc: <strong>${session.accuracy}%</strong>, Errors: <strong>${session.errors}</strong>`;
    // update dashboard
    if(window.KeyZen && KeyZen.UI) KeyZen.UI.updateDashboard();
  }

  // public API
  return {
    start,
    onInput
  };
})();
