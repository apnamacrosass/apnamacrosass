// Which small AI runs in the browser and where its files come from. The program files (js/vendor/ai) are part of this
// site. The weights are too big for it: the browser gets them once, from the makers' public page on Hugging Face.
const at = f => new URL('../vendor/ai/' + f, import.meta.url).href;
export const HF = 'https://huggingface.co/mlc-ai/';
// the only other hosts that the AI thread may open (Hugging Face sends its big files from *.hf.co)
export const HOSTS = ['huggingface.co', '.huggingface.co', '.hf.co'];
export const ENGINE = at('web-llm-0.2.89.js'), ENGINE_SIZE = 6822275, WORDS_SIZE = 7.1e6; // the word list's size is only known once it is here
// f16: graphics chips that count with 16 bits (faster, less memory). f32: all others.
export const MODELS = {
  f16: { id: 'Qwen2.5-0.5B-Instruct-q4f16_1-MLC', wasm: at('qwen2.5-0.5b-f16.wasm'), size: 5742843, needs: ['shader-f16'] },
  f32: { id: 'Qwen2.5-0.5B-Instruct-q4f32_1-MLC', wasm: at('qwen2.5-0.5b-f32.wasm'), size: 5713183, needs: [] },
};
export const folder = v => `${HF}${MODELS[v].id}/resolve/main/`;
export const MB = 300;            // the whole download, rounded: weights 278, word list 7, program 13
export const FREE_MB = 700;       // free space wanted before we start: the files and some room to work
export const MIN_GB = 4;          // memory that the browser must report
export const WINDOW = 2048;       // how many word pieces the AI keeps in mind (question, notes and answer together)
// names of the browser caches: the first three are the ones that the engine itself reads
export const CACHE = { weights: 'webllm/model', config: 'webllm/config', wasm: 'webllm/wasm', engine: 'ams-ai' };
