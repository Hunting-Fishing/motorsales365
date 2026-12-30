/* Syntax/transpile check only: this does not resolve app imports or replace a full build. */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');
const root = path.resolve(__dirname, '..');
const files = [
  'src/components/parts/parts-launch-panel.tsx',
  'src/components/parts/supplier-readiness-form.tsx',
  'src/routes/parts.index.tsx',
  'src/routes/partners.parts.tsx',
  'src/routes/partners.parts.onboarding.tsx',
  'src/components/parts/ph-trust-strip.tsx',
  'src/components/parts/category-mega-grid.tsx',
  'src/components/site-footer.tsx',
];
let failures = 0;
for (const relative of files) {
  const result = ts.transpileModule(fs.readFileSync(path.join(root, relative), 'utf8'), {
    fileName: relative,
    reportDiagnostics: true,
    compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX, isolatedModules: true },
  });
  const errors = (result.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error);
  failures += errors.length;
  console.log(`${errors.length ? 'FAIL' : 'PASS'} syntax: ${relative}`);
  for (const error of errors) console.error(ts.flattenDiagnosticMessageText(error.messageText, '\n'));
}
console.log(`${files.length} files checked; ${failures} syntax errors. Full application type/build/browser checks are separate.`);
process.exitCode = failures ? 1 : 0;
