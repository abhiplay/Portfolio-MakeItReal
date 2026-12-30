import { SURFACES, paintSurface } from "./walk-surfaces";

onmessage = (e: MessageEvent<number>) => {
  for (const key of SURFACES) {
    const made = paintSurface(key, e.data);
    postMessage({ key, made }, { transfer: [made.map.buffer, made.normalMap.buffer, made.orm.buffer] });
  }
};
