// The quarters of the park whose ordinary buildings get park houses instead of office blocks. Outlines in metres on the frame of plan.mjs.
// Names of the houses come from OpenStreetMap. The looks are ESTIMATES in the spirit of each quarter; roofs follow the satellite picture where trees leave a view.
// `south`: corners beyond this line are left out. There the mapped house holds the open station of the Festival Train, which garden-train.mjs builds.
export const QUARTERS = {
  fair: { id: 'everland-global-fair', name: '에버랜드 글로벌 페어', en: 'Everland Global Fair', at: [205, -150], style: 'fair', outline: [[28, -126], [86, -130], [88, -236], [140, -262], [178, -268], [238, -262], [243, -212], [262, -150], [262, -55], [180, -40], [124, -24], [82, -24], [70, -72], [30, -74]] },
  village: { id: 'everland-aesop-village', name: '에버랜드 이솝 빌리지 가게와 식당', en: "Everland Aesop's Village Shops", at: [-136, -62], style: 'village', outline: [[-184, -120], [-88, -122], [-86, -92], [-112, -78], [-114, 4], [-160, 4], [-184, -30]] },
  holland: { id: 'everland-holland-village', name: '에버랜드 홀랜드 빌리지', en: 'Everland Holland Village', south: 203, at: [-100, 186], style: 'holland', outline: [[-142, 170], [-46, 168], [-42, 200], [-146, 200]] },
  middle: { id: 'everland-central-shops', name: '에버랜드 카니발 광장 가게', en: 'Everland Carnival Square Shops', at: [-70, 106], style: 'village', outline: [[-138, 128], [-92, 124], [-92, 78], [-62, 74], [4, 88], [2, 118], [-66, 110], [-84, 158], [-138, 158]] },
  stadium: { id: 'everland-grand-stadium', name: '에버랜드 그랜드 스타디움', en: 'Everland Grand Stadium', at: [16, 262], style: 'hall', outline: [[-30, 216], [64, 208], [64, 310], [-30, 312]] },
  east: { id: 'everland-american-adventure', name: '에버랜드 아메리칸 어드벤처 건물', en: 'Everland American Adventure Halls', at: [150, 230], style: 'hall', outline: [[92, 162], [186, 152], [196, 200], [182, 205], [214, 262], [212, 300], [92, 300], [90, 205]] },
};
