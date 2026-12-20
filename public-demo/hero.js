import * as THREE from './vendor/three.module.js';

const canvas=document.getElementById('audit-canvas');
const host=document.querySelector('.hero-art');
const buttons=[...document.querySelectorAll('.lens-tab')];
const title=document.getElementById('lens-title');
const detail=document.getElementById('lens-detail');
const lenses=[
  {title:'Security',detail:'Customer boundaries and risky code paths',short:'SECURITY'},
  {title:'User journeys',detail:'Real staging steps and first failed outcomes',short:'JOURNEYS'},
  {title:'FDE operations',detail:'Architecture, resilience, and delivery gaps',short:'OPERATIONS'},
  {title:'Product engineering',detail:'Audience paths, onboarding, and conversion gaps',short:'PRODUCT'}
];
let active=0,renderer,scene,camera,cards=[],frame=0,visible=true;
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');

function sheetTexture(label,index){
  const sheet=document.createElement('canvas');sheet.width=512;sheet.height=600;
  const c=sheet.getContext('2d');c.fillStyle='#f3f0e8';c.fillRect(0,0,512,600);
  c.fillStyle='#111a17';c.fillRect(0,0,512,10);
  c.font='bold 31px Arial';c.fillText('SAAS AUDIT / MCP',33,58);
  c.font='bold 49px Arial';c.fillText(label,33,144);
  c.strokeStyle='#667069';c.lineWidth=2;
  for(let n=0;n<4;n++){const y=220+n*68;c.beginPath();c.moveTo(33,y);c.lineTo(475,y);c.stroke();c.fillStyle=n===index%4?'#f3653e':'#bcc5b9';c.fillRect(34,y+17,24,24);c.fillStyle='#5f6c64';c.fillRect(80,y+20,250-(n*28),6)}
  c.fillStyle='#111a17';c.font='bold 27px Arial';c.fillText('EVIDENCE  /  NEXT STEP',33,547);
  const texture=new THREE.CanvasTexture(sheet);texture.colorSpace=THREE.SRGBColorSpace;return texture;
}
function setup(){
  try{renderer=new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});}catch{return false}
  renderer.setClearColor(0x000000,0);renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  scene=new THREE.Scene();
  camera=new THREE.OrthographicCamera(-3,3,3,-3,.1,30);
  camera.position.set(0,1.1,10);camera.lookAt(0,0,0);
  const geometry=new THREE.BoxGeometry(1.85,2.35,.07);
  lenses.forEach((lens,index)=>{
    const material=new THREE.MeshBasicMaterial({map:sheetTexture(lens.short,index),transparent:true,opacity:1});
    const card=new THREE.Mesh(geometry,material);
    card.position.set((index-1.5)*1.16,(index-1.5)*.13,index*.16);
    card.rotation.set(-.07,(index-1.5)*.09,(index-1.5)*-.035);
    scene.add(card);
    const edges=new THREE.LineSegments(new THREE.EdgesGeometry(geometry),new THREE.LineBasicMaterial({color:0x111a17,transparent:true,opacity:.65}));
    card.add(edges);cards.push(card);
  });
  document.documentElement.classList.add('has-webgl');
  resize();return true;
}
function resize(){
  if(!renderer)return;
  const w=Math.max(1,host.clientWidth),h=Math.max(1,host.clientHeight);
  renderer.setSize(w,h,false);
  const aspect=w/h;camera.left=-3.05*aspect;camera.right=3.05*aspect;camera.top=3.05;camera.bottom=-3.05;camera.updateProjectionMatrix();
  render();
}
function render(){renderer?.render(scene,camera)}
function animate(){
  frame=0;if(!renderer||!visible||document.hidden)return;
  let moving=false;
  cards.forEach((card,index)=>{
    const selected=index===active;
    const tx=(index-1.5)*1.16,ty=(index-1.5)*.13+(selected ? .35 : 0),tz=index*.16+(selected ? 1.2 : 0);
    const targetOpacity=selected?1:.76;
    card.material.color.setHex(selected?0xffffff:0xd8d9d1);
    card.children[0].material.color.setHex(selected?0xf3653e:0x111a17);
    if(reduced.matches){card.position.set(tx,ty,tz);card.material.opacity=targetOpacity}
    else{
      for(const [axis,target] of [['x',tx],['y',ty],['z',tz]]){const delta=target-card.position[axis];card.position[axis]+=delta*.14;if(Math.abs(delta)>.004)moving=true}
      const delta=targetOpacity-card.material.opacity;card.material.opacity+=delta*.14;if(Math.abs(delta)>.004)moving=true;
    }
  });
  render();if(moving)frame=requestAnimationFrame(animate);
}
function choose(index){
  active=index;title.textContent=lenses[index].title;detail.textContent=lenses[index].detail;
  buttons.forEach((button,i)=>{button.classList.toggle('active',i===index);button.setAttribute('aria-pressed',String(i===index))});
  if(frame)cancelAnimationFrame(frame);frame=requestAnimationFrame(animate);
}
buttons.forEach((button,index)=>button.addEventListener('click',()=>choose(index)));
if(setup()){
  new ResizeObserver(resize).observe(host);
  new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;if(visible)choose(active)},{threshold:0}).observe(host);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)choose(active)});
  reduced.addEventListener('change',()=>choose(active));
  choose(0);
}
