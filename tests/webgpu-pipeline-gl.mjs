// The checks of webgpu-pipeline.mjs on the WebGL 2 backend, where 'ultra' is drawn with the same tier as 'high'.
process.env.MODE = 'webgl2';
await import('./webgpu-pipeline.mjs');
