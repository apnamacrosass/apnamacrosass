// Can this device run the small AI? Asked before anything is downloaded.
import { FREE_MB, MIN_GB } from './models.js';

export const phone = () => navigator.userAgentData?.mobile ?? /Mobi|Android|iPhone|iPad/.test(navigator.userAgent);
// ok, or code: why not. v: which version of the AI fits the graphics chip. warn: things to say before the download
export async function checkDevice(freeNeeded = FREE_MB) {
  const gb = navigator.deviceMemory ?? 0, no = code => ({ ok: false, code, v: 'f32', warn: [], gb });
  if (!isSecureContext || !self.caches || !self.ReadableStream || !navigator.locks) return no('old');
  if (gb && gb < MIN_GB) return no('memory');
  if (!navigator.gpu) return no('webgpu');
  let a = null; try { a = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }); } catch { /* same as none */ }
  if (!a) return no('gpu');
  const l = a.limits; // what the engine asks for when it starts
  if (l.maxBufferSize < 2 ** 28 || l.maxStorageBufferBindingSize < 2 ** 27 || l.maxComputeWorkgroupStorageSize < 2 ** 15 || l.maxStorageBuffersPerShaderStage < 10) return no('limits');
  const warn = [], c = navigator.connection;
  if (a.info?.isFallbackAdapter ?? a.isFallbackAdapter) warn.push('software');
  if (!gb && phone()) warn.push('memory');
  if (c?.saveData || c?.type === 'cellular') warn.push('data');
  try { const e = await navigator.storage.estimate(); if (e.quota && e.quota - e.usage < freeNeeded * 1e6) return no('space'); } catch { /* the browser does not say */ }
  return { ok: true, code: '', v: a.features.has('shader-f16') ? 'f16' : 'f32', warn, gb };
}
