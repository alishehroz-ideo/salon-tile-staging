/* Presentation-only reactions; the game engine, clock, scoring and board picker are untouched. */
(()=>{
 const screen=document.querySelector('.screen'),home=$('homeScreen'),overlay=$('overlay');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'),jobs=new Set();let resultWasVisible=!overlay.hidden;
 function stage(parent){const el=document.createElement('div');el.className='concertStage';el.setAttribute('aria-hidden','true');el.innerHTML='<i class="concertFlash"></i><i class="performer" data-pose="0"></i>';parent.append(el);return el}
 const gameStage=stage(screen),homeStage=stage(home),resultStage=stage(overlay);
 function pose(el,value){el.querySelector('.performer').dataset.pose=String(value)}
 function later(fn,ms){const id=setTimeout(()=>{jobs.delete(id);fn()},ms);jobs.add(id)}
 function clear(){for(const id of jobs)clearTimeout(id);jobs.clear();gameStage.querySelectorAll('.musicBurst').forEach(n=>n.remove());screen.classList.remove('celebrating','sad')}
 function cheer(){clear();screen.classList.add('celebrating');pose(gameStage,1);if(!reduced.matches){for(let i=0;i<3;i++){const note=document.createElement('b');note.className='musicBurst';note.textContent=i%2?'✦':'✧';note.style.setProperty('--note-x',(30+i*20)+'%');note.style.setProperty('--note-color',['#b49b78','#8b9687','#9c8186'][i%3]);gameStage.append(note)}}later(()=>pose(gameStage,3),360);later(()=>pose(gameStage,2),750);later(()=>{clear();pose(gameStage,0)},1250)}
 function sad(){clear();screen.classList.add('sad');pose(gameStage,4);later(()=>{clear();pose(gameStage,0)},1600)}
 function sync(){screen.classList.toggle('motionPaused',document.hidden);if(document.hidden){clear();pose(gameStage,0)}if(!overlay.hidden){clear();pose(resultStage,overlay.dataset.reason==='gameover'?4:5)}else if(resultWasVisible){clear();pose(gameStage,0)}resultWasVisible=!overlay.hidden}
 document.addEventListener('visibilitychange',sync);new MutationObserver(sync).observe(overlay,{attributes:true,attributeFilter:['hidden']});
 const originalPlay=play;play=function(name){originalPlay(name);if(document.hidden)return;if(name==='lifeLost'||name==='lose')sad();else if(name==='match'&&overlay.hidden)cheer()};
 sync();
})();
