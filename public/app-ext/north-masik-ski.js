// Original sign, glazing and wood cells, shared by the two stations
// and the dining room. 1,363 m is the published summit elevation.
export { createScenery } from './north-masik-cable.js';

export function paintHeritage(g,cell,lamps){
  if(cell<1||cell>11)return false;
  let seed=459+cell;
  const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
  const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
  function grad(x,y,w,h,...colors){
    const a=g.createLinearGradient(0,y,0,y+h);
    colors.forEach((color,k)=>a.addColorStop(k/(colors.length-1),color));
    fill(x,y,w,h,a);
  }
  function label(s,x,y,w,h,color){
    g.font='900 '+h+'px sans-serif';
    g.textAlign='center';g.textBaseline='middle';
    g.fillStyle=color;g.fillText(s,x,y,w);
  }
  function stroke(x,y,u,v,w,c){
    g.beginPath();g.moveTo(x,y);g.lineTo(u,v);
    g.lineWidth=w;g.strokeStyle=c;g.stroke();
  }
  if(cell===1){
    if(lamps)return true;
    grad(0,0,256,256,'#c9d8db','#8096a3','#5a778c','#acb4b7');
    for(let i=0;i<22;i++){
      fill(1,5+i*11,255,4,'#95aab5');
      fill(0,8+i*11,256,3,'#334959');
    }
    fill(0,0,12,256,'#a2b4b9');
    fill(8,0,5,256,'#425663');
    for(const y of [14,226])fill(2,y,8,9,'#dae1e4');
  }else if(cell===4){
    if(lamps)grad(0,0,256,256,'#51301b','#d68537','#85442b');
    else grad(0,0,256,256,'#8da4ae','#c7c7b5','#635648','#504842');
    for(let i=0;i<4;i++){
      const x=3+i*64;
      if(!lamps){
        fill(x+1,9,49,7,'#d9ddd4');
        fill(x+3,18,6,124,'#94afbb');
      }else fill(x+8,28,34,15,'#ffe5a8');
      fill(x-2,0,5,256,lamps?'#482e1c':'#6a402f');
      fill(x+5,0,2,256,lamps?'#854b2c':'#b07756');
    }
    for(const y of [1,176,241])fill(0,y,256,14,lamps?'#2e1e19':'#6b4630');
  }else if(cell===6){
    fill(0,0,256,256,lamps?'#3b1714':'#b62727');
    for(let i=-1;i<=4;i++)stroke(94*i-41,281,94*i+53,-28,42,lamps?'#7a4939':'#ffedd7');
  }else if(cell===9||cell===10){
    if(lamps)return true;
    for(let i=0;i<8;i++){
      const u=i*32;
      grad(0,u,256,32,'#714024','#ac7143','#995832','#5b3824');
      for(let j=0;j<7;j++){
        const x=rand()*265-60,y=u+5+rand()*21;
        stroke(x,y,x+14+rand()*111,y+1,.71,'#894f31');
      }
      fill(0,u+30,256,2,'#4b3024');
    }
    if(cell===10){
      for(const x of [2,245]){
        fill(x,0,9,256,'#68412d');
        fill(x+2,0,2,256,'#eca76b');
      }
    }
  }else if(cell===11){
    grad(0,0,256,256,lamps?'#fccb78':'#fff4cf',lamps?'#fce4ab':'#fff0c5');
  }else{
    const tickets=cell===5,lodge=cell===8,top=cell===3;
    const text=top?'대화봉 승강장':tickets?'표파는곳':lodge?'대화봉 휴게소':'마식령스키장';
    const color=lamps?'#ffde83':tickets?'#fff7e9':'#f9e4a2';
    const c=lamps?'#2b180d':tickets?'#9e211e':lodge?'#5c3325':'#214b70';
    fill(0,0,256,256,c);
    for(const y of [12,236])fill(4,y,248,6,lamps?'#c38039':'#e0c287');
    const size=top||cell===7?131:168,base=top||cell===7?87:125;
    label(text,129,base+8,239,size,lamps?'#9a4914':'#272527');
    label(text,128,base,239,size,color);
    if(top)label('1 363 m',128,192,126,56,lamps?'#ffd082':'#f7ebcc');
    if(cell===7)label('MASIKRYONG',128,194,189,54,lamps?'#ffba61':'#f9f1da');
  }
  return true;
}
