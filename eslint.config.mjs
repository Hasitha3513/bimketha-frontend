import parser from '@typescript-eslint/parser'
import hooks from 'eslint-plugin-react-hooks'

export default [{
  files: ['**/*.{js,mjs,ts,tsx}'],
  languageOptions: { parser },
  plugins: { 'react-hooks': hooks },
  rules: {
    'no-debugger': 'error',
    'no-duplicate-case': 'error',
    'no-unreachable': 'error',
    'no-unsafe-finally': 'error',
    'no-constant-binary-expression': 'error',
    'react-hooks/rules-of-hooks': 'error',
  },
}]
