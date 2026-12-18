// three.js 직렬화(toJSON) 제거: 게임은 장면,재질,형상을 JSON으로 내보내지 않는다(src에서 호출 0건, ObjectLoader 미사용).
// three/src 클래스의 toJSON(meta) 본문을 uuid,type만 돌려주는 한 줄로 바꿔 번들에서 뺀다. 렌더 동작은 같다.
const STUB = '\ttoJSON() {\n\n\t\treturn { uuid: this.uuid, type: this.type };\n\n\t}';
// 간판과 도로 안내판은 처음 보는 글자만 R8 아틀라스에 복사한다(src/sign-glyphs.js).
// copyTextureToTexture를 비우면 이미 바인딩한 뒤에 도착한 글자가 다음 리사이즈까지 사라진다.
const RENDERER_DROP = ['copyFramebufferToTexture', 'readRenderTargetPixels', 'readRenderTargetPixelsAsync'];
function stubRenderer(code) {
  for (const name of RENDERER_DROP) {
    const m = new RegExp(`\\n\\t\\tthis\\.${name} = (async )?function \\(`).exec(code);
    if (!m) continue;
    const open = code.indexOf('{', m.index + m[0].length);
    let depth = 0, j = open;
    for (; j < code.length; j++) { const c = code[j]; if (c === '{') depth++; else if (c === '}' && !--depth) break; }
    code = code.slice(0, m.index) + `\n\t\tthis.${name} = function () { console.warn('${name} is stripped from this build (scripts/vite-three-lean.mjs)'); }` + code.slice(j + 1);
  }
  return code;
}
// Empty draws (an instanced mesh with no instances yet, a multi-draw with nothing in view, an empty draw range or group) draw nothing, but three still ran setProgram,
// uniform uploads and vertex array setup for them first: about 44 of 210 calls per frame in Gangnam (0.7 ms on an M5 Pro).
// Return before that work. onBeforeRender has already run (it may set the count), and the picture is byte-identical.
const EMPTY_AT = '\t\t\tif ( scene === null ) scene = _emptyScene; // renderBufferDirect second parameter used to be fog (could be null)\n';
const EMPTY_SKIP = '\t\t\tif ( object.isInstancedMesh === true && object.count === 0 || object.isBatchedMesh === true && object._multiDrawCount === 0 || geometry.drawRange.count === 0 || group !== null && group.count === 0 ) return;\n' +
  '\t\t\tif ( material.wireframe !== true && ( geometry.index !== null ? geometry.index.count : geometry.attributes.position !== undefined ? geometry.attributes.position.count : - 1 ) === 0 ) return;\n';
function skipEmptyDraws(code) {
  const k = code.indexOf(EMPTY_AT);
  if (k < 0 || code.indexOf(EMPTY_AT, k + 1) >= 0) throw new Error('vite-three-lean: renderBufferDirect start not found, recheck the empty draw skip');
  return code.slice(0, k + EMPTY_AT.length) + EMPTY_SKIP + code.slice(k + EMPTY_AT.length);
}
export function threeLeanPlugin() {
  return {
    name: 'seoul-three-lean',
    apply: 'build',
    transform(code, id) {
      // Generate the 256 UUID byte labels once instead of shipping their
      // full spelling. Transform only the exact table from Three.js.
      if (/three[\\/]src[\\/]math[\\/]MathUtils\.js$/.test(id)) {
        const bytes = Array.from({length:256}, (_, i) => "'" + i.toString(16).padStart(2, '0') + "'");
        const lut = '[ ' + bytes.join(', ') + ' ]';
        if (code.includes(lut))
          return { code: code.replace(lut, "Array.from({length:256},(_,i)=>i.toString(16).padStart(2,'0'))"), map: null };
      }
      if (/three[\\/]src[\\/]renderers[\\/]WebGLRenderer\.js$/.test(id)) return { code: skipEmptyDraws(stubRenderer(code)), map: null };
      if (!/three[\\/]src[\\/]/.test(id) || /[\\/]nodes[\\/]/.test(id) || !code.includes('\ttoJSON(')) return;
      let out = '', i = 0, n = 0;
      for (;;) {
        const k = code.indexOf('\n\ttoJSON(', i);
        if (k < 0) break;
        const open = code.indexOf('{', k);
        let depth = 0, j = open;
        for (; j < code.length; j++) { const c = code[j]; if (c === '{') depth++; else if (c === '}' && !--depth) break; }
        out += code.slice(i, k + 1) + STUB; i = j + 1; n++;
      }
      if (!n) return;
      return { code: out + code.slice(i), map: null };
    },
  };
}
