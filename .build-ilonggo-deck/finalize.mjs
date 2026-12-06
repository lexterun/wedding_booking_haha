import path from 'node:path';
import { pathToFileURL } from 'node:url';

const workspaceDir = path.resolve('.');
const skillDir = 'C:/Users/chris/.codex/plugins/cache/openai-primary-runtime/presentations/26.1119.11507/skills/presentations';
const finalPath = path.join(workspaceDir, '.output', 'Ilonggo_Ilongot_Ilocano.pptx');
const stagingDir = path.join(workspaceDir, '.build-ilonggo-deck', 'validation');
const { finalizePresentation } = await import(pathToFileURL(path.join(skillDir, 'container_tools/artifact_tool_utils.mjs')).href);
await (await import('node:fs/promises')).mkdir(stagingDir, { recursive: true });
const result = await finalizePresentation({
  explicitTotalSlideCount: 8,
  requiredNativeTableOwnerSlides: [],
  requiredNativeChartOwnerSlides: [],
  workspaceDir,
  candidatePath: path.join(workspaceDir, '.build-ilonggo-deck', 'draft.pptx'),
  finalPath,
  pythonExecutable: 'C:/Program Files/WindowsApps/OpenAI.CodexPrimaryRuntime.v26-1119-907-0_26.1119.907.0_x64__3k8sg7r9htsxt/dependencies/python/python.exe',
  integrityValidatorPath: path.join(skillDir, 'container_tools/inspect_presentation_package_integrity.py'),
  layoutValidatorPath: path.join(skillDir, 'container_tools/inspect_presentation_layout_geometry.py'),
  layoutArgs: ['--expected-slide-size-emu', '12192000,6858000', '--validate-bullet-geometry', '--validate-heading-fit'],
  fontPolicy: { basis: 'design', families: ['Arial'] },
  verifyArtifactToolImport: true,
  receiptPath: path.join(stagingDir, 'validation.json'),
});
console.log(JSON.stringify({ finalPath, result }));
