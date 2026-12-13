// One contact sheet, one detail sprite. No 3D assets are loaded on the project pages.
class LandmarkAtlas extends HTMLElement {
  connectedCallback() {
    if (this.shadowRoot) return;
    const root = this.attachShadow({mode:'open'});
    const english = document.documentElement.lang === 'en';
    const text = english ? 'Explore the models by touch, mouse or arrow keys' : '손가락이나 마우스로 훑어보세요. 방향키로도 이동할 수 있습니다.';
    root.innerHTML = `
      <style>
        :host{display:block;width:min(100%,95svh);margin:auto;color:#192a38;font:500 14px/1.45 system-ui,sans-serif}
        #sheet{position:relative;cursor:crosshair;touch-action:pinch-zoom}
        img{display:block;width:100%;height:auto;user-select:none}
        :focus-visible{outline:3px solid #bf4932;outline-offset:4px}
        #lens{position:absolute;z-index:2;pointer-events:none;background:#f6f4ee;border:2px solid #17283c;border-radius:12px;box-shadow:0 12px 36px #12172240;width:152px;overflow:hidden}
        #sample{width:152px;height:152px;background-size:2700% 2000%;background-repeat:no-repeat}
        strong{display:block;background:#17283c;color:white;text-align:center;padding:6px;font-size:13px;overflow-wrap:anywhere}
        #mark{position:absolute;width:calc(100% / 27);height:5%;outline:2px solid #c0432f;pointer-events:none}
        .help{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:12px;font-size:13px;color:#465568}
        a{white-space:nowrap;color:#a43429;font-weight:700}
        @media(max-width:560px){#lens{width:116px}#sample{width:116px;height:116px}.help{font-size:12px}}
      </style>
      <div id="sheet" tabindex="0" role="slider" aria-label="${text}" aria-valuemin="1" aria-valuemax="531" aria-valuenow="1">
        <img loading="lazy" decoding="async" src="img/landmarks.webp" width="1620" height="1200" draggable="false" alt="531 landmarks of Korea">
        <div id="mark" hidden></div><div id="lens" hidden><div id="sample"></div><strong></strong></div>
      </div>
      <div class="help"><span>${text}</span><a href="img/landmarks-full.webp" target="_blank" rel="noopener">${english?'Full image':'원본 보기'} ↗</a></div>`;
    const get = sel => root.querySelector(sel);
    const sheet=get('#sheet'), lens=get('#lens'), sample=get('#sample'), mark=get('#mark');
    const names = ["고성 건봉사 능파교","고성 육송정 홍교","철원 도피안사 삼층석탑","연천 신탄리역","속초아이 대관람차","속초 향성사지 삼층석탑","양구 고대리 지석묘","인제 한계사지 남 삼층석탑","화천 계성리 석등","포천 금수정","동두천 노르웨이 이동외과 병원","양양 선림원지 삼층석탑","파주 화석정","춘천 칠층석탑","춘천역 역사","현등사삼층석탑","Sarira Pagoda at Hoeamsa Temple Site, Yangju","Five-story Stone Pagoda in Jangjeong-ri, Ganghwa","강릉역 KTX 역사","옹진 소청도등대","강릉 신복사지 삼층석탑","의정부회룡사오층석탑","평창 탑동리 삼층석탑","강릉 굴산사지 당간지주","홍천 희망리 삼층석탑","승락사 전각","도선사 전각","원통사 전각","고양 구 일산역사","송암사 전각","학림사 전각","연산군묘 봉분","도선사 전각","백화사 전각","관음사 전각","삼천사 전각","약수사 전각","은평한옥마을 삼각산금암미술관, 진관사 일주문","연화사 전각","강릉 정자각, 홍살문, 봉분","진관사 전각","봉은사 전각","보덕사 전각","태릉 정자각, 홍살문, 봉분","화계사 전각","선림사 전각","영취사 전각","내원사 전각","구리 동구릉 건원릉 정자각","북서울꿈의숲 전망대","김포 장릉 정자각","여래사 전각","의릉 정자각, 비각, 봉분","정릉 정자각, 홍살문, 봉분","북악 팔각정","한양도성 성곽 13구간","숙정문 문루, 석축","한양도성 성곽 12구간","한양도성 성곽 16구간","한양도성 성곽 11구간","창의문 문루, 석축","한양도성 성곽 4구간","한양도성 성곽 17구간","한양도성 성곽 26구간","한양도성 성곽 5구간","한양도성 성곽 23구간","한양도성 성곽 6구간","고려대학교 본관","영휘원, 숭인원 정자각, 비각, 봉분","한양도성 성곽 28구간","청량사 전각","한양도성 성곽 29구간","혜화문 문루, 석축","한양도성 성곽 30구간","청와대 본관","한양도성 성곽 1구간","한양도성 성곽 31구간","성균관 문묘 대성전, 명륜당","칠궁 사당","한양도성 성곽 18구간","창덕궁 후원 전각","가회동 이준구 가옥","북촌 한옥마을 1구역 한옥","약사사 전각","북촌 한옥마을 2구역 한옥","한양도성 성곽 2구간","한양도성 성곽 34구간","북촌 계동길","대학로 동숭길","국립민속박물관","창경궁 전각","상암 DMC 누리꿈스퀘어, MBC 신사옥","미타사 전각","북촌 한옥마을 3구역 한옥","북촌 한옥마을 4구역 한옥","경복궁 전각","한양도성 성곽 3구간","창덕궁 전각","창덕궁 인정전","서촌 자하문로7길","국립현대미술관 서울","창경궁 홍화문, 명정전","한양도성 성곽 24구간","홍건익 가옥 안채, 사랑채","창덕궁 돈화문","황학정 정자, 부속채","국립고궁박물관","한양도성 성곽 7구간","광화문, 경복궁","운현궁 전각","사직단 제단, 홍살문","종묘 정전","정부서울청사","종묘 전각","서대문형무소역사관","우정총국","인사동길","조계사 대웅전","조계사 일주문","광화문광장","동묘(동관왕묘) 정전, 전각","세종문화회관 대극장","익선동 한옥 골목","독립문","봉원사 전각","광화문광장 세종대왕, 이순신 장군 동상","한양도성 성곽 8구간","한양도성 성곽 9구간","경희궁 흥화문, 숭정전","탑골공원 팔각정, 삼일문","흥인지문(동대문)","광화문 교보빌딩","종로타워","한양도성 성곽 10구간","서울역사박물관","종각 젊음의거리","SK 서린빌딩","보신각","한양도성 성곽 35구간","한양도성 성곽 36구간","서울식물원 온실","광장시장 먹자골목","청계광장 스프링","청계광장","동대문 두타몰, 두산타워","서울파이낸스센터","서울월드컵경기장","DDP 광장","한양도성 성곽 37구간","대한성공회 서울주교좌성당","을지로 노가리 골목","서울시청, 서울도서관","동대문디자인플라자(DDP)","연세대학교 언더우드관","하나은행 본점","덕수궁 석조전, 분수 정원","덕수궁 전각","서울광장","연남동 카페 골목","정동제일교회 벧엘예배당","신당동 떡볶이골목","환구단 황궁우","덕수궁 대한문","광희문 문루, 석축","서울시립미술관 서소문본관","한양도성 성곽 38구간","명동대성당","명동 노점 거리","연남동 경의선숲길","한국은행 화폐박물관","왕십리역","이화여자대학교 ECC","명동 밀리오레","명동 신세계백화점 본점","한양도성 성곽 39구간","암사동 선사유적지","숭례문(남대문)","남대문시장","중림동 약현성당","김포국제공항 청사 & 관제탑","AK&홍대","한양도성 성곽 14구간","연세세브란스빌딩","유플렉스 신촌점","신촌 연세로","한양도성 성곽 15구간","서울로 7017 공중보행로","망원시장","신촌 백화점 본관","서울역 광장","한양도성 성곽 32구간","LG 팰리스","서울역(문화역284+KTX)","L7 홍대","서울스퀘어","국립극장 해오름극장","한양도성 성곽 19구간","한양도성 성곽 33구간","한양도성 성곽 20구간","홍대 걷고싶은거리","메세나폴리스","남산서울타워","홍대 KT&G 상상마당","한양도성 성곽 27구간","합정 딜라이트스퀘어","한양도성 성곽 21구간","서울어린이대공원 정문","한양도성 성곽 25구간","한양도성 성곽 22구간","성수 아크로서울포레스트, 갤러리아포레","서울숲 거울연못,보행교","미타사 전각","남양주 구 팔당역","건대 맛의거리","성수 연무장길","스타시티영존","경리단길","리움미술관","더클래식500","전쟁기념관","이태원 세계음식거리","이태원 서울중앙성원","국회의사당","뚝섬 자벌레 (서울생각마루)","용산역 아이파크몰","아모레퍼시픽 본사","압구정 갤러리아 명품관 WEST","LS용산타워","여의도 LG트윈타워","용산 푸르지오 써밋","여의도한강공원 여의나루 입구","목동 현대하이페리온","압구정 로데오거리","서울아산병원 동,서관 복합타워","파크원(Parc1),더현대서울","여의도 IFC","여의도 KBS 본관","국립중앙박물관","에스트레뉴","여의도 FKI 타워 (전경련회관)","The-K타워","63빌딩","올림픽체조경기장 KSPO DOME","신사동 가로수길","울릉도 태하등대","올림픽공원 세계평화의문","노들섬 복합문화공간","하남 동사지 삼층석탑","잠실올림픽주경기장","강남 봉은사 대웅전, 미륵대불","노량진 수산시장","봉은사 전각","잠실시그마타워","롯데캐슬골드","문래창작촌","사육신묘 의절사","롯데월드타워","세빛섬","롯데월드몰 광장","잠실 롯데백화점 & 롯데호텔월드","코엑스, 트레이드타워","코엑스 센트럴플라자","잠실새내 먹자골목","선릉, 정릉 정자각, 비각, 봉분","파크 하얏트 서울","잠실 롯데월드 매직아일랜드 매직캐슬","글라스타워","포스코센터","고속터미널, 신세계백화점 강남점","강남 교보타워","국립서울현충원 현충탑","강남대로 G-LIGHT 미디어폴","강남파이낸스센터 (GFC)","파고다타워","강남역 먹자골목","이즈타워","고척스카이돔","아라타워","메리츠타워","삼성 서초사옥","대법원 본관","횡성 읍하리 삼층석탑","서초 사랑의교회","도곡 타워팰리스 3차 G동","타임스트림","에그옐로우","남한산성 수어장대","예술의전당 오페라하우스, 음악당","관음사 전각","부천 소사 4-H 훈련농장 사일로","헌릉, 인릉 정자각, 신도비각, 봉분","동해 삼화사 삼층석탑","정각사 전각","성남 봉국사 대광명전","나전역","인천국제공항 제1여객터미널","삼척 구 도경리역","천개사 전각","연주암 삼층석탑","양평 구 구둔역","광명 관감당","안양 중초사지 당간지주","청계사 사적기비","송도 트라이보울","포스코타워 송도","원주 소금산 출렁다리","인천 팔미도 등대","시흥 생금집 안채","군포 둔대교회","원주 구 반곡역사","여주 신륵사 다층전탑","수원 화성 성곽 6구간","수원 화성 성곽 23구간","수원 화성 성곽 7구간","수원 화성 장안문 전각","수원 화성 성곽 8구간","수원 화성 성곽 24구간","수원 화성 성곽 25구간","수원 화성 동장대 전각","수원 화성 성곽 11구간","수원 화성 성곽 26구간","수원 화성 성곽 12구간","수원 화성 창룡문 전각","수원 화성 성곽 13구간","수원 화성 성곽 14구간","수원 화성 성곽 15구간","수원 화성 성곽 16구간","수원 화성 성곽 1구간","수원 화성 성곽 17구간","수원 화성 성곽 27구간","수원 화성 성곽 2구간","수원 화성 화서문 전각","수원 화성 성곽 28구간","수원 화성 성곽 3구간","수원 화성 성곽 29구간","수원 화성행궁 전각","수원 화성 성곽 4구간","수원 화성 서장대 전각","수원 화성 성곽 18구간","수원 화성 성곽 19구간","수원 화성 성곽 5구간","수원 화성 성곽 20구간","수원 화성 성곽 21구간","수원 화성 성곽 22구간","이천중리삼층석탑","수원 화성 팔달문 전각","수원 화성 성곽 9구간","수원 화성 성곽 10구간","영월 주천 삼층석탑","수원역 역사","안산 구 대부면사무소","화성 용주사 오층석탑","오산 세마대","영월역","태백 본적사지 삼층석탑","용인 어비리 삼층석탑","안성 봉업사지 오층석탑","울진 죽변등대","단양 향산리 삼층석탑","충주 탑평리 칠층석탑","제천 청풍 한벽루","영주 부석사 무량수전 앞 석등","팽성읍객사 본채","봉화 분천역","음성 읍내리 삼층석탑","Five-story Stone Pagoda at Cheonheungsa Temple Site, Cheonan","진천 연곡리 석비","당진 안국사지 석탑","천안 독립기념관 겨레의 집","흥주사 삼층석탑","서산 보원사지 오층석탑","아산 읍내동 당간지주","괴산 보안사 삼층석탑","증평 남하리사지 삼층석탑","안동 도산서원 전각","청주국제공항 여객터미널","수덕사 삼층석탑","예천 개심사지 오층석탑","영양 현리 오층모전석탑","문경 구 가은역","영덕 유금사 삼층석탑","청주 용두사지 철당간","Three-story Stone Pagoda of Biamsa Temple, Jeonui","안동 월영교 월영정","안동 운흥동 오층전탑","공주 마곡사 오층석탑","홍성 고산사 삼층석탑","보은 법주사 팔상전","안동 하회마을 3구역 한옥","안동 하회마을 2구역 한옥","안동 하회마을 1구역 한옥","안동 하회마을 5구역 한옥","안동 하회마을 6구역 한옥","안동 하회마을 4구역 한옥","대통령기록관","보령 청소역","상주 화달리 삼층석탑","도림사지 삼층석탑","청송 대전사 삼층석탑","대전 한빛탑","대전 회덕 동춘당","보령 성주사지 중앙 삼층석탑","대전역 철도기관사옥","부여 정림사지 오층석탑","계룡 사계고택 은농재","옥천 용암사 동서 삼층석탑","군위 지보사 삼층석탑","의성 탑리리 오층석탑","포항 보경사 오층석탑","구미 죽장리 오층석탑","영동 심천역","논산 관촉사 석등","영동 영국사 삼층석탑","서천 성북리 오층석탑","군위 구 화본역사","문경 도천사지 삼층석탑","아인리 석탑","포항 스페이스 워크","무주 한풍루","칠곡 기성리 삼층석탑","대구 동화사 비로암 삼층석탑","익산 왕궁리 오층석탑","군산 구 임피역","경산 불굴사 삼층석탑","영천 신월리 삼층석탑","익산 구 춘포역사","동대구역 KTX 역사","대구 구 반야월역사","대구 동성로","대구 83타워","전주역 신역사","경주 황남동 한옥지구 1구역 한옥","경주 황남동 한옥지구 2구역 한옥","경주 황남동 한옥지구 3구역 한옥","경주 첨성대","경주타워","경주 교촌마을 1구역 한옥","경주 교촌마을 2구역 한옥","전주 한옥마을 1구역 한옥","전주 한옥마을 2구역 한옥","전주 한옥마을","전주 경기전 전각","전주 한옥마을 3구역 한옥","전주 풍남문","전주 전동성당","전주 한옥마을 4구역 한옥","전주 한옥마을 5구역 한옥","전주 한옥마을 6구역 한옥","전주 한옥마을 7구역 한옥","전주 한옥마을 9구역 한옥","전주 한옥마을 8구역 한옥","장수 양악탑","성주 법수사지 삼층석탑","합천 해인사 길상탑","거창 갈계리 삼층석탑","경주 불국사 전각","진안 강정리 오층석탑","완주 대원사 오층석탑","Flagpole Supports in Jisan-ri, Goryeong","김제 금산사 오층석탑","달성 현풍 석빙고","정읍 은선리 삼층석탑","청도 봉기리 삼층석탑","임실 진구사지 석등","울산 옛 호계역사","울주 석남사 승탑","부안 내소사 삼층석탑","함양 승안사지 삼층석탑","창녕 술정리 동 삼층석탑","울산대교 전망대","Six-story Stone Pagoda of Seonunsa Temple, Gochang","양산 통도사 삼층석탑","밀양 만어사 삼층석탑","울산 남창역사","남원 광한루","순창 순화리 삼층석탑","기장 장안사 대웅전","산청 법계사 삼층석탑","함안 장춘사 오층석탑","의령 보천사지 삼층석탑","김해 구 진영역","부산 범어사 전각","구 곡성역사","장성 내계리 오층석탑","구례 화엄사 동 오층석탑","영광 신천리 삼층석탑","창원컨벤션센터","진주 청곡사 삼층석탑","하동 탑리 삼층석탑","담양 개선사지 석등","함평 용천사 석등","부산 송정역","부산 영화의전당","해운대 구남로","해운대 엘시티 랜드마크타워","서면 젊음의거리","진해역","광주 성거사지 오층석탑","부산국제금융센터","국립아시아문화전당","광주송정역 KTX 역사","부산역 KTX 역사","부산타워","사천 흥사리 매향비","고성 옥천사 자방루","나주 동점문 밖 석당간","광양 중흥산성 삼층석탑","순천 선암사 동 삼층석탑","순천만국가정원 꿈의다리","화순 운주사 구층석탑","무안 목우암 석등","거제 아주동 삼층석탑","통영 세병관","통영 케이블카 하부역사","여수 흥국사 홍교","장흥 보림사 남삼층석탑","목포해상케이블카 북항승강장","목포근대역사관 1관","신안 읍리 삼층석탑","보성 득량역","영암 도갑사 오층석탑","남해 보리암 삼층석탑","여수엑스포 빅오","강진 월남사지 삼층석탑","고흥 상림리 삼층석탑","진도 금골산 오층석탑","해남 대흥사 북미륵암 삼층석탑","완도 소안면 구 당사도 등대","제주 불탑사 오층석탑","제주국제공항 여객터미널","서귀포 대정향교 대성전"];
    let selected=0, drag=null;
    function show(index) {
      selected=Math.min(names.length-1,Math.max(0,index));
      const x=selected%27, y=Math.floor(selected/27);
      const name=names[selected];
      sheet.setAttribute('aria-valuenow',selected+1);
      sheet.setAttribute('aria-valuetext',name);
      get('strong').textContent=name;
      mark.hidden=lens.hidden=false;
      mark.style.left=x*100/27+'%';
      mark.style.top=y*5+'%';
      sample.style.backgroundImage='url(img/landmarks-full.webp),url(img/landmarks.webp)';
      sample.style.backgroundPosition=x*100/26+'% '+y*100/19+'%';
      const w=sheet.clientWidth,h=sheet.clientHeight, center=w*(x+.5)/27;
      lens.style.left=Math.max(0,Math.min(w-lens.offsetWidth,center-lens.offsetWidth/2))+'px';
      const top=y*h/20-lens.offsetHeight-14;
      lens.style.top=(top+sheet.getBoundingClientRect().top>4?top:(y+1)*h/20+14)+'px';
    }
    function hide(){mark.hidden=lens.hidden=true}
    function point(e){
      const b=sheet.getBoundingClientRect(),x=Math.floor((e.clientX-b.left)*27/b.width),y=Math.floor((e.clientY-b.top)*20/b.height);
      if(x<0||x>=27||y<0||y>=20||y*27+x>=names.length)return hide();
      show(y*27+x);
    }
    sheet.onpointerdown=e=>{drag=e.pointerId;sheet.setPointerCapture(drag);point(e)};
    sheet.onpointermove=e=>{if(e.pointerType==='mouse'||drag===e.pointerId)point(e)};
    sheet.onpointerup=()=>{drag=null};
    sheet.onpointercancel=()=>{drag=null;hide()};
    sheet.onpointerleave=e=>{if(e.pointerType==='mouse')hide()};
    sheet.onblur=hide;
    sheet.onfocus=()=>{if(sheet.matches(':focus-visible'))show(selected)};
    sheet.onkeydown=e=>{
      if(e.key==='Escape')return hide();
      const delta={ArrowUp:-27,ArrowDown:27,ArrowLeft:-1,ArrowRight:1,Home:-531,End:531}[e.key];
      if(delta===undefined)return;
      e.preventDefault();e.stopPropagation();show(selected+delta);
    };
  }
}
customElements.define('landmark-atlas',LandmarkAtlas);
