import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDirectory, '..');
const vite = await createServer({
  configFile: false,
  root: projectRoot,
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  logLevel: 'error',
});

try {
  const { runAuditCli } = await vite.ssrLoadModule('/scripts/audit-content.ts');
  const result = await runAuditCli(process.argv.slice(2), (specifier) => vite.ssrLoadModule(specifier));
  for (const [relativePath, contents] of Object.entries(result.reports)) {
    const filePath = path.resolve(projectRoot, relativePath);
    await mkdir(path.dirname(filePath), { recursive: true });
    await writeFile(filePath, contents, 'utf8');
    process.stdout.write(`Wrote ${relativePath}\n`);
  }
  process.stdout.write(`${result.output}\n`);
  process.exitCode = result.exitCode;
} catch (error) {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Content audit failed: ${message}\n`);
  process.exitCode = 1;
} finally {
  await vite.close();
}
