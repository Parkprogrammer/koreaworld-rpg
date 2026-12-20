// The southernmost occupied 250 m cell in each 16 km strip, rounded
// outwards to kilometres. The exact island and border test is only loaded
// close to this envelope, on a jump or while travelling overland.
const edge = [246,234,206,58,39,12,12,12,18,21,22,19,30,21,23,47,70,82,81,82,81,82,82,94,281,289,308,320,332,351,353,362,472,496,508,517,521];
export const possible = (x,z) => z < -11000 && -z >= edge[Math.floor((x+256000)/16000)]*1000;

export function regionTravel(streamer, pause, toast, load = () =>
  import(/* @vite-ignore */ new URL('app-ext/crossing.js', document.baseURI).href)) {
  let inside, confirmCrossing, busy=false;
  function needed(x,z,moving=false) {
    if (busy) return true;
    if (streamer.korea?.north) {
      // Keep the scenery when stepping out onto a pier or circling an
      // island. Return trips to KR always release it, even at the frontier.
      return z>-130000 && !inside?.(x,z,moving ? 3 : 0);
    }
    return possible(x,z) && (!inside || inside(x,z));
  }
  async function travel(x,z,spawn=false) {
    if (busy) return false;
    busy=true;
    try {
      if (streamer.korea?.north) {
        streamer.korea.disableNorth();
        return true;
      }
      if (!inside) {
        const api = await load();
        inside = await api.locate();
        confirmCrossing = api.confirmCrossing;
      }
      if (!inside(x,z)) return true;
      async function enter() {
        const kr = await streamer.enableKorea();
        await kr.enableNorth();
        try {
          await kr.north.warm(x,z);
          await streamer.ensureInitial(x,z);
        } catch(e) {
          kr.disableNorth();
          throw e;
        }
      }
      if (spawn) { await enter(); return true; }
      pause();
      return await confirmCrossing(enter);
    } catch(e) {
      console.warn('Travel',e);
      toast('지도를 불러오지 못했습니다. 연결을 확인하고 다시 시도해 주세요.',true);
      return false;
    } finally { busy=false; }
  }
  return { needed, travel, get busy() { return busy; } };
}
