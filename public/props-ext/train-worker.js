// 정밀 열차 모델을 화면 스레드 밖에서 만든다(trains.js가 부름). 받는 것: 모델 이름, 보내는 것: { name, d 꼭짓점 배열들 }
import { carData } from './train-models.js';
self.onmessage = e => { const d = carData(e.data); self.postMessage({ name: e.data, d }, Object.values(d).map(a => a.buffer)); };
