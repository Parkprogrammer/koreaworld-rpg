// What stands where, how large it is, when it served, and when one may go in. Facts only; what is estimated is said here and at the board.
// SHIPS. Gunsan: USS LST-849 of the LST-542 class, 100 m by 15 m, commissioned 16 January 1945, acquired 22 December 1958 as Wi Bong, retired 31 December 2006,
//   place 35.98966 N 126.71716 E (Wikipedia "USS LST-849"; museumships.us). Fee and closing day: guides that quote the city, 2026, and its joint ticket (2,000 + 500 +
//   500 + 1,000 won). Hours: Korea Tourism Organization.
// Sapgyo-ho: USS Pender County LST-1080, later Hwa San 679, 100 m by 15 m, acquired 1959, retired 30 November 1999 (Wikipedia; museumships.us), and USS Rogers DD-876,
//   later Jeon Ju 925, launched 20 November 1944, transferred 11 August 1981, retired 31 December 1999, place 36.89139 N 126.82528 E (Wikipedia "USS Rogers"). Size of the
//   destroyer: about 120 m by 12.5 m by the Korea Tourism Organization, 118.9 m by 12.5 m for her sister Jeon Buk (Yonhap, 5 July 2021). Both ships are closed inside for
//   works since August 2026 by a visitor's report of that month, so nobody goes on board here.
// Yeosu: 35.3 m over all, hull 26.24 m, 10.62 m wide, finished on 19 February 2014 (Kyunghyang Shinmun, 21 February 2014). Free, all year.
// Namhae: built by the navy in 1980, given to the county on 31 December 1999, 500 won (Korea Tourism Organization). Its size is ESTIMATED.
// Tongyeong: two turtle ships after the types of the Left Navy of Jeolla and of the Tongjeyeong, the turtle ship that lay in the Han River from 1990 (34 m by 10 m, 6.3 m high,
//   OhmyNews), and a panokseon. Hours and fee: guides of 2025 and 2026. Sizes of the others are ESTIMATED.
// Places in the water and headings are laid along the shore of the game map, ESTIMATED: Sapgyo-ho 43 m and 60 m from the listed point, Yeosu on the open square.
// Left out: Gangneung (the ship was broken up in 2021, the submarine moved away in 2024), Goseong Danghangpo (towed away in 2020), Geoje (gone), Gimpo (the game map already
//   has the outline of that ship as a building).

/** at: [east, south] metres from the place, heading: of the bow, on: 'sea' (y from the water) or 'ground' with lift metres under its water line
 *  board: [east, south] of the board, else it stands at the gate. guess: the sizes are estimated
 *  gate: { z: along the ship, side: 1 port, -1 starboard, gap: metres to the quay }; since, until: years told on the board
 *  fee: won for an adult; hours: { summer, winter, last } with winter from November to February; rest: { week, moves, feast } */
const SUMMER = [9, 18], WINTER = [9, 17];
export const SITES = {
  gunsan: {
    ko: '진포해양테마공원', lat: 35.98966, lon: 126.71716, fee: 1000, hours: { summer: SUMMER, winter: WINTER, last: .5 }, rest: { week: 1 },
    walk: { at: [-46, 6], heading: 117, half: 42, wide: 5 },
    show: [
      { kind: 'lst', ko: '위봉함', type: '상륙함', at: [0, 0], heading: 117, on: 'sea', length: 100, beam: 15.2, number: '676', since: 1945, until: 2006, gate: { z: -8, side: -1, gap: 6 },
        notes: ['1945년 1월에 취역한 배입니다. 1958년 12월에 우리 해군이 넘겨받았습니다'] },
    ],
  },
  sapgyo: {
    ko: '삽교호 함상공원', lat: 36.89139, lon: 126.82528, hours: { summer: SUMMER, winter: WINTER, last: 1 }, rest: { week: 1, moves: true, feast: true }, works: true,
    walk: { at: [-60, 42], heading: 139, half: 40, wide: 5 },
    show: [
      { kind: 'lst', ko: '화산함', type: '상륙함', at: [-17, 55], heading: 319, on: 'sea', length: 100, beam: 15.2, number: '679', until: 1999, gate: { z: 8, side: 1, gap: 12 },
        notes: ['1959년에 우리 해군이 넘겨받았습니다'] },
      { kind: 'destroyer', ko: '전주함', type: '구축함', at: [-3, 43], heading: 319, on: 'sea', length: 119, beam: 12.5, number: '925', since: 1945, until: 1999, board: [-50, 30],
        notes: ['1944년 11월에 진수한 배입니다. 1981년에 우리 해군이 넘겨받았습니다'] },
    ],
  },
  yeosu: {
    ko: '이순신광장', lat: 34.7396, lon: 127.7363, fee: 0, hours: null, rest: null,
    walk: { at: [-24, 12], heading: 185, half: 26, wide: 4 },
    show: [
      { kind: 'turtle', ko: '전라좌수영 거북선', type: '복원 거북선', at: [-37, 8], heading: 185, on: 'ground', lift: 1.15, length: 35.3, hull: 26.24, beam: 10.62, high: 6.4, made: 2014, gate: { z: -5.8, side: 1, gap: 3 },
        notes: ['2012년부터 만들어 2014년 2월에 완성했습니다', '실물 크기이고 속은 2층입니다'] },
    ],
  },
  namhae: {
    ko: '남해 거북선전시관', lat: 34.9427, lon: 127.8752, fee: 500, hours: { summer: SUMMER, winter: WINTER, last: .5 }, rest: null,
    walk: { at: [66, 22], heading: 90, half: 20, wide: 3 },
    show: [
      { kind: 'turtle', ko: '남해 거북선', type: '복원 거북선', at: [58, -4], heading: 90, on: 'sea', length: 34, hull: 26, beam: 10, high: 6.3, guess: true, made: 1980, gate: { z: -5.8, side: -1, gap: 5 },
        notes: ['해군이 학자 16명의 고증을 받아 만들었습니다', '해군사관학교에 있다가 1999년 12월 31일에 이곳으로 옮겨 왔습니다'] },
    ],
  },
  tongyeong: {
    ko: '강구안 조선군선', lat: 34.8437, lon: 128.4248, fee: 2000, hours: { summer: SUMMER, winter: [9, 17.5], last: .5 }, rest: { week: 1 },
    walk: { at: [-64, 0], heading: 204, half: 58, wide: 4 },
    show: [
      { kind: 'turtle', ko: '통제영 거북선', type: '복원 거북선', at: [-21, -58], heading: 204, on: 'sea', length: 34, hull: 26, beam: 10, high: 6.4, guess: true, gate: { z: -5.8, side: -1, gap: 6 }, notes: [] },
      { kind: 'turtle', ko: '전라좌수영 거북선', type: '복원 거북선', at: [-38, -20], heading: 204, on: 'sea', length: 35, hull: 26, beam: 10.6, high: 6.4, guess: true, gate: { z: -5.8, side: -1, gap: 6 }, notes: [] },
      { kind: 'panokseon', ko: '판옥선', type: '복원 판옥선', at: [-54, 18], heading: 204, on: 'sea', length: 28, hull: 28, beam: 9.6, guess: true, gate: { z: -6.2, side: -1, gap: 6 }, notes: ['윗집을 올린 조선 수군의 큰 배입니다'] },
      { kind: 'turtle', ko: '한강 거북선', type: '복원 거북선', at: [-71, 56], heading: 204, on: 'sea', length: 34, hull: 26, beam: 10, high: 6.3, made: 1990, gate: { z: -5.8, side: -1, gap: 6 }, notes: ['1990년에 만들어 한강 이촌 나루에 있다가 통영으로 왔습니다'] },
    ],
  },
};
