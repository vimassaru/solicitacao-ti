# Solicitação ao time de TI

Formulário genérico para pedir automação, integração, ajuste, relatório ou correção ao time de TI, tudo em um lugar só.

- **Editável na própria página**: em *Configurações* dá para adicionar, remover, reordenar e editar campos e seções.
- **Dados no navegador**: configuração e rascunho ficam no `localStorage` (valem só para a máquina de quem usa).
- **Importar / exportar**: exporte seus campos em JSON e passe para outra pessoa importar.
- **Temas**: Floresta (terroso), claro/escuro/automático.

## Stack

Vite + React 19 + TypeScript + Tailwind v4 + zustand + zod.

## Desenvolvimento

```bash
npm install
npm run dev
npm run build
```

## Publicação

GitHub Pages via Actions (`.github/workflows/deploy.yml`) a cada push na `main`.
Em *Settings → Pages*, escolha **Source: GitHub Actions**.
