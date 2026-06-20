const $ = (id) => document.getElementById(id);
const inputs = {
  distance: $('distance'), rain: $('rain'), wind: $('wind'),
  walkSpeed: $('walk-speed'), bikeSpeed: $('bike-speed')
};
const labels = {
  distance: $('distance-output'), rain: $('rain-output'), wind: $('wind-output'),
  walkSpeed: $('walk-speed-output'), bikeSpeed: $('bike-speed-output')
};
const canvas = $('rain-canvas');
const ctx = canvas.getContext('2d');
let animation = { start: null, running: false, walk: 0, bike: 0 };
let rainStreaks = Array.from({ length: 105 }, (_, i) => ({ x: (i * 71) % 1000, y: (i * 113) % 370, len: 7 + (i % 10), speed: 1.5 + (i % 6) * .35 }));

function values() {
  return { distance: +inputs.distance.value, rain: +inputs.rain.value, wind: +inputs.wind.value, walkSpeed: +inputs.walkSpeed.value, bikeSpeed: +inputs.bikeSpeed.value };
}
function updateLabels() {
  const v = values();
  labels.distance.value = `${v.distance} m`;
  labels.rain.value = `${v.rain} mm/hr`;
  labels.wind.value = `${v.wind > 0 ? '+' : ''}${v.wind} km/h`;
  labels.walkSpeed.value = `${v.walkSpeed} km/h`;
  labels.bikeSpeed.value = `${v.bikeSpeed} km/h`;
  $('hero-distance').textContent = `${v.distance} m`;
  $('distance-timeline').textContent = `${v.distance} METRES`;
}
function formatTime(sec) { const m = Math.floor(sec / 60); return `${m}:${String(Math.round(sec % 60)).padStart(2, '0')}`; }
function formatDrops(n) { return Math.round(n).toLocaleString(); }
function model(speedKmh) {
  const v = values();
  // The slider uses positive values for a headwind; route motion is positive x.
  const speed = speedKmh / 3.6, wind = -v.wind / 3.6;
  const time = v.distance / speed;
  const rainDepth = v.rain / 1000 / 3600; // m/s of falling water
  const dropDiameter = .002, radius = dropDiameter / 2;
  const dropVolume = (4 / 3) * Math.PI * radius ** 3;
  const fallSpeed = 6.5;
  const density = rainDepth / (dropVolume * fallSpeed); // drops / m³
  const topArea = .42, frontArea = .70;
  const top = density * fallSpeed * topArea * time;
  const front = density * Math.abs(wind - speed) * frontArea * time;
  return { time, top, front, total: top + front };
}
function updateResults(progress = 1) {
  const v = values(), walk = model(v.walkSpeed), bike = model(v.bikeSpeed);
  $('walk-time').textContent = formatTime(walk.time); $('bike-time').textContent = formatTime(bike.time);
  $('walk-drops').textContent = formatDrops(walk.total * progress); $('bike-drops').textContent = formatDrops(bike.total * progress);
  $('walk-top').textContent = formatDrops(walk.top); $('walk-front').textContent = formatDrops(walk.front);
  $('bike-top').textContent = formatDrops(bike.top); $('bike-front').textContent = formatDrops(bike.front);
  const winner = walk.total <= bike.total ? 'WALKING' : 'CYCLING';
  const lower = Math.abs(walk.total - bike.total) / Math.max(walk.total, bike.total) * 100;
  $('winner-pill').textContent = `${winner} WINS`;
  $('result-summary').textContent = `${winner[0] + winner.slice(1).toLowerCase()} collects ${lower.toFixed(0)}% fewer drops in these conditions.`;
  return { walk, bike };
}
function sizeCanvas() { const dpr = window.devicePixelRatio || 1, rect = canvas.getBoundingClientRect(); canvas.width = rect.width * dpr; canvas.height = rect.height * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
function drawPerson(x, y, scale, bike = false) {
  ctx.save(); ctx.translate(x, y); ctx.strokeStyle = bike ? '#233d52' : '#36526a'; ctx.fillStyle = bike ? '#f0ba5d' : '#4e91b2'; ctx.lineCap = 'round'; ctx.lineWidth = 2.4 * scale;
  if (bike) { ctx.strokeStyle = '#28465b'; ctx.lineWidth = 2 * scale; ctx.beginPath();ctx.arc(-11*scale,9*scale,7*scale,0,Math.PI*2);ctx.arc(13*scale,9*scale,7*scale,0,Math.PI*2);ctx.moveTo(-11*scale,9*scale);ctx.lineTo(0,-2*scale);ctx.lineTo(13*scale,9*scale);ctx.lineTo(-3*scale,9*scale);ctx.lineTo(0,-2*scale);ctx.lineTo(8,-2*scale);ctx.stroke(); }
  ctx.beginPath();ctx.arc(0,-24*scale,5*scale,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.moveTo(0,-18*scale);ctx.lineTo(0,-4*scale);ctx.moveTo(0,-14*scale);ctx.lineTo(8*scale,-8*scale);ctx.moveTo(0,-14*scale);ctx.lineTo(-6*scale,-7*scale);ctx.moveTo(0,-4*scale);ctx.lineTo(-6*scale,7*scale);ctx.moveTo(0,-4*scale);ctx.lineTo(7*scale, bike ? 2*scale : 7*scale);ctx.stroke();ctx.restore();
}
function drawScene() {
  const w = canvas.clientWidth, h = canvas.clientHeight, pWalk = animation.walk, pBike = animation.bike;
  ctx.clearRect(0,0,w,h);
  // distant hills and route stripes
  ctx.fillStyle='#c5ddd5';ctx.beginPath();ctx.moveTo(0,151);ctx.quadraticCurveTo(w*.18,107,w*.36,153);ctx.quadraticCurveTo(w*.58,91,w*.75,149);ctx.quadraticCurveTo(w*.9,106,w,137);ctx.lineTo(w,175);ctx.lineTo(0,175);ctx.fill();
  ctx.fillStyle='#d8e7dc';ctx.fillRect(0,h*.54,w,h*.46);
  ctx.fillStyle='#e2d9c2';ctx.fillRect(0,h*.54+1,w,3);
  [h*.35,h*.75].forEach(y=>{ctx.strokeStyle='#d1a657';ctx.lineWidth=1.4;ctx.setLineDash([6,9]);ctx.beginPath();ctx.moveTo(12,y);ctx.lineTo(w-12,y);ctx.stroke();ctx.setLineDash([]);});
  // finish marker
  const finishX=w*.91;ctx.strokeStyle='#718b84';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(finishX,h*.15);ctx.lineTo(finishX,h*.89);ctx.stroke();for(let y=h*.18;y<h*.9;y+=12){ctx.fillStyle=((y/12|0)%2)?'#f8f2df':'#587b77';ctx.fillRect(finishX,y,6,6);ctx.fillRect(finishX+6,y,6,6)}
  // rain adjusted visually by wind
  const wind=values().wind;ctx.strokeStyle='rgba(53,154,190,.52)';ctx.lineWidth=1.1;rainStreaks.forEach(r=>{r.y+=r.speed;if(r.y>h)r.y=-15;r.x-=wind*.015;if(r.x>w+20)r.x=-20;if(r.x<-20)r.x=w+20;ctx.beginPath();ctx.moveTo(r.x,r.y);ctx.lineTo(r.x-wind*.08,r.y+r.len);ctx.stroke()});
  const start=58, finish=finishX-18; drawPerson(start+(finish-start)*pWalk,h*.35-2,1,false);drawPerson(start+(finish-start)*pBike,h*.75-2,1,true);
}
function setProgress(walk,bike) { animation.walk=walk;animation.bike=bike;$('walk-progress').textContent=`${Math.round(walk*100)}%`;$('bike-progress').textContent=`${Math.round(bike*100)}%`;$('walk-timeline').style.width=`${walk*100}%`;$('bike-timeline').style.width=`${bike*100}%`; }
function frame(now) { if (!animation.start) animation.start=now; const elapsed=now-animation.start, duration=4800; const totalProgress=Math.min(elapsed/duration,1); const v=values(), walkTime=v.distance/(v.walkSpeed/3.6), bikeTime=v.distance/(v.bikeSpeed/3.6), maxTime=Math.max(walkTime,bikeTime); setProgress(Math.min(1,totalProgress*maxTime/walkTime),Math.min(1,totalProgress*maxTime/bikeTime)); updateResults(totalProgress);drawScene();if(totalProgress<1)requestAnimationFrame(frame);else{animation.running=false;updateResults(1)} }
function run() { animation.start=null;animation.running=true;setProgress(0,0);requestAnimationFrame(frame); }
Object.values(inputs).forEach(input=>input.addEventListener('input',()=>{updateLabels();updateResults(1);if(!animation.running)drawScene()}));
$('run-button').addEventListener('click',run);window.addEventListener('resize',()=>{sizeCanvas();drawScene()});
updateLabels();sizeCanvas();setProgress(0,0);updateResults(1);drawScene();
