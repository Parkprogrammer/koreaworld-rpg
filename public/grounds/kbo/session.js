import { autoBat, autoPitch, initial, play, swingCode } from './rules.js';
import { teams, hosts, hitter, fielder } from './teams.js';
import { encode, decode, stamp } from './wire.js';

// The elected scorekeeper accepts a pitch and a swing only from the
// corresponding slots. Each packet stands on its own for a late arrival.
const nearest = t => Math.round(t/50)*50;
const compare = (a,b) => a.id<b.id?-1:a.id>b.id?1:0;
export class Match {
  constructor(park,now,day) {
    this.park=park;
    this.role=0;
    this.owners=new Map();
    this.link=null;
    this.cache=new Map();
    this.leader=false;
    this.count=1;
    const options=hosts(park.id),home=options[day%options.length];
    this.start((home+1+day%9)%10,home,now);
  }
  start(away,home,now) {
    if(teams[home]?.park!==this.park.id || !teams[away] || away===home || (this.link&&(!this.leader||!this.s.over&&this.count>1)))return false;
    this.s=initial(away,home);
    this.last='';
    this.begin(now+6500);
    return true;
  }
  begin(time) {
    this.t=nearest(time);
    this.pitch=this.bat=this.command=0;
    this.result=this.preview=null;
    this.seed=Math.imul(stamp(this.t)+65536*(this.s.clubs[1]*10+this.s.clubs[0]+1),0x9e3779b1);
  }
  get pitcher(){return fielder(this.s,0);}
  get batter(){return hitter(this.s);}
  get mine(){return !this.link||this.leader;}
  get online(){return !!this.link;}
  choose(role){
    if(!Number.isInteger(role)||role<0||role>20||role&&this.owners.has(role)&&role!==this.role)return false;
    this.owners.delete(this.role);
    this.role=role;
    this.command=0;
    if(role)this.owners.set(role,this.link?.id||'local');
    return true;
  }
  throw(code,now){
    if(this.s.over||this.role!==this.pitcher||this.command||this.pitch||now>this.t-(this.online?2100:950)||!Number.isInteger(code)||code<1||code>75)return false;
    this.command=code;
    if(this.mine){
      if(!this.online)this.t=nearest(now+1360);
      this.pitch=code;
    }
    return true;
  }
  swing(cell,now) {
    const diff=(now-this.t)/1000;
    if(this.s.over||this.role!==this.batter||this.command||this.bat||!this.pitch||!Number.isInteger(cell)||cell<0||cell>8||diff< -1.1||diff>.19)return false;
    this.command=Math.abs(diff+.052)>.255?47:swingCode(cell,Math.max(0,Math.min(4,2+Math.round((diff+.052)/.083))));
    if(this.mine)this.bat=this.command;
    return true;
  }
  adopt(m){
    if(this.t!==m.t||this.s.clubs.join()!==m.state.clubs.join()){
      if(this.result)this.last=this.result.kind;
      this.s=m.state;
      this.begin(m.t);
    } else if(this.s!==m.state){
      this.s=m.state;
      this.preview=null;
    }
    this.pitch=m.pitch;
    this.bat=m.bat;
  }
  peers(link,now){
    if(link!==this.link){
      this.disconnect();
      this.link=link;
      this.since=now;
    }
    const id=link.id, list=[];
    for(const peer of link.read()){
      let msg=this.cache.get(peer.token);
      if(!msg){
        msg=decode(peer.token,now,this.park.id);
        if(this.cache.size>=80)this.cache.clear();
        if(msg)this.cache.set(peer.token,msg);
      }
      if(msg&&!msg.state.over&&now>msg.t+42500)continue;
      if(msg && peer.id!==id)list.push({...msg,id:peer.id});
    }
    list.push({id,leader:this.leader,role:this.role});
    list.sort(compare);
    this.count=list.length;
    this.owners.clear();
    for(const p of list)if(p.role&&!this.owners.has(p.role))this.owners.set(p.role,p.id);
    if(this.role&&this.owners.get(this.role)!==id){this.role=0;this.command=0;}
    const host=list.find(p=>p.leader)||list[0];
    this.leader=host.id===id&&now-this.since>=850;
    if(host.id!==id&&host.leader){
      // Ignore a delayed packet from a previous pitch of this same leader.
      if(host.id!==this.host||host.t>=this.t||host.state.over)this.adopt(host);
      this.host=host.id;
    }
    if(this.leader){
      this.host=id;
      for(const p of list){
        if(p.id===id||p.leader||p.t!==this.t||this.owners.get(p.role)!==p.id)continue;
        if(p.role===this.pitcher&&p.pitch&&!this.pitch&&now<this.t-1050)this.pitch=p.pitch;
        if(p.role===this.batter&&p.bat&&!this.bat&&now>=this.t-1250&&now<this.t+1350)this.bat=p.bat;
      }
    }
  }
  disconnect(){
    if(this.link && this.link.token===this.packet)this.link.token='';
    this.link=null;
    this.leader=false;
    this.host=null;
    this.cache.clear();
    this.count=1;
    this.owners.clear();
    if(this.role)this.owners.set(this.role,'local');
  }
  tick(now,link=null){
    if(link)this.peers(link,now);
    else if(this.link)this.disconnect();
    const s=this.s,delta=(now-this.t)/1000;
    if(!s.over && this.mine){
      if(!this.pitch && delta>=-(this.owners.has(this.pitcher)?1.1:2.1))this.pitch=autoPitch(this.seed);
      if(this.pitch&&!this.bat) {
        if(!this.owners.has(this.batter))this.bat=autoBat(s,this.pitch,this.seed);
        else if(delta>=(link?1.35:.19))this.bat=1;
      }
    }
    // Show an incoming ball before the batter chooses to swing. Local
    // feedback is immediate. Other clients buffer a brief network delay.
    const batting=this.role===this.batter;
    const choice=this.bat||(batting?this.command:0);
    if(this.pitch && (!this.preview||this.preview.pitchCode!==this.pitch||this.preview.choice!==choice)){
      this.preview={...play(s,this.park,this.pitch,choice||1,this.seed),choice,pitchCode:this.pitch};
    }
    this.time=delta-(link&&this.owners.has(this.batter)&&!batting?1.35:0);
    this.result=this.bat?this.preview:null;
    const p=this.result;
    if(p && !s.over && this.mine && delta>=p.duration+(link?1.65:0)){
      const changed=p.s.half!==s.half;
      this.s=p.s;
      this.last=p.kind;
      this.begin(now+(p.s.over?0:changed?7000:this.owners.has(fielder(p.s,0))?6100:3500));
      this.time=(now-this.t)/1000;
    }
    if(link){
      const a=this.leader?this.pitch:this.role===this.pitcher?this.command:0;
      const b=this.leader?this.bat:this.role===this.batter?this.command:0;
      if(this.sentState!==this.s||this.sentT!==this.t||this.sentRole!==this.role||
        this.wasLeader!==this.leader||this.sentPitch!==a||this.sentBat!==b){
        this.packet=encode(this.s,this.t,this.role,this.leader,a,b);
        this.sentState=this.s;this.sentT=this.t;this.sentRole=this.role;
        this.wasLeader=this.leader;this.sentPitch=a;this.sentBat=b;
      }
      link.token=this.packet;
    }
  }
  get shown(){
    return this.result && this.time>=this.result.call ? this.result.s : this.s;
  }
}
