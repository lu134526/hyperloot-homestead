// says so when the game cannot start
addEventListener('error',e=>fail(e.message));addEventListener('unhandledrejection',e=>fail(e.reason&&e.reason.message||e.reason));
function fail(m){const l=document.getElementById('load');if(!l.hidden){document.getElementById('msg').textContent='The 3D scene could not start. Try the latest Chrome or Edge. ('+m+')'}}
