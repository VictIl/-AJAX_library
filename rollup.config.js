import resolve from '@rollup/plugin-node-resolve';
import commonjs from '@rollup/plugin-commonjs';
import typescript from '@rollup/plugin-typescript';
import { terser } from 'rollup-plugin-terser';
import copy from "rollup-plugin-copy";
import postcss from 'rollup-plugin-postcss';
import filesize from "rollup-plugin-filesize";

export default {
  input: {
    index: 'src/index.ts',
    advanced: 'src/advanced.ts',
    'frameworkAdapters/react/index': 'src/frameworkAdapters/react/index.ts'
  },
  external: ["react", "react-dom"],
  output: {
    dir: 'dist',
    format: 'esm',
    entryFileNames: '[name].js',
    chunkFileNames: '[name].js',
    sourcemap: true,
  },
  plugins: [
    resolve(),
    commonjs(),
    typescript(),
    filesize(),
    postcss({
      extract: "library.css",
      minimize: false,
    }),
    terser(),
    copy({
      targets: [
        { src: 'public/*.css', dest: 'dist/styles' }
      ]
    }),
  ],
};