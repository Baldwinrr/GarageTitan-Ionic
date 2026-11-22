import { defineConfig } from 'eslint/config';
import ts from 'typescript-eslint';

export default defineConfig({ files: ['src/**/*.ts'], extends: ts.configs.recommended });
