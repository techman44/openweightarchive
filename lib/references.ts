/**
 * Selected results from public release tables. Dates identify the release or
 * report. A score belongs to (study, benchmark, model), even if two publishers
 * cite the same task. Each values array follows its study's model order.
 */
export type StudyModel = {
  id: string;
  name: string;
  maker: string;
  weights: 'open' | 'closed' | 'unknown';
  parameters?: string;
  active?: string;
  href?: string;
};

export type StudyRow = {
  id: string;
  name: string;
  category: string;
  metric: string;
  values: (number | null)[];
  note: string;
};

export type Study = {
  id: string;
  title: string;
  publisher: string;
  url: string;
  date: string | null;
  notes: string;
  models: StudyModel[];
  rows: StudyRow[];
};

function openModel(
  id: string, name: string, maker: string, repo: string, parameters?: string, active?: string,
): StudyModel {
  return { id, name, maker, weights: 'open', parameters, active, href: `https://huggingface.co/${repo}` };
}

function closedModel(id: string, name: string, maker: string, href: string): StudyModel {
  return { id, name, maker, weights: 'closed', href };
}

const anthropicReport = 'https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6';
const openaiReport = 'https://openai.com/index/introducing-gpt-6-3-astra/';
const claude56 = closedModel('claude-opus-5-6', 'Claude Opus 5.6', 'Anthropic', anthropicReport);
const sonnet56 = closedModel('claude-sonnet-5-6', 'Claude Sonnet 5.6', 'Anthropic', anthropicReport);
const claude55 = closedModel('claude-opus-5-5', 'Claude Opus 5.5', 'Anthropic',
  'https://www.anthropic.com/claude-opus-5-5');
const fable52 = closedModel('claude-fable-5-2', 'Claude Fable 5.2', 'Anthropic',
  'https://www.anthropic.com/claude-fable-and-mythos-5-2');
const claude48 = closedModel('claude-opus-4-8', 'Claude Opus 4.8', 'Anthropic',
  'https://www.anthropic.com/news/claude-opus-4-8');
const claude46 = closedModel('claude-opus-4-6', 'Claude Opus 4.6', 'Anthropic',
  'https://www.anthropic.com/news/claude-opus-4-6');
const astra = closedModel('gpt-6-3-astra', 'GPT-6.3 Astra', 'OpenAI', openaiReport);
const neon = closedModel('gemini-4-neon', 'Gemini 4 Neon', 'Google',
  'https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-neon/');
const helium = closedModel('gemini-helium', 'Gemini Helium', 'Google',
  'https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium/');

const nano = openModel('mistral-5-nano-preview', 'Mistral 5 Nano Preview', 'Mistral AI',
  'mistralai/NemoChonk-Nano-95B-A7B-Preview', '95.2B', '6.7B');
const large4 = openModel('mistral-large-4', 'Mistral Large 4', 'Mistral AI',
  'mistralai/Mistral-Large-4-1T-A52B', '1T', '49B');
const inkling = openModel('inkling-2-small', 'Inkling 2 Small', 'Thinking Machines Lab',
  'thinkingmachines/Inkling-2-Small', '594B', '17B');
const qwen4 = openModel('qwen4-35b-a3b', 'Qwen4-35B-A3B', 'Qwen', 'Qwen/Qwen4-35B-A3B', '35B', '3B');
const qwenNext = openModel('qwen3-8-flash-next', 'Qwen3.8-Flash-Next', 'Qwen',
  'Qwen/Qwen3.8-Flash-Next', '125B', '6B');
const qwen37: StudyModel = {
  ...closedModel('qwen3-7-plus', 'Qwen3.7-Plus', 'Qwen', 'https://www.alibabacloud.com/help/en/model-studio/qwen3-7-plus'),
  parameters: '397B', active: '17B',
};
const qwen27 = openModel('qwen3-8-27b', 'Qwen3.8-27B', 'Qwen', 'Qwen/Qwen3.8-27B', '27B', '27B');
const ds1017 = openModel('deepseek-v4-1-flash-1017', 'DeepSeek-V4.1-Flash-1017', 'DeepSeek',
  'deepseek-ai/DeepSeek-V4.1-Flash-1017', '552B', '16B');
const ds41 = openModel('deepseek-v4-1-flash', 'DeepSeek-V4.1-Flash', 'DeepSeek',
  'deepseek-ai/DeepSeek-V4.1-Flash', '552B', '8B / 16B');
const ds0731 = openModel('deepseek-v4-flash-0731', 'DeepSeek-V4-Flash-0731', 'DeepSeek',
  'deepseek-ai/DeepSeek-V4-Flash-0731', '284B', '13B');
const dsFlashPreview = openModel('deepseek-v4-flash-preview', 'DeepSeek-V4-Flash Preview', 'DeepSeek',
  'deepseek-ai/DeepSeek-V4-Flash', '284B', '13B');
const dsProPreview = openModel('deepseek-v4-pro-preview', 'DeepSeek-V4-Pro Preview', 'DeepSeek',
  'deepseek-ai/DeepSeek-V4-Pro', '1.6T', '49B');
const glm52 = openModel('glm-5-2', 'GLM-5.2', 'Z.ai', 'zai-org/GLM-5.2');
const glm53 = openModel('glm-5-3', 'GLM-5.3', 'Z.ai', 'zai-org/GLM-5.3', '753B', '40B');
const glmFlash = openModel('glm-5-3-flash', 'GLM-5.3-Flash', 'Z.ai', 'zai-org/GLM-5.3-Flash', '320B', '18B');
const miniMax = openModel('minimax-m3-1-flash', 'MiniMax-M3.1-Flash', 'MiniMax',
  'MiniMaxAI/MiniMax-M3.1-Flash', '428B', '23B');
const kimi = openModel('kimi-k3', 'Kimi K3', 'Moonshot AI', 'moonshotai/Kimi-K3', '2.8T', '104B');

// Distinct releases, splits and scoring rules have separate IDs. Harness and
// sampling choices stay with the source, alongside each row of observations.
const benchmarks = {
  'coworkbench': ['CoWorkBench', 'Agents', 'Score'],
  'agents-last-exam-pass-1': ['Agents’ Last Exam', 'Agents', 'Pass@1'],
  'agents-last-exam-score': ['Agents’ Last Exam', 'Agents', 'Score'],
  'ifbench': ['IFBench', 'Instructions', 'Score'],
  'hle-gpt-4o': ['Humanity’s Last Exam · GPT-4o judge', 'Reasoning', 'Score'],
  'claweval-mm-pass-3': ['ClawEval-MM', 'Tools', 'Pass@3'],
  'claweval-mm-average': ['ClawEval-MM', 'Tools', 'Mean score'],
  'recreationbench': ['RecreationBench', 'Agents', 'Score'],
  'androidworld': ['AndroidWorld', 'Agents', 'Score'],
  'vision2web': ['Vision2Web', 'Vision', 'Score'],
  'erqa': ['ERQA', 'Vision', 'Score'],
  'lvbench': ['LVBench', 'Vision', 'Score'],
  'realworldqa': ['RealWorldQA', 'Vision', 'Score'],
  'mathvision-no-ci': ['MathVision', 'Vision', 'Without code interpreter'],
  'mathvision-ci': ['MathVision', 'Vision', 'With code interpreter'],
  'charxiv-rq-no-ci': ['CharXiv · RQ', 'Vision', 'Without code interpreter'],
  'charxiv-rq-ci': ['CharXiv · RQ', 'Vision', 'With code interpreter'],
  'terminal-bench-4-1': ['Terminal-Bench 4.1', 'Coding', 'Tasks solved'],
  'terminal-bench-4-0': ['Terminal-Bench 4.0', 'Coding', 'Tasks solved'],
  'terminal-bench-2-1': ['Terminal-Bench 2.1', 'Coding', 'Tasks solved'],
  'terminal-bench-science-0-1': ['Terminal-Bench-Science 0.1', 'Reasoning', 'Tasks solved'],
  'frontiercode-main-2-0': ['FrontierCode 2.0 · Main', 'Coding', 'Score'],
  'frontiercode-aa-2-0': ['FrontierCode-AA 2.0', 'Coding', 'Score'],
  'vals-code-migration-1-1': ['Vals Code Migration 1.1', 'Coding', 'Score'],
  'aa-omniscience-1-1-accuracy': ['AA-Omniscience 1.1', 'Knowledge', 'Accuracy'],
  'aa-omniscience-1-1-non-hallucination': ['AA-Omniscience 1.1', 'Knowledge', 'Non-hallucination'],
  'hle-diamond': ['Humanity’s Last Exam · Diamond', 'Reasoning', 'Score'],
  'hle-no-tools': ['Humanity’s Last Exam · No tools', 'Reasoning', 'Score'],
  'hle-text-no-tools': ['Humanity’s Last Exam · Text only, no tools', 'Reasoning', 'Score'],
  'deepswe-1-1': ['DeepSWE 1.1', 'Coding', 'Resolved'],
  'deepswe-unversioned': ['DeepSWE · Unspecified release', 'Coding', 'Resolved'],
  'swe-bench-pro-v2-full': ['SWE-bench Pro V2 · Full', 'Coding', 'Resolved'],
  'swe-bench-pro-v2-hard': ['SWE-bench Pro V2 · Hard', 'Coding', 'Resolved'],
  'swe-bench-pro-refined': ['SWE-bench Pro · Refined', 'Coding', 'Resolved'],
  'swe-bench-multilingual': ['SWE-bench Multilingual', 'Coding', 'Resolved'],
  'nl2repo-bench': ['NL2Repo-Bench', 'Coding', 'Score'],
  'livecodebench-v6': ['LiveCodeBench v6', 'Coding', 'Score'],
  'mcp-atlas-public': ['MCP Atlas · Public', 'Tools', 'Score'],
  'toolathlon-verified-pass-1': ['Toolathlon Verified', 'Tools', 'Pass@1'],
  'jobbench': ['JobBench', 'Agents', 'Score'],
  'gpqa-diamond': ['GPQA Diamond', 'Reasoning', 'Accuracy'],
  'chartography-tools': ['Chartography · With tools', 'Vision', 'Score'],
  'osworld-2-0-binary': ['OSWorld 2.0', 'Agents', 'Binary success'],
  'osworld-2-0-partial': ['OSWorld 2.0', 'Agents', 'Partial credit'],
  'automationbench-public': ['AutomationBench · Public', 'Agents', 'Score'],
} as const;

function row(id: keyof typeof benchmarks, values: StudyRow['values'], note: string): StudyRow {
  const [name, category, metric] = benchmarks[id];
  return { id, name, category, metric, values, note };
}

export const studies: Study[] = [
  {
    id: 'anthropic-claude-5-6',
    title: 'Claude Opus 5.6 and Sonnet 5.6',
    publisher: 'Anthropic',
    url: anthropicReport,
    date: '2026-12-21',
    notes: 'Anthropic’s latest-model table uses the highest reported effort for each model unless a row specifies another setting. Tools and inference budgets can differ.',
    models: [claude56, sonnet56, astra, neon, helium],
    rows: [
      row('terminal-bench-4-1', [73, 67.9, 67.3, 65.2, 60],
        'Terminal tasks from the 4.1 release. Anthropic and OpenAI report different Gemini 4 Neon results.'),
      row('terminal-bench-science-0-1', [79.3, 74.9, 78.9, 70.5, 61],
        'The Science release grades a separate set of scientific computing tasks.'),
      row('frontiercode-main-2-0', [57.6, 52.1, 44.1, 46.2, 37],
        'Main track. Anthropic specifies xhigh effort for both Claude models and high for Gemini 4 Neon.'),
    ],
  },
  {
    id: 'mistral-5-nano-preview',
    title: 'Mistral 5 Nano Preview · NemoChonk',
    publisher: 'Mistral AI',
    url: 'https://huggingface.co/mistralai/NemoChonk-Nano-95B-A7B-Preview#benchmarks',
    date: '2026-12-17',
    notes: 'Mistral reports these individual tests under Artificial Analysis v5.0.2. Its MXFP4 Nano preview ran at max effort and Qwen4 at xhigh. Qwen parameter counts exclude additional n-gram embeddings and prediction heads.',
    models: [nano, inkling, qwen4, qwenNext],
    rows: [
      row('terminal-bench-4-1', [32.8, 13.6, 21.2, 24.2],
        'These values come from the general evaluation table. The card also reports a separate coding-agent setup.'),
      row('terminal-bench-science-0-1', [18.1, 5.7, 5.2, 7.1],
        'This track asks agents to carry out scientific work in a terminal.'),
      row('frontiercode-aa-2-0', [28.2, 25.4, 16.1, 27.1],
        'Artificial Analysis protocol. FrontierCode also publishes a Main track.'),
      row('aa-omniscience-1-1-accuracy', [19.7, 33.8, 18.9, 23.5],
        'This row measures correct answers. The card reports avoidance of false answers separately.'),
      row('aa-omniscience-1-1-non-hallucination', [82.4, 73.3, 79.6, 53.2],
        'An abstention can avoid a false answer without earning credit for correctness. Read alongside accuracy.'),
      row('hle-diamond', [24.6, 28.7, 11.1, 16.3],
        'The Diamond selection has its own question set. Only compare it with the same selection.'),
    ],
  },
  {
    id: 'openai-gpt-6-3-astra',
    title: 'GPT-6.3 Astra',
    publisher: 'OpenAI',
    url: openaiReport,
    // The release date is also recorded at https://openai.com/index/gpt-6-astra/
    date: '2026-12-11',
    notes: 'OpenAI’s launch table pairs scores with cost per task. Only the percentages appear here. Its separate medium-effort charts use different settings.',
    models: [astra, claude55, fable52, neon],
    rows: [
      row('terminal-bench-4-1', [67.3, 65.8, 65.8, 61.2],
        'OpenAI reports 61.2% for Gemini 4 Neon. Anthropic’s later release table reports 65.2%.'),
      row('terminal-bench-science-0-1', [78.9, 63.3, 74.6, 70.5],
        'All four models have published scores, including the two with no reported task cost.'),
      row('frontiercode-aa-2-0', [48.4, 46.9, 48.8, 44.4],
        'Artificial Analysis protocol. The Main release uses a different evaluation setup.'),
      row('vals-code-migration-1-1', [89.6, 80.5, 85.8, 75.8],
        'The 1.1 migration tasks test changes to existing software. The Vals Index is a separate aggregate.'),
    ],
  },
  {
    id: 'inkling-2-small',
    title: 'Inkling 2 Small · Open models',
    publisher: 'Thinking Machines Lab',
    url: 'https://thinkingmachines.ai/model-card/inkling-2-small/',
    date: '2026-11-05',
    notes: 'Selected open models from the Inkling 2 Small report. The agent varies by task. Mistral counts 49B active parameters in Large 4, or 52B including embeddings and output layers.',
    models: [inkling, glmFlash, miniMax, ds1017, glm53, large4, kimi],
    rows: [
      row('deepswe-1-1', [72.1, 63.4, 73.7, 77, 69, 61.7, 68.5],
        'The report identifies mini-SWE-agent 2.4.6 as the agent for this repository repair test.'),
      row('terminal-bench-4-0', [13.1, 32.8, 25.8, 33.8, 41.9, 24.8, 12.6],
        'Version 4.0 with mini-SWE-agent 2.4.6. The 4.1 release has a separate record.'),
      row('terminal-bench-2-1', [81.3, 84.3, 81.7, 78.4, 83.9, 79.5, 85],
        'This older test uses Terminus 2. The agent and task release both change for version 4.0.'),
      row('terminal-bench-science-0-1', [5.7, 4.8, 3.3, 12.9, 9.5, 4.3, 8.1],
        'Scientific computing tasks with mini-SWE-agent 2.4.6.'),
      row('swe-bench-pro-v2-hard', [86.3, 82.8, 84.3, 89.7, 84.3, 83.8, 88.2],
        'The Hard subset uses mini-SWE-agent 2.4.6. It has a different denominator from the full split.'),
      row('swe-bench-pro-v2-full', [97.7, null, 96.6, null, 95.6, null, 97.7],
        'Full split with mini-SWE-agent 2.4.6. Missing cells have no full-split result in the report.'),
      row('mcp-atlas-public', [85, 82, 80.4, 83.2, 83.6, 84.5, 84.2],
        'The report gives paired full and public scores. This row uses only the public score for each model.'),
      row('jobbench', [70.5, 60.7, 67.5, 68.5, 61.4, 55.2, 54.3],
        'Knowledge-work tasks. The source gives a single score per model without specifying an agent version here.'),
    ],
  },
  {
    id: 'deepseek-v4-1-flash-1017',
    title: 'DeepSeek V4.1 Flash · October update',
    publisher: 'DeepSeek',
    url: 'https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1017#introduction',
    // DeepSeek release dates come from https://api-docs.deepseek.com/updates/
    date: '2026-10-17',
    notes: 'Open models in the October comparison. DeepSeek distinguishes the original V4.1 Flash from the updated 1017 checkpoint. The two HLE rows separate evaluations by input modality.',
    models: [ds1017, ds41, kimi, glm53],
    rows: [
      row('terminal-bench-4-0', [42.3, 31.2, 12.6, 37.9],
        'DeepSeek specifies Claude Code for this task. Thinking Machines Lab uses mini-SWE-agent on the same benchmark release.'),
      row('deepswe-1-1', [77, 74.2, 67.5, 66.9],
        'DeepSeek identifies the agent as Mini-SWE-V2. It gives no finer build number in this table.'),
      row('nl2repo-bench', [68.2, 65.4, 58, 58],
        'The model builds a repository from a written specification. The card leaves the agent version unspecified.'),
      row('hle-no-tools', [42.6, 36.8, 43.5, null],
        'The main HLE result excludes tools. GLM-5.3 has only a text-subset result here.'),
      row('hle-text-no-tools', [44, 39.1, null, 42],
        'Only scores marked as text-only by DeepSeek appear here. Tool use was disabled.'),
      row('chartography-tools', [83, 78.9, 68.1, null],
        'Chart interpretation with access to tools. The source gives no corresponding GLM-5.3 score.'),
    ],
  },
  {
    id: 'qwen3-8-flash-next',
    title: 'Qwen3.8-Flash-Next',
    publisher: 'Qwen',
    url: 'https://huggingface.co/Qwen/Qwen3.8-Flash-Next#benchmark-results',
    // Release history: https://github.com/QwenLM/Qwen4
    date: '2026-08-26',
    notes: 'Qwen lists Claude Opus 4.6 at max effort. Its 125B count for Flash Next excludes 51B in n-gram embeddings and 4B in the prediction head. The vision table omits DeepSeek.',
    models: [qwenNext, qwen27, qwen37, ds0731, claude46],
    rows: [
      row('deepswe-1-1', [58.7, 42.2, 16.5, 54.4, null],
        'Qwen took the better of Claude Code and mini-SWE-agent with 256K context, temperature 1 and top-p 0.95. Flash Next did best with mini-SWE-agent.'),
      row('swe-bench-pro-refined', [62.5, 61.7, 55.8, 56, 53.4],
        'Qwen corrected some tasks and used Claude Code with 256K context, temperature 1 and top-p 0.95. It carried over Anthropic’s published Opus score.'),
      row('swe-bench-multilingual', [81, 73.8, 75.8, null, 77.5],
        'Qwen specifies mini-SWE-agent, 256K context, temperature 1 and top-p 0.95.'),
      row('nl2repo-bench', [48.1, 42.3, 41.1, 54.2, 47.6],
        'Qwen used Claude Code and restricted commands that could fetch the target repository.'),
      row('toolathlon-verified-pass-1', [73.5, 67.1, 50.6, 70.3, null],
        'The verified tool-use set counts success on one attempt.'),
      row('jobbench', [55.7, 33.4, 27.6, 41.3, 36.6],
        'Professional work tasks. Qwen’s own CoWorkBench measures a different task set.'),
      row('gpqa-diamond', [91.7, 89.2, 90.3, 90.8, 91.3],
        'The Diamond subset contains challenging scientific reasoning questions.'),
      row('livecodebench-v6', [91.9, 90.3, 89.6, 90.6, 88.8],
        'Competitive coding results use the version 6 problem set.'),
      row('coworkbench', [73.9, 70.7, 65.1, 45.1, 68.2],
        'Qwen’s internal office tasks span several professions. The dataset is private.'),
      row('agents-last-exam-pass-1', [24.3, 20.4, 13.2, 25.2, null],
        'Counts tasks solved on the first attempt. See the separate score for credit awarded within tasks.'),
      row('agents-last-exam-score', [51.2, 42.9, 33.6, null, null],
        'The publisher reports a separate task score. DeepSeek only has a pass rate in this report.'),
      row('ifbench', [81.3, 79.5, 79.1, 79.2, 62.5],
        'Checks instruction following on the IFBench test set. IFEval uses a different set of prompts.'),
      row('hle-gpt-4o', [35.9, 30.8, 34.7, 33.8, 40],
        'Qwen used GPT-4o to evaluate answers. The card does not specify a text-only subset.'),
      row('claweval-mm-pass-3', [64.4, 57.4, 57.4, null, 52.5],
        'A task counts as solved if any of three attempts succeeded.'),
      row('claweval-mm-average', [60.4, 56.9, 60.1, null, 54.7],
        'Average across three attempts on multimodal tool tasks.'),
      row('recreationbench', [49.9, 47.1, 30.2, null, null],
        'Qwen’s internal test of rebuilding applications across five platforms.'),
      row('androidworld', [84.5, 81.9, 81, null, 62],
        'Agents complete tasks in an Android environment.'),
      row('vision2web', [64, 62.9, 42.1, null, null],
        'Claude Code generated front ends, pages and sites. GPT-5.4 (2026-03-05) judged them. Qwen averaged the three categories.'),
      row('erqa', [72.3, 65.5, 69.8, null, 40.8],
        'Tests reasoning about physical environments from visual observations.'),
      row('lvbench', [76.6, 72.4, 76.2, null, 63],
        'Evaluates comprehension of long videos.'),
      row('realworldqa', [88.5, 85.9, 86.9, null, 73.9],
        'Questions about real scenes assess visual understanding.'),
      row('mathvision-no-ci', [90.6, 90, 90.3, null, 65.5],
        'Qwen corrected some reference answers and used a fixed answer format for its model. Baselines could use their better formatting variant.'),
      row('mathvision-ci', [95.7, 94.6, 88.7, null, null],
        'Includes code execution. Qwen corrected some annotations and allowed baselines to use their better formatting variant.'),
      row('charxiv-rq-no-ci', [84.6, 83.7, 85.8, null, 66],
        'Reasoning questions on scientific charts. Baselines could use their better formatting variant.'),
      row('charxiv-rq-ci', [90.6, 90.2, 85.9, null, null],
        'Scientific chart reasoning with code execution. Qwen varied the requested answer format for baselines.'),
      row('osworld-2-0-binary', [19.4, 19.4, 2.8, null, null],
        'OSWorld scores this column as a binary outcome for each computer-use task.'),
      row('osworld-2-0-partial', [52.3, 48, 21.5, null, null],
        'The same benchmark also awards partial credit for progress toward an objective.'),
    ],
  },
  {
    id: 'deepseek-v4-flash-0731',
    title: 'DeepSeek V4 Flash · July update',
    publisher: 'DeepSeek',
    url: 'https://huggingface.co/deepseek-ai/DeepSeek-V4-Flash-0731#introduction',
    date: '2026-07-31',
    notes: 'DeepSeek used its own agent in minimal mode for the 0731 checkpoint on public coding tasks. It set reasoning to max, temperature to 1 and top-p to 0.95. Other models may use different agents.',
    models: [ds0731, dsFlashPreview, dsProPreview, glm52, claude48],
    rows: [
      row('terminal-bench-2-1', [82.7, 61.8, 72.1, 81, 85],
        'The July report uses the 2.1 terminal tasks, predating the 4.x release series.'),
      row('nl2repo-bench', [54.2, 39.4, 38.5, 48.9, 69.7],
        'The publisher abbreviates this task as NL2Repo. The 0731 score also appears in Qwen’s comparison.'),
      row('deepswe-unversioned', [54.4, 7.3, 12.8, 46.2, 58],
        'The release table gives no DeepSWE version. Its results remain separate from version 1.1.'),
      row('automationbench-public', [25.1, 10.8, 12.8, 12.9, 27.2],
        'DeepSeek labels this the public split. The release table omits the benchmark version.'),
    ],
  },
];
