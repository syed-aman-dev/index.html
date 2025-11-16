// Achievements: simple local-only system
window.KeyZen = window.KeyZen || {};
KeyZen.Achievements = (function(){
  const ACH = [
    { id:'wpm70', label:'70 WPM Club', cond: s => s.netWpm >= 70 },
    { id:'wpm100', label:'100 WPM Club', cond: s => s.netWpm >= 100 },
    { id:'acc95', label:'Precision Typer', cond: s => s.accuracy >= 95 },
    { id:'codeMaster', label:'Code Master', cond: s => s.mode === 'code' },
    { id:'practice50', label:'Practice 50', cond: s => (JSON.parse(localStorage.getItem('kz_sessions')||'[]')).length >= 50 },
    { id:'streak5', label:'5-Day Streak', cond: s => (JSON.parse(localStorage.getItem('kz_meta')||'{}')).streakCount >= 5 }
  ];

  function loadMeta(){ try { return JSON.parse(localStorage.getItem('kz_meta')||'{}'); } catch(e){ return {}; } }
  function saveMeta(m){ localStorage.setItem('kz_meta', JSON.stringify(m)); }

  function evaluate(session){
    const meta = loadMeta(); meta.badges = meta.badges || [];
    ACH.forEach(a => { if(!meta.badges.includes(a.id) && a.cond(session)) meta.badges.push(a.id); });
    // practice50 check
    if(!meta.badges.includes('practice50')){
      const sessions = JSON.parse(localStorage.getItem('kz_sessions')||'[]');
      if(sessions.length >= 50) meta.badges.push('practice50');
    }
    saveMeta(meta);
  }

  function listUnlocked(){ const meta = loadMeta(); return meta.badges || []; }

  return { evaluate, listUnlocked };
})();
