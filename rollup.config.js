import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import { terser } from 'rollup-plugin-terser';
import copy from "rollup-plugin-copy";
import postcss from 'rollup-plugin-postcss';

export default {
  input: 'src/index.ts',
  output: [
    { file: 'dist/library.esm.js', format: 'esm', sourcemap: true },
    { file: 'dist/library.umd.js', format: 'umd', name: 'FormLibrary', sourcemap: true },
  ],
  plugins: [resolve(), commonjs(), typescript(),  postcss({
    extract: "styles/library.css",
    minimize: false,
  }), terser(), copy({
    targets: [
      { src: 'public/library.css', dest: 'dist/styles' }
    ]
  })],
};
