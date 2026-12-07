# React + TypeScript + Vite

このテンプレートは、Vite で React を動かすための最小限の設定です。HMR（保存するとすぐ画面に反映される仕組み）と、いくつかの ESLint のルールが入っています。

現在、公式のプラグインが 2 つあります。

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) は [Oxc](https://oxc.rs) を使います
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) は [SWC](https://swc.rs/) を使います

## React Compiler

React Compiler は、開発時とビルド時の速さに影響するため、このテンプレートでは有効にしていません。追加する場合は[こちらのドキュメント](https://react.dev/learn/react-compiler/installation)を見てください。

## ESLint の設定を広げる

本番用のアプリを開発する場合は、型の情報を使う lint のルールを有効にするよう、設定を更新することをおすすめします。

```js
export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...

      // Remove tseslint.configs.recommended and replace with this
      tseslint.configs.recommendedTypeChecked,
      // Alternatively, use this for stricter rules
      tseslint.configs.strictTypeChecked,
      // Optionally, add this for stylistic rules
      tseslint.configs.stylisticTypeChecked,

      // Other configs...
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```

React 専用の lint のルールを使いたい場合は、[eslint-plugin-react-x](https://npmx.dev/package/eslint-plugin-react-x) と [eslint-plugin-react-dom](https://npmx.dev/package/eslint-plugin-react-dom) を入れることもできます。

```js
// eslint.config.js
import reactX from 'eslint-plugin-react-x'
import reactDom from 'eslint-plugin-react-dom'

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      // Other configs...
      // Enable lint rules for React
      reactX.configs['recommended-typescript'],
      // Enable lint rules for React DOM
      reactDom.configs.recommended,
    ],
    languageOptions: {
      parserOptions: {
        project: ['./tsconfig.node.json', './tsconfig.app.json'],
        tsconfigRootDir: import.meta.dirname,
      },
      // other options...
    },
  },
])

```
