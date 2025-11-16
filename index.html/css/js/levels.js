// KeyZen: levels and presets
window.KeyZen = window.KeyZen || {};
KeyZen.Levels = {
  data: {
    home: { id:'home', name:'Home Row', text:'asdf jkl; asdf jkl; asdf jkl; Keep your fingers on the home row and press the keys gently.' },
    ngrams: { id:'ngrams', name:'N-Grams', text:'th he in er an re on at en nd ti or te es is rs st ng al ed to of and the with this that' },
    common: { id:'common', name:'Common Words', text:'the be to of and a in that have I it for not on with he as you do at this but his by from they' },
    advanced: { id:'advanced', name:'Advanced', text:'Practice makes progress. Focus on accuracy first, then aim for rhythm and speed.' },
    curated1: { id:'curated1', name:'Curated Short', text:'Short sentences practice: The quick fox jumps. Keep calm and type slow to improve.' },
    curated2: { id:'curated2', name:'Curated Punct+Caps', text:'Capitalization and punctuation: Hello, World! Can you keep 95%+ accuracy?' },
    code: { id:'code', name:'Code Snippets', text:"function greet(name){ console.log('hello ' + name); } const arr=[1,2,3].map(x=>x*2);" }
  },

  get(id){ return this.data[id]; },
  list(){ return Object.values(this.data); }
};
