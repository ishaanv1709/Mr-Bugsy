import {purchase,refresh,receipt} from './model.js'
const root=document.getElementById('studio')
let order,online
function open(){
 root.innerHTML='<h2>After the sun sets</h2><p>Learn landscape photography · 8 lessons · $49</p><label>Your profile <select id="name"><option>Maya</option><option>Alex</option></select></label><label><input id="news" type="checkbox"> Send me weekly photography tips</label><label>Course service <select id="service"><option value="offline">Temporarily offline</option><option value="online">Online</option></select></label><button id="pay">Buy course · $49</button><small>Simulation only · no real payment or email</small>'
 root.querySelector('#pay').onclick=()=>{
 online=root.querySelector('#service').value==='online'
 order=purchase(root.querySelector('#name').value,root.querySelector('#news').checked,online)
 render()
 }
}
function render(){
 root.innerHTML='<h2>Thanks, '+order.name+'</h2><p>Payment received · $49</p><strong id="message">'+receipt(order)+'</strong><p id="access">'+(order.enrolled?'Lesson 1 unlocked':'Course locked')+'</p><p id="preference">Weekly tips: '+(order.newsletter?'On':'Off')+'</p>'+(online?'':'<button id="restore">Restore course service</button>')+(order.enrolled?'<button id="start">Start lesson 1</button>':'')+'<button id="reset">Start over</button>'
 if(!online)root.querySelector('#restore').onclick=()=>{online=true;order=refresh(order,online);render()}
 if(order.enrolled)root.querySelector('#start').onclick=()=>{root.innerHTML='<h2>Lesson 1 · Blue hour</h2><p>Set up before sunset. Use a tripod and compare a one-second exposure with a four-second exposure.</p><button id="reset">Start over</button>';root.querySelector('#reset').onclick=open}
 root.querySelector('#reset').onclick=open
}
open()
