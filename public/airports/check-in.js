import {kioskX,kioskZ} from './kiosk.js';
import {period,closes} from './service.js';

const tr=text=>globalThis.__i18n?.tr?.(text)??text;
const dwell=.8;

// A printed seat is a preference. The flight room resolves conflicts on
// departure, so a kiosk never holds a multiplayer seat for a no-show.
export function regionalCheckIn() {
  let side=0, held=0, pass;
  function reset(){
    side=held=0;
    pass=undefined;
  }
  function scan(x,z,dt,current,t,toast) {
    const near=z>kioskZ+.36 && z<kioskZ+1.29 && Math.abs(Math.abs(x)-kioskX)<.63;
    const at=near?Math.sign(x):0;
    if(at!==side){
      side=at;
      held=0;
      if(at)toast(tr(at<0?'창가석 수속 · 잠시 멈춰 주세요.':'통로석 수속 · 잠시 멈춰 주세요.'));
    }
    if(!at || held>=dwell)return;
    held+=Math.min(.2,dt);
    if(held+1e-9<dwell)return;
    held=dwell;
    let flight=current(t);
    // The board rotates after departure. Issue the next boarding window
    // if this flight has already closed its gate.
    if(flight.elapsed>=closes)flight=current(t,(flight.start+period)*1000);
    const row=8+Math.abs(flight.slot%14);
    const label=row+(at<0?'A':'C');
    pass={slot:flight.slot, number:flight.number, to:flight.dest.code, label};
    toast(tr('{0}행 {1} · 01번 탑승구 · {2}석 · 보안검색대로 이동하세요.')
      .replace('{0}',pass.to).replace('{1}',pass.number).replace('{2}',label));
  }
  function validate(flight,toast){
    if(!pass)return;
    if(pass.slot!==flight.slot||pass.number!==flight.number||pass.to!==flight.dest.code){
      pass=undefined;
      toast(tr('항공편이 변경됐습니다. 기내에서 빈 좌석을 선택하세요.'));
    }
  }
  return {scan,validate,reset,get seat(){return pass?.label;}};
}
