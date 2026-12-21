// GPU and CPU cloud catalogue for the server console. Names are shown without maker names.
// Specs are public vendor figures. "rate" is the price in tokens per hour per GPU (or per CPU server):
// these are EXAMPLE rates for the demo; ApNamaCroSasS sets its real rates here before selling.
// tdp is maximum board or chip power in watts (0 = varies by configuration).
// Category used for filters and colours (no maker names are shown on the site).
export const CATS = {
  ai: { n: 'AI accelerators', col: '#a78bfa', tiers: ['Flagship AI', 'High-end AI'] },
  inf: { n: 'Inference and graphics', col: '#22d3ee', tiers: ['Inference and graphics', 'Entry'] },
  ws: { n: 'Workstation', col: '#34d399', tiers: ['Workstation'] },
  con: { n: 'Consumer', col: '#fb923c', tiers: ['Consumer'] },
  cpu: { n: 'CPUs', col: '#fbbf24', tiers: ['Server CPU', 'Workstation CPU', 'Desktop CPU', 'Arm server CPU'] }
};
export const catOf = c => Object.keys(CATS).find(k => CATS[k].tiers.includes(c.tier));
// Kept for internal reference only; not displayed.
export const BRANDS = {
  nvidia: { n: 'NVIDIA', col: '#76b900' },
  amd: { n: 'AMD', col: '#ed1c24' },
  intel: { n: 'Intel', col: '#3b9cff' },
  arm: { n: 'Arm', col: '#ff9f1c' }
};

// kind: gpu | cpu. form: sxm (server module), oam (open accelerator module), pcie (passive server card),
// fans (card with fans), cpu (processor package).
export const CATALOG = [
  // ---------- NVIDIA data center ----------
  { id: 'b300', kind: 'gpu', brand: 'nvidia', n: 'B300', arch: 'Blackwell Ultra', year: 2025, vram: 288, mem: 'HBM3e', bw: '8 TB/s', tdp: 0, form: 'sxm', tier: 'Flagship AI', rate: 980, use: 'Largest model training and reasoning inference.' },
  { id: 'b200', kind: 'gpu', brand: 'nvidia', n: 'B200', arch: 'Blackwell', year: 2024, vram: 192, mem: 'HBM3e', bw: '8 TB/s', tdp: 1000, form: 'sxm', tier: 'Flagship AI', rate: 780, use: 'Training and serving frontier-size models.' },
  { id: 'h200', kind: 'gpu', brand: 'nvidia', n: 'H200', arch: 'Hopper', year: 2024, vram: 141, mem: 'HBM3e', bw: '4.8 TB/s', tdp: 700, form: 'sxm', tier: 'Flagship AI', rate: 360, use: 'Large-model training and long-context inference.' },
  { id: 'gh200', kind: 'gpu', brand: 'nvidia', n: 'GH200 Grace Hopper', arch: 'Hopper + Grace CPU', year: 2023, vram: 96, mem: 'HBM3', bw: '4 TB/s', tdp: 0, form: 'sxm', tier: 'Flagship AI', rate: 330, use: 'GPU and Arm CPU on one module with shared memory.' },
  { id: 'h100sxm', kind: 'gpu', brand: 'nvidia', n: 'H100 SXM', arch: 'Hopper', year: 2022, vram: 80, mem: 'HBM3', bw: '3.35 TB/s', tdp: 700, form: 'sxm', tier: 'High-end AI', rate: 280, use: 'The standard for LLM training clusters.' },
  { id: 'h100nvl', kind: 'gpu', brand: 'nvidia', n: 'H100 NVL', arch: 'Hopper', year: 2023, vram: 94, mem: 'HBM3', bw: '3.9 TB/s', tdp: 400, form: 'pcie', tier: 'High-end AI', rate: 270, use: 'LLM inference in standard PCIe servers.' },
  { id: 'h100pcie', kind: 'gpu', brand: 'nvidia', n: 'H100 PCIe', arch: 'Hopper', year: 2022, vram: 80, mem: 'HBM2e', bw: '2 TB/s', tdp: 350, form: 'pcie', tier: 'High-end AI', rate: 240, use: 'Hopper performance in regular servers.' },
  { id: 'a100-80', kind: 'gpu', brand: 'nvidia', n: 'A100 80GB', arch: 'Ampere', year: 2020, vram: 80, mem: 'HBM2e', bw: '2 TB/s', tdp: 400, form: 'sxm', tier: 'High-end AI', rate: 160, use: 'Proven workhorse for training and inference.' },
  { id: 'a100-40', kind: 'gpu', brand: 'nvidia', n: 'A100 40GB', arch: 'Ampere', year: 2020, vram: 40, mem: 'HBM2', bw: '1.6 TB/s', tdp: 400, form: 'sxm', tier: 'High-end AI', rate: 120, use: 'Training and inference of mid-size models.' },
  { id: 'l40s', kind: 'gpu', brand: 'nvidia', n: 'L40S', arch: 'Ada Lovelace', year: 2023, vram: 48, mem: 'GDDR6 ECC', bw: '864 GB/s', tdp: 350, form: 'pcie', tier: 'Inference and graphics', rate: 100, use: 'Inference, fine-tuning, image and video generation.' },
  { id: 'l40', kind: 'gpu', brand: 'nvidia', n: 'L40', arch: 'Ada Lovelace', year: 2022, vram: 48, mem: 'GDDR6 ECC', bw: '864 GB/s', tdp: 300, form: 'pcie', tier: 'Inference and graphics', rate: 85, use: 'Rendering, virtual workstations and inference.' },
  { id: 'a40', kind: 'gpu', brand: 'nvidia', n: 'A40', arch: 'Ampere', year: 2020, vram: 48, mem: 'GDDR6 ECC', bw: '696 GB/s', tdp: 300, form: 'pcie', tier: 'Inference and graphics', rate: 70, use: 'Visual computing and mid-size inference.' },
  { id: 'a30', kind: 'gpu', brand: 'nvidia', n: 'A30', arch: 'Ampere', year: 2021, vram: 24, mem: 'HBM2', bw: '933 GB/s', tdp: 165, form: 'pcie', tier: 'Inference and graphics', rate: 55, use: 'Efficient mainstream inference and HPC.' },
  { id: 'a10', kind: 'gpu', brand: 'nvidia', n: 'A10', arch: 'Ampere', year: 2021, vram: 24, mem: 'GDDR6', bw: '600 GB/s', tdp: 150, form: 'pcie', tier: 'Inference and graphics', rate: 45, use: 'Small-model inference and virtual desktops.' },
  { id: 'l4', kind: 'gpu', brand: 'nvidia', n: 'L4', arch: 'Ada Lovelace', year: 2023, vram: 24, mem: 'GDDR6', bw: '300 GB/s', tdp: 72, form: 'pcie', tier: 'Inference and graphics', rate: 35, use: 'Low-power video AI and small-model inference.' },
  { id: 'a16', kind: 'gpu', brand: 'nvidia', n: 'A16 (4 GPUs on one card)', arch: 'Ampere', year: 2021, vram: 64, mem: 'GDDR6, 4 × 16 GB', bw: '4 × 200 GB/s', tdp: 250, form: 'pcie', tier: 'Inference and graphics', rate: 50, use: 'Many virtual desktops on one card.' },
  { id: 't4', kind: 'gpu', brand: 'nvidia', n: 'T4', arch: 'Turing', year: 2018, vram: 16, mem: 'GDDR6', bw: '320 GB/s', tdp: 70, form: 'pcie', tier: 'Entry', rate: 20, use: 'Low-cost inference and learning.' },
  { id: 'v100', kind: 'gpu', brand: 'nvidia', n: 'V100 32GB', arch: 'Volta', year: 2018, vram: 32, mem: 'HBM2', bw: '900 GB/s', tdp: 300, form: 'sxm', tier: 'Entry', rate: 40, use: 'Classic deep learning and HPC.' },
  // ---------- NVIDIA workstation ----------
  { id: 'rtxpro6000', kind: 'gpu', brand: 'nvidia', n: 'RTX PRO 6000 Blackwell', arch: 'Blackwell', year: 2025, vram: 96, mem: 'GDDR7 ECC', bw: '1.8 TB/s', tdp: 600, form: 'pcie', tier: 'Workstation', rate: 75, use: 'Mid-size model inference, graphics, simulation.' },
  { id: 'rtx6000ada', kind: 'gpu', brand: 'nvidia', n: 'RTX 6000 Ada', arch: 'Ada Lovelace', year: 2022, vram: 48, mem: 'GDDR6 ECC', bw: '960 GB/s', tdp: 300, form: 'pcie', tier: 'Workstation', rate: 65, use: 'Design, rendering and AI development.' },
  { id: 'rtxa6000', kind: 'gpu', brand: 'nvidia', n: 'RTX A6000', arch: 'Ampere', year: 2020, vram: 48, mem: 'GDDR6 ECC', bw: '768 GB/s', tdp: 300, form: 'pcie', tier: 'Workstation', rate: 50, use: 'Large scenes and fine-tuning on a budget.' },
  { id: 'rtx5000ada', kind: 'gpu', brand: 'nvidia', n: 'RTX 5000 Ada', arch: 'Ada Lovelace', year: 2023, vram: 32, mem: 'GDDR6 ECC', bw: '576 GB/s', tdp: 250, form: 'pcie', tier: 'Workstation', rate: 45, use: 'Professional graphics and AI.' },
  { id: 'rtx4000ada', kind: 'gpu', brand: 'nvidia', n: 'RTX 4000 Ada', arch: 'Ada Lovelace', year: 2023, vram: 20, mem: 'GDDR6 ECC', bw: '360 GB/s', tdp: 130, form: 'pcie', tier: 'Workstation', rate: 28, use: 'Compact CAD and light AI work.' },
  // ---------- NVIDIA GeForce ----------
  { id: 'rtx5090', kind: 'gpu', brand: 'nvidia', n: 'GeForce RTX 5090', arch: 'Blackwell', year: 2025, vram: 32, mem: 'GDDR7', bw: '1.8 TB/s', tdp: 575, form: 'fans', tier: 'Consumer', rate: 65, use: 'Fast local inference and image generation.' },
  { id: 'rtx5080', kind: 'gpu', brand: 'nvidia', n: 'GeForce RTX 5080', arch: 'Blackwell', year: 2025, vram: 16, mem: 'GDDR7', bw: '960 GB/s', tdp: 360, form: 'fans', tier: 'Consumer', rate: 35, use: 'Small models, gaming and creative work.' },
  { id: 'rtx4090', kind: 'gpu', brand: 'nvidia', n: 'GeForce RTX 4090', arch: 'Ada Lovelace', year: 2022, vram: 24, mem: 'GDDR6X', bw: '1 TB/s', tdp: 450, form: 'fans', tier: 'Consumer', rate: 42, use: 'Popular for hobby and research inference.' },
  { id: 'rtx4080', kind: 'gpu', brand: 'nvidia', n: 'GeForce RTX 4080', arch: 'Ada Lovelace', year: 2022, vram: 16, mem: 'GDDR6X', bw: '717 GB/s', tdp: 320, form: 'fans', tier: 'Consumer', rate: 28, use: 'Image generation and small models.' },
  { id: 'rtx3090', kind: 'gpu', brand: 'nvidia', n: 'GeForce RTX 3090', arch: 'Ampere', year: 2020, vram: 24, mem: 'GDDR6X', bw: '936 GB/s', tdp: 350, form: 'fans', tier: 'Consumer', rate: 25, use: 'Budget 24 GB card for learning AI.' },
  // ---------- AMD ----------
  { id: 'mi355x', kind: 'gpu', brand: 'amd', n: 'Instinct MI355X', arch: 'CDNA 4', year: 2025, vram: 288, mem: 'HBM3e', bw: '8 TB/s', tdp: 1400, form: 'oam', tier: 'Flagship AI', rate: 820, use: 'Frontier training and very large inference.' },
  { id: 'mi325x', kind: 'gpu', brand: 'amd', n: 'Instinct MI325X', arch: 'CDNA 3', year: 2024, vram: 256, mem: 'HBM3e', bw: '6 TB/s', tdp: 1000, form: 'oam', tier: 'Flagship AI', rate: 520, use: 'Huge memory for big-model inference.' },
  { id: 'mi300x', kind: 'gpu', brand: 'amd', n: 'Instinct MI300X', arch: 'CDNA 3', year: 2023, vram: 192, mem: 'HBM3', bw: '5.3 TB/s', tdp: 750, form: 'oam', tier: 'Flagship AI', rate: 320, use: 'Large models on a single GPU.' },
  { id: 'mi250x', kind: 'gpu', brand: 'amd', n: 'Instinct MI250X', arch: 'CDNA 2', year: 2021, vram: 128, mem: 'HBM2e', bw: '3.2 TB/s', tdp: 560, form: 'oam', tier: 'High-end AI', rate: 150, use: 'Supercomputer-class HPC and AI.' },
  { id: 'mi210', kind: 'gpu', brand: 'amd', n: 'Instinct MI210', arch: 'CDNA 2', year: 2022, vram: 64, mem: 'HBM2e', bw: '1.6 TB/s', tdp: 300, form: 'pcie', tier: 'High-end AI', rate: 80, use: 'HPC and AI in PCIe servers.' },
  { id: 'w7900', kind: 'gpu', brand: 'amd', n: 'Radeon PRO W7900', arch: 'RDNA 3', year: 2023, vram: 48, mem: 'GDDR6 ECC', bw: '864 GB/s', tdp: 295, form: 'pcie', tier: 'Workstation', rate: 45, use: 'Workstation graphics and local AI.' },
  { id: 'rx7900xtx', kind: 'gpu', brand: 'amd', n: 'Radeon RX 7900 XTX', arch: 'RDNA 3', year: 2022, vram: 24, mem: 'GDDR6', bw: '960 GB/s', tdp: 355, form: 'fans', tier: 'Consumer', rate: 25, use: 'Gaming and ROCm-based AI experiments.' },
  // ---------- Intel ----------
  { id: 'gaudi3', kind: 'gpu', brand: 'intel', n: 'Gaudi 3', arch: 'Gaudi AI accelerator', year: 2024, vram: 128, mem: 'HBM2e', bw: '3.7 TB/s', tdp: 900, form: 'oam', tier: 'High-end AI', rate: 230, use: 'AI training and inference with built-in Ethernet.' },
  { id: 'gaudi2', kind: 'gpu', brand: 'intel', n: 'Gaudi 2', arch: 'Gaudi AI accelerator', year: 2022, vram: 96, mem: 'HBM2e', bw: '2.45 TB/s', tdp: 600, form: 'oam', tier: 'High-end AI', rate: 130, use: 'Cost-efficient training of mid-size models.' },
  { id: 'max1550', kind: 'gpu', brand: 'intel', n: 'Data Center GPU Max 1550', arch: 'Xe-HPC (Ponte Vecchio)', year: 2023, vram: 128, mem: 'HBM2e', bw: '3.2 TB/s', tdp: 600, form: 'oam', tier: 'High-end AI', rate: 140, use: 'Scientific computing and AI.' },
  // ---------- CPUs ----------
  { id: 'epyc9965', kind: 'cpu', brand: 'amd', n: 'EPYC 9965', arch: 'Zen 5c', year: 2024, cores: 192, threads: 384, tdp: 500, form: 'cpu', tier: 'Server CPU', rate: 95, use: 'Maximum cores for cloud and containers.' },
  { id: 'epyc9755', kind: 'cpu', brand: 'amd', n: 'EPYC 9755', arch: 'Zen 5', year: 2024, cores: 128, threads: 256, tdp: 500, form: 'cpu', tier: 'Server CPU', rate: 85, use: 'High per-core speed at very high core count.' },
  { id: 'epyc9754', kind: 'cpu', brand: 'amd', n: 'EPYC 9754', arch: 'Zen 4c', year: 2023, cores: 128, threads: 256, tdp: 360, form: 'cpu', tier: 'Server CPU', rate: 65, use: 'Dense cloud-native workloads.' },
  { id: 'epyc9654', kind: 'cpu', brand: 'amd', n: 'EPYC 9654', arch: 'Zen 4', year: 2022, cores: 96, threads: 192, tdp: 360, form: 'cpu', tier: 'Server CPU', rate: 55, use: 'Databases, virtualisation and GPU hosts.' },
  { id: 'epyc7763', kind: 'cpu', brand: 'amd', n: 'EPYC 7763', arch: 'Zen 3', year: 2021, cores: 64, threads: 128, tdp: 280, form: 'cpu', tier: 'Server CPU', rate: 30, use: 'Proven general-purpose server CPU.' },
  { id: 'tr7995wx', kind: 'cpu', brand: 'amd', n: 'Threadripper PRO 7995WX', arch: 'Zen 4', year: 2023, cores: 96, threads: 192, tdp: 350, form: 'cpu', tier: 'Workstation CPU', rate: 50, use: 'Rendering, compiling and simulation.' },
  { id: 'r9950x', kind: 'cpu', brand: 'amd', n: 'Ryzen 9 9950X', arch: 'Zen 5', year: 2024, cores: 16, threads: 32, tdp: 170, form: 'cpu', tier: 'Desktop CPU', rate: 12, use: 'Fast single-thread work and dev servers.' },
  { id: 'xeon6980p', kind: 'cpu', brand: 'intel', n: 'Xeon 6980P', arch: 'Granite Rapids (P-cores)', year: 2024, cores: 128, threads: 256, tdp: 500, form: 'cpu', tier: 'Server CPU', rate: 90, use: 'High-performance compute and AI pre-processing.' },
  { id: 'xeon6780e', kind: 'cpu', brand: 'intel', n: 'Xeon 6780E', arch: 'Sierra Forest (E-cores)', year: 2024, cores: 144, threads: 144, tdp: 330, form: 'cpu', tier: 'Server CPU', rate: 55, use: 'Efficient scale-out web and microservices.' },
  { id: 'xeon8592', kind: 'cpu', brand: 'intel', n: 'Xeon Platinum 8592+', arch: 'Emerald Rapids', year: 2023, cores: 64, threads: 128, tdp: 350, form: 'cpu', tier: 'Server CPU', rate: 40, use: 'Enterprise apps with built-in AI (AMX).' },
  { id: 'xeon8480', kind: 'cpu', brand: 'intel', n: 'Xeon Platinum 8480+', arch: 'Sapphire Rapids', year: 2023, cores: 56, threads: 112, tdp: 350, form: 'cpu', tier: 'Server CPU', rate: 32, use: 'Common host CPU in H100 servers.' },
  { id: 'i914900k', kind: 'cpu', brand: 'intel', n: 'Core i9-14900K', arch: 'Raptor Lake (8 P + 16 E cores)', year: 2023, cores: 24, threads: 32, tdp: 253, form: 'cpu', tier: 'Desktop CPU', rate: 12, use: 'Fast desktop-class dev and game servers.' },
  { id: 'grace', kind: 'cpu', brand: 'nvidia', n: 'Grace CPU', arch: 'Arm Neoverse V2', year: 2023, cores: 72, threads: 72, tdp: 0, form: 'cpu', tier: 'Arm server CPU', rate: 45, use: 'Arm CPU paired with Hopper and Blackwell GPUs.' },
  { id: 'ampereone', kind: 'cpu', brand: 'arm', n: 'AmpereOne A192', arch: 'Arm (Ampere custom cores)', year: 2023, cores: 192, threads: 192, tdp: 0, form: 'cpu', tier: 'Arm server CPU', rate: 60, use: 'Very dense, power-efficient cloud servers.' },
  { id: 'altramax', kind: 'cpu', brand: 'arm', n: 'Altra Max M128-30', arch: 'Arm Neoverse N1', year: 2021, cores: 128, threads: 128, tdp: 250, form: 'cpu', tier: 'Arm server CPU', rate: 30, use: 'Low-cost Arm cloud instances.' },
  { id: 'graviton4', kind: 'cpu', brand: 'arm', n: 'Graviton4', arch: 'Arm Neoverse V2', year: 2024, cores: 96, threads: 96, tdp: 0, form: 'cpu', tier: 'Arm server CPU', rate: 40, use: 'Arm cloud CPU designed by AWS.' }
];

// Server sizes that come with each GPU (per GPU) or each CPU server.
export const SIZES = [
  { id: 's', n: '8 vCPU · 64 GB RAM · 200 GB NVMe', add: 6 },
  { id: 'm', n: '16 vCPU · 128 GB RAM · 500 GB NVMe', add: 14 },
  { id: 'l', n: '32 vCPU · 256 GB RAM · 1 TB NVMe', add: 30 },
  { id: 'xl', n: '64 vCPU · 512 GB RAM · 2 TB NVMe', add: 60 }
];
export const REGIONS = ['India · Mumbai', 'India · Delhi NCR', 'Singapore', 'United Arab Emirates · Dubai', 'Germany · Frankfurt', 'Netherlands · Amsterdam', 'United States · Virginia', 'United States · California'];
export const IMAGES = ['Ubuntu 24.04 LTS', 'Ubuntu 22.04 LTS', 'Ubuntu 24.04 + CUDA + PyTorch', 'Ubuntu 24.04 + ROCm + PyTorch', 'Debian 12', 'Rocky Linux 9', 'Windows Server 2022', 'Docker host (Ubuntu 24.04)'];
