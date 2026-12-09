(() => {
  const canvas = document.querySelector('#game'), ctx = canvas.getContext('2d');
  const menu = document.querySelector('#menu'), message = document.querySelector('#message');
  const W = canvas.width, H = canvas.height, ground = 455;
  const keys = new Set();
  let mode, exercise, state = 'menu', last = 0, worldTime = 0, audio, beatTimer;
  let player, bridgeUp, listened, taps, trialStart, hint = '', device = 'keyboard', gamepadAction = false, progress = JSON.parse(localStorage.getItem('clockwork-progress') || '{}');
  const platforms = [{x:0,y:ground,w:330},{x:635,y:ground,w:325},{x:360,y:385,w:95},{x:485,y:330,w:110}];
  const mechanism = {x:274,y:ground-62}, clockmaker = {x:825,y:ground-72};

  document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => start(b.dataset.mode));
  addEventListener('keydown', e => { device='keyboard'; keys.add(e.code); if(['ArrowUp','ArrowLeft','ArrowRight','Space'].includes(e.code)) e.preventDefault(); if(e.code==='KeyZ' && !e.repeat) musicalAction(); if(state==='menu' && ['Digit1','Digit2','Digit3'].includes(e.code)) start(['light','medium','hard'][Number(e.code.slice(-1))-1]); });
  addEventListener('keyup', e => keys.delete(e.code));

  function start(chosen) {
    mode = chosen; exercise = chooseExercise(); state = 'play'; bridgeUp = false; listened = false; taps=[]; trialStart=0;
    player = {x:65,y:ground-35,vx:0,vy:0,w:23,h:35,onGround:false,face:1}; hint='Дойдите до остановившегося механизма';
    menu.classList.add('hidden'); message.classList.add('hidden'); ensureAudio();
  }
  function chooseExercise() { const list = COURSE.exercises['rhythm-meter']; return list[Math.floor(Math.random()*list.length)]; }
  function ensureAudio() { if(!audio) audio = new (window.AudioContext||window.webkitAudioContext)(); audio.resume(); }
  function tone(time, accent=false) { const o=audio.createOscillator(), g=audio.createGain(); o.frequency.value=accent?740:540; g.gain.setValueAtTime(.001,time); g.gain.exponentialRampToValueAtTime(accent?.16:.10,time+.012); g.gain.exponentialRampToValueAtTime(.001,time+.11); o.connect(g).connect(audio.destination); o.start(time); o.stop(time+.13); }
  function playPattern(done) { clearInterval(beatTimer); const sec=60/exercise.bpm, now=audio.currentTime+.12; hint='Слушайте образец…'; exercise.taps.forEach(t=>tone(now+t*sec,true)); if(COURSE.difficulties[mode].visiblePulse) { let b=0; beatTimer=setInterval(()=>{ pulse=b++%2; if(b>4) clearInterval(beatTimer); },sec*1000); } setTimeout(()=>{listened=true; trialStart=performance.now(); done?.(); hint='Ваша очередь! Нажимайте кнопку ритма в том же рисунке.';},(2.25*sec+0.15)*1000); }
  let pulse=0;
  function musicalAction() {
    if(state==='listen') return;
    if(state==='mechanism') { state='listen'; listened=false; taps=[]; playPattern(()=>state='answer'); return; }
    if(state==='answer' && listened) { taps.push((performance.now()-trialStart)/1000); tone(audio.currentTime,true); if(taps.length===exercise.taps.length) setTimeout(checkAnswer,220); return; }
    if(state==='clockmaker') { state='listen-final'; listened=false; taps=[]; playPattern(()=>state='answer-final'); return; }
    if(state==='answer-final' && listened) { taps.push((performance.now()-trialStart)/1000); tone(audio.currentTime,true); if(taps.length===exercise.taps.length) setTimeout(checkFinal,220); }
  }
  function correct() { const tol=COURSE.difficulties[mode].tolerance; const relative=taps.map(x=>x-taps[0]), expected=exercise.taps.map(x=>x-exercise.taps[0]); return relative.every((x,i)=>Math.abs(x-expected[i]*(60/exercise.bpm))<tol); }
  function checkAnswer() { if(correct()) { bridgeUp=true; state='play'; hint='Ритм оживил мост. Доберитесь до Часовщика!'; tone(audio.currentTime,true); setTimeout(()=>tone(audio.currentTime,true),150); } else retry('Ритм пока не совпал. Можно снова послушать и повторить.'); }
  function checkFinal() { if(correct()) win(); else retry('Попробуйте ещё раз: ритм можно переслушать.'); }
  function retry(text) { state=bridgeUp?'clockmaker':'mechanism'; hint=text+' Нажмите кнопку ритма.'; }
  function win() { state='won'; progress['rhythm-meter']={completed:true,mode}; localStorage.setItem('clockwork-progress',JSON.stringify(progress)); hint='Победа! Ритм стал частью музыки мастерской.'; message.innerHTML='<p class="eyebrow">Глава пройдена</p><h2>Часы снова поют!</h2><p>Вы освоили пульс и рисунок в 2/4.</p><button id="again">Сыграть ещё раз</button>'; message.classList.remove('hidden'); document.querySelector('#again').onclick=()=>start(mode); startMusic(); }
  function startMusic(){ clearInterval(beatTimer); const s=60/exercise.bpm; let n=0; beatTimer=setInterval(()=>{tone(audio.currentTime,n++%2===0)},s*1000); }
  function update(dt) {
    worldTime+=dt; const gp=[...navigator.getGamepads?.()||[]].find(Boolean); const gx=gp?(Math.abs(gp.axes[0])>.2?gp.axes[0]:((gp.buttons[15]?.pressed?1:0)-(gp.buttons[14]?.pressed?1:0))):0;
    if(gp && (Math.abs(gx)>.2 || gp.buttons.some(b=>b.pressed))) device='gamepad';
    if(gp?.buttons[0]?.pressed && player.onGround) player.vy=-550; const pressed=!!gp?.buttons[2]?.pressed; if(pressed&&!gamepadAction) musicalAction(); gamepadAction=pressed;
    if(state==='play') { const left=keys.has('KeyA')||keys.has('ArrowLeft')||gx<-.2, right=keys.has('KeyD')||keys.has('ArrowRight')||gx>.2; player.vx=(right?190:0)-(left?190:0); if((keys.has('KeyW')||keys.has('ArrowUp')||keys.has('Space'))&&player.onGround) player.vy=-550; if(player.vx)player.face=Math.sign(player.vx); player.vy+=1350*dt; player.x+=player.vx*dt; player.y+=player.vy*dt; player.onGround=false; for(const p of activePlatforms()) if(player.x+player.w>p.x&&player.x<p.x+p.w&&player.y+player.h>=p.y&&player.y+player.h<=p.y+26&&player.vy>=0){player.y=p.y-player.h;player.vy=0;player.onGround=true;} player.x=Math.max(5,Math.min(W-player.w-5,player.x)); if(player.y>H){player.x=65;player.y=ground-player.h;player.vy=0;} if(!bridgeUp&&Math.abs(player.x-mechanism.x)<48){state='mechanism';hint='Механизм остановился. Нажмите кнопку ритма, чтобы послушать.';} if(bridgeUp&&Math.abs(player.x-clockmaker.x)<45){state='clockmaker';hint='Часовщик ждёт! Нажмите кнопку ритма для испытания.';} }
  }
  function activePlatforms(){ return bridgeUp?[...platforms,{x:330,y:455,w:305}]:platforms; }
  function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
  function draw(){ ctx.clearRect(0,0,W,H); // sky and distant workshop
    rect(0,0,W,H,'#182945'); for(let i=0;i<35;i++) rect((i*83)%W,70+(i*47)%180,2,2,'#91c9d8'); rect(0,415,W,125,'#101b2f');
    // gears
    for(const [x,y,r] of [[140,190,60],[760,155,90],[900,250,45]]){ctx.strokeStyle='#7e5460';ctx.lineWidth=14;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();ctx.fillStyle='#503b57';ctx.beginPath();ctx.arc(x,y,15,0,Math.PI*2);ctx.fill();}
    activePlatforms().forEach(p=>{rect(p.x,p.y,p.w,14,'#ac7245');rect(p.x,p.y+14,p.w,6,'#523626'); for(let x=p.x+6;x<p.x+p.w;x+=22)rect(x,p.y+4,3,3,'#f3b75d');});
    // bridge state
    if(!bridgeUp){ctx.strokeStyle='#8a4b38';ctx.lineWidth=7;ctx.beginPath();ctx.moveTo(330,443);ctx.lineTo(635,495);ctx.stroke();}
    if (!player) return;
    // mechanism
    rect(mechanism.x,mechanism.y,64,62,'#2c4d61');rect(mechanism.x+9,mechanism.y+9,46,46,'#d4a343');ctx.fillStyle='#20354b';ctx.beginPath();ctx.arc(mechanism.x+32,mechanism.y+32,17,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#f8dc7c';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(mechanism.x+32,mechanism.y+32);ctx.lineTo(mechanism.x+32,mechanism.y+19);ctx.stroke();
    // clockmaker
    rect(clockmaker.x,clockmaker.y+28,25,44,'#6a4263');rect(clockmaker.x-3,clockmaker.y+16,31,17,'#e8b585');rect(clockmaker.x-7,clockmaker.y+10,39,9,'#243554');
    // player
    rect(player.x,player.y,player.w,player.h,'#f3cb5a');rect(player.x+3,player.y+7,17,15,'#e8a15b');rect(player.x+2,player.y,19,8,'#e6534c');rect(player.x+(player.face>0?15:5),player.y+12,3,3,'#1a273d');
    // HUD
    rect(16,14,280,64,'#101a2be8');ctx.fillStyle='#fff4cc';ctx.font='17px Trebuchet MS';ctx.fillText('Ритм. Метр  ·  '+(mode?COURSE.difficulties[mode].label:''),28,39);ctx.font='14px Trebuchet MS';ctx.fillStyle='#b9d6dd';ctx.fillText('Такт '+(exercise?.meter||'2/4')+'  '+(exercise?.name||''),28,62);
    if(state!=='menu'){rect(35,478,890,58,'#101a2be8');ctx.fillStyle='#fff4cc';ctx.font='16px Trebuchet MS';ctx.textAlign='center';ctx.fillText(hint,480,500);ctx.fillStyle='#8cd2e5';ctx.font='15px Trebuchet MS';ctx.fillText(device==='gamepad'?'СТИК / КРЕСТОВИНА — идти     A — прыгать     X — ритм':'← → или A D — идти     ↑ / ПРОБЕЛ — прыгать     Z (Я) — ритм',480,523);ctx.textAlign='left';}
    if(['answer','answer-final','listen','listen-final'].includes(state)) drawRhythm();
  }
  function drawRhythm(){ const cfg=COURSE.difficulties[mode], show=cfg.visiblePattern, pulseShow=cfg.visiblePulse; rect(315,90,330,96,'#101a2bef');ctx.textAlign='center';ctx.fillStyle='#fff4cc';ctx.font='16px Trebuchet MS';ctx.fillText(show?'Повторите рисунок':'Слушайте и повторите',480,116);if(show){ctx.font='39px Georgia';ctx.fillText(exercise.pattern.join('   '),480,160)}else if(pulseShow){ctx.font='25px Trebuchet MS';ctx.fillStyle=pulse===0?'#f7c955':'#7899ac';ctx.fillText('●     ●',480,157)}ctx.textAlign='left'; }
  function frame(t){const dt=Math.min(.035,(t-last)/1000||0);last=t;if(state!=='menu')update(dt);draw();requestAnimationFrame(frame);} requestAnimationFrame(frame);
})();
