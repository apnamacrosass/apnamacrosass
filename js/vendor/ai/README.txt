What is in this folder

web-llm-0.2.89.js
  WebLLM 0.2.89 by the MLC team, https://github.com/mlc-ai/web-llm
  From the npm package @mlc-ai/web-llm, file lib/index.js; only the last line (the link to the source map) was removed.
  Licence: Apache License 2.0, see LICENSE-web-llm.txt
  sha256 af270d7e38c242e27107748a29151d14ea336d0068805d7ebe2d6d01d25c9134

qwen2.5-0.5b-f16.wasm, qwen2.5-0.5b-f32.wasm
  The compiled model programs, https://github.com/mlc-ai/binary-mlc-llm-libs
  From web-llm-models/v0_2_87/base: Qwen2-0.5B-Instruct-q4f16_1_cs1k-webgpu.wasm and Qwen2-0.5B-Instruct-q4f32_1_cs1k-webgpu.wasm
  sha256 2a203aa9280044fd4b6d279c2c8bf3ef11e9e450435b973ef494e5d461e4f2dd  (f16)
  sha256 6ba8b8f85be2e86f7ca16454d199bfc83e672ec010f4f6e265240c22505f5829  (f32)

Not in this folder: the weights of the model (about 278 MB). The browser downloads them once, when a visitor presses the button, from
  https://huggingface.co/mlc-ai/Qwen2.5-0.5B-Instruct-q4f16_1-MLC
  https://huggingface.co/mlc-ai/Qwen2.5-0.5B-Instruct-q4f32_1-MLC
  Qwen2.5-0.5B-Instruct by the Qwen team, Alibaba Cloud, https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct
  Licence: Apache License 2.0
