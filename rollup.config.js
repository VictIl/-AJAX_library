import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import { terser } from 'rollup-plugin-terser';

export default {
  input: 'src/index.ts',
  output: [
    { file: 'dist/library.esm.js', format: 'esm', sourcemap: true },
    { file: 'dist/library.umd.js', format: 'umd', name: 'FormLibrary', sourcemap: true },
  ],
  plugins: [resolve(), commonjs(), typescript(), terser()],
};
