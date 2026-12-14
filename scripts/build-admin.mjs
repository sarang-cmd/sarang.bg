import fs from 'node:fs';
import { execSync } from 'node:child_process';

execSync('npm --prefix admin run build', { stdio: 'inherit' });
fs.rmSync('dist/admin', { recursive: true, force: true });
fs.cpSync('admin/dist', 'dist/admin', { recursive: true });
console.log('Admin app built at dist/admin.');
