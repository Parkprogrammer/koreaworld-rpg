// Shopping streets outside Seoul whose walls and shop fronts follow the real street. Files: data/<name>/<area>.json (walls), data/<name>/fronts/<name>-<area>.json (fronts).
import * as dongseongno from '../dongseongno/areas.mjs';
import * as seomyeon from '../seomyeon/areas.mjs';
import * as biff from '../biff/areas.mjs';
import * as gunam from '../gunam/areas.mjs';
import * as gwangan from '../gwangan/areas.mjs';
import * as choryang from '../choryang/areas.mjs';
import * as jangjeon from '../jangjeon/areas.mjs';
import * as myeongnyun from '../myeongnyun/areas.mjs';
import * as gamcheon from '../gamcheon/areas.mjs';
import * as huinnyeoul from '../huinnyeoul/areas.mjs';
import * as songjeong from '../songjeong/areas.mjs';
import * as gijang from '../gijang/areas.mjs';
import * as dalmaji from '../dalmaji/areas.mjs';
import * as oncheon from '../oncheon/areas.mjs';
import * as songdo from '../songdo/areas.mjs';
import * as dadaepo from '../dadaepo/areas.mjs';
import * as sajik from '../sajik/areas.mjs';
import * as beomil from '../beomil/areas.mjs';
import * as daeyeon from '../daeyeon/areas.mjs';
import * as yeonhwa from '../yeonhwa/areas.mjs';
import * as ilgwang from '../ilgwang/areas.mjs';
import * as chilam from '../chilam/areas.mjs';
import * as imrang from '../imrang/areas.mjs';
import * as yonggung from '../yonggung/areas.mjs';
import * as paldo from '../paldo/areas.mjs';
import * as igidae from '../igidae/areas.mjs';
import * as yongho from '../yongho/areas.mjs';
import * as munhyeon from '../munhyeon/areas.mjs';
import * as taejong from '../taejong/areas.mjs';
import * as gudeok from '../gudeok/areas.mjs';
import * as seunghak from '../seunghak/areas.mjs';
import * as myeongji from '../myeongji/areas.mjs';
import * as ocean from '../ocean/areas.mjs';
import * as daehang from '../daehang/areas.mjs';
import * as cheonseong from '../cheonseong/areas.mjs';
import * as sasang from '../sasang/areas.mjs';
import * as gupo from '../gupo/areas.mjs';
import * as hwamyeong from '../hwamyeong/areas.mjs';
import * as sanseong from '../sanseong/areas.mjs';
import * as beomeosa from '../beomeosa/areas.mjs';
import * as bufs from '../bufs/areas.mjs';
import * as guseo from '../guseo/areas.mjs';
import * as seodong from '../seodong/areas.mjs';
import * as anrak from '../anrak/areas.mjs';
import * as yeonsan from '../yeonsan/areas.mjs';
import * as busanhall from '../busanhall/areas.mjs';
import * as yangjeong from '../yangjeong/areas.mjs';
export const PLACES = { seomyeon, dongseongno, biff, gunam, gwangan, choryang, jangjeon, myeongnyun, gamcheon, huinnyeoul, songjeong, gijang, dalmaji, oncheon, songdo, dadaepo, sajik, beomil, daeyeon, yeonhwa, ilgwang, chilam, imrang, yonggung, paldo, igidae, yongho, munhyeon, taejong, gudeok, seunghak, myeongji, ocean, daehang, cheonseong, sasang, gupo, hwamyeong, sanseong, beomeosa, bufs, guseo, seodong, anrak, yeonsan, busanhall, yangjeong };
/** The place a point belongs to and its area there, or null */
export function placeOf(x, z) {
  for (const [name, p] of Object.entries(PLACES)) { const area = p.areaOf(x, z); if (area) return { name, area }; }
  return null;
}
