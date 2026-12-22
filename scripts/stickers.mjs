import {writeFileSync} from 'node:fs'
const palette={k:'#161520',b:'#302f48',s:'#535372',l:'#9391ba',w:'#fffef9',c:'#e2def6',o:'#ff601f',r:'#c03c17',y:'#ffba43',g:'#a4edcf',p:'#bea9ff'}
for(const name of ['owl','mark','lock','mail','map','book','bug','terminal','star','receipt']){
 const grid=new Map()
 function rect(x,y,w,h,c){for(let i=x;i<x+w;i++)for(let j=y;j<y+h;j++)grid.set(i+','+j,c)}
 function circle(x,y,r,c){for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++)if(i*i+j*j<=(r+.32)**2)rect(x+i,y+j,1,1,c)}
 function box(x,y,w,h,c){rect(x,y,w,h,'k');rect(x+1,y+1,w-2,h-2,c)}
 function line(x,y,a,b,c,t=1){let n=Math.max(Math.abs(a-x),Math.abs(b-y));for(let i=0;i<=n;i++)rect(Math.round(x+(a-x)*i/n),Math.round(y+(b-y)*i/n),t,t,c)}
 if(name==='owl'||name==='mark'){
 if(name==='owl'){
 for(let n of [15,27]){box(n,41,9,5,'o');rect(n+2,42,4,1,'y');rect(n+3,44,1,1,'k')}
 circle(25,31,13,'k');circle(25,31,11,'b');circle(24,33,9,'c');circle(24,32,8,'w')
 for(let x of [19,24,29])line(x,35,x+1,36,'l'),rect(x+2,35,1,1,'l')
 circle(36,32,6,'k');circle(36,32,4,'s');rect(36,29,2,4,'b');rect(39,32,1,2,'b')
 line(34,29,47,23,'k',6);line(35,29,47,24,'o',4);line(36,29,47,24,'y')
 line(35,29,47,33,'k',5);line(36,30,47,34,'r',3)
 box(12,26,26,7,'o');rect(14,27,20,2,'y');rect(15,31,17,1,'r');box(32,27,6,6,'o')
 }
 for(let i=0;i<2;i++){for(let j=0;j<12;j++){rect(i?38-j:10,3+j,j+2,2,'k');if(j>2)rect(i?40-j:12,4+j,j-2,1,'s')}}
 for(const [y,x,w,h] of [[6,18,14,2],[8,14,22,2],[10,10,30,14],[13,8,34,8],[23,12,26,3],[26,16,18,2]])rect(x,y,w,h,'k')
 rect(15,10,20,14,'b');rect(18,8,14,3,'s');rect(21,9,8,3,'b')
 for(const x of [18,32]){circle(x,18,7,'w');rect(x-3,13,6,1,'c');circle(x-1,18,4,'k');rect(x-3,15,2,2,'w');rect(x,19,1,1,'l');rect(x+2,21,3,1,'o')}
 rect(23,19,5,3,'k');rect(24,20,3,3,'y');rect(25,22,1,2,'o')
 if(name==='owl'){
 line(11,25,2,37,'k',5);line(11,26,3,37,'o',3);line(11,26,3,36,'y')
 circle(12,32,4,'k');circle(12,32,2,'s')
 for(const [r,c] of [[11,'k'],[9,'l'],[8,'k'],[7,'w'],[5,'k']])circle(15,18,r,c)
 rect(11,14,3,3,'w');rect(16,19,2,2,'w');rect(9,11,3,1,'w');rect(7,13,1,3,'w')
 }}
 if(name==='lock'){circle(12,9,7,'k');circle(12,9,5,'y');circle(12,9,3,'w');box(3,9,19,14,'o');rect(5,10,15,2,'y');circle(12,15,2,'k');rect(11,15,3,5,'k')}
 if(name==='mail'){box(1,5,24,17,'c');line(2,19,12,10,'k');line(23,19,12,10,'k');for(let i=0;i<10;i++)rect(2+i,6+i,22-2*i,1,'y');line(2,6,12,15,'k');line(23,6,13,15,'k');circle(13,15,3,'k');circle(13,15,2,'o')}
 if(name==='map'||name==='book'){for(let i=0;i<24;i++)rect(i+1,4+Math.floor(Math.abs(i-12)/4)*(name==='book'?-1:1),1,16,'k');for(let i=0;i<24;i++)if(i&&i!==12&&i!==23)rect(i+1,5+Math.floor(Math.abs(i-12)/4)*(name==='book'?-1:1),1,13,name==='book'?'w':'g');if(name==='book')for(let x of [4,16])for(let y of [6,9,12])rect(x,y,6,1,'s');else{circle(16,7,5,'k');circle(16,7,4,'o');circle(16,7,2,'w');line(16,12,16,14,'k',2)}}
 if(name==='bug'){circle(12,8,5,'k');for(let i of [5,12,18])line(2,i,22,i,'k',2);circle(12,14,8,'k');circle(12,14,6,'o');rect(12,8,1,12,'k');for(let i of [9,15])for(let j of [12,16])rect(i,j,2,2,'k')}
 if(name==='terminal'){box(1,3,24,19,'b');rect(2,4,22,3,'p');line(5,10,9,14,'g');line(9,14,5,18,'g');rect(12,17,7,2,'w')}
 if(name==='star'){for(let i=0;i<12;i++){let a=Math.floor(13/(i+1));rect(13-a,13-i,2*a+1,2*i+1,'k')}rect(11,11,5,5,'y')}
 if(name==='receipt'){box(4,1,17,23,'w');for(let i of [5,8,11])rect(7,i,11,1,'l');line(8,16,11,19,'k',2);line(11,19,17,13,'k',2)}
 let paths={}
 for(const [pos,c] of grid)paths[c]=(paths[c]||'')+'M'+pos+'h1v1h-1Z'
 const art=Object.entries(paths).map(([c,d])=>'<path fill="'+palette[c]+'" d="'+d+'"/>').join('')
 writeFileSync('public-demo/'+name+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+(name==='owl'?'-2 0 59 50':name==='mark'?'7 2 36 27':'-2 -2 31 31')+'" shape-rendering="crispEdges">'+art+'</svg>')
}
