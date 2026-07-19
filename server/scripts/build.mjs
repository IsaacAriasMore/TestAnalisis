import { spawnSync } from 'node:child_process';
import path from 'node:path';

const root = path.resolve(import.meta.dirname,'../..');
const environment = { ...process.env, NODE_ENV:'production' };
const commands = [
  [path.join(root,'node_modules/typescript/bin/tsc'),['--noEmit']],
  [path.join(root,'node_modules/vite/bin/vite.js'),['build']],
];

for (const [script,args] of commands) {
  const result = spawnSync(process.execPath,[script,...args],{
    cwd:root,env:environment,stdio:'inherit',shell:false,
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status || 1);
}
