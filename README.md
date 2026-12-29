# React + TypeScript + Vite

## Pólizas y coberturas

La vista consulta la copia del DWH, no información en tiempo real. Su acceso
requiere el proyecto `trayectos` y el permiso `certificates` o
`certificates_basic`; el backend determina las pólizas visibles. Actualizar
vuelve a consultar la copia y no ejecuta el ETL. Para disponer de datos, el
backend debe tener aplicadas las migraciones 017 y 018 y haber completado al
menos un ciclo exitoso del ETL.
El acceso rápido «Pólizas» aparece en Inicio con esas mismas condiciones. En
Roles y permisos se muestra como acceso derivado, no como permiso independiente.
Los nombres de tomador, asegurado, beneficiario, intermediario y cliente
estarán disponibles después de desplegar el ajuste del backend y ejecutar un
nuevo ciclo exitoso del ETL. La agrupación visual usa el nombre del cliente.

## Descarga de facturas

Las consultas de certificados ofrecen la descarga del PDF cuando existe un
consecutivo de factura. La ruta de descarga debe estar desplegada en el
backend. El backend valida el alcance y puede no ofrecer facturas compartidas
con pólizas fuera del alcance del cliente.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Babel](https://babeljs.io/) (or [oxc](https://oxc.rs) when used in [rolldown-vite](https://vite.dev/guide/rolldown)) for Fast Refresh
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/) for Fast Refresh

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend updating the configuration to enable type-aware lint rules:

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

You can also install [eslint-plugin-react-x](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-x) and [eslint-plugin-react-dom](https://github.com/Rel1cx/eslint-react/tree/main/packages/plugins/eslint-plugin-react-dom) for React-specific lint rules:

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
