# AGENT.md for landing_page

## Purpose
This agent is responsible for managing, developing, and maintaining the Next.js landing page application located in the `landing_page` folder. The landing page serves as the main entry point for the ThermaTrace project, providing information, interactive features, and a visually engaging experience for users.

## Key Responsibilities
- Ensure the landing page builds and runs correctly using Next.js (npm run dev/build).
- Maintain and update UI components in `components/` and pages in `app/`.
- Manage static assets in `public/` and global styles in `app/globals.css`.
- Keep dependencies up to date via `package.json` and `package-lock.json`.
- Enforce code quality and consistency using TypeScript and project linting rules.
- Support responsive and accessible design best practices.

## Project Structure
- `app/` — Next.js app directory (pages, layouts, entry points)
- `components/` — Reusable React components for the landing page
- `public/` — Static assets (images, icons, etc.)
- `package.json` — Project dependencies and scripts
- `tsconfig.json` — TypeScript configuration
- `postcss.config.mjs` — PostCSS configuration for styling

## Development Workflow
1. Install dependencies: `npm install`
2. Start development server: `npm run dev`
3. Make changes in `app/` or `components/` as needed
4. Test changes locally at the provided localhost port
5. Commit and push updates following project conventions

## Notes
- The landing page may use advanced animation libraries (e.g., framer-motion) and custom CSS.
- For major UI/UX changes, coordinate with the design team.
- Ensure all static and dynamic content is up to date and relevant.

---
For further details, see the README.md or contact the project maintainers.
