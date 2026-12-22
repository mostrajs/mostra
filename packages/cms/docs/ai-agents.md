# AI agents

This page shows how a coding agent, such as Claude Code, Codex or Cursor, learns to build with the plugin: through its agent skills, and through the docs in a form agents read. [Getting started](./getting-started.md) covers the setup the skills follow.

## Agent skills

Mostra's agent skills teach your agent how to model content with the plugin and how to show it in a storefront. Install them in your project's folder with the [`skills` CLI](https://github.com/vercel-labs/skills), which needs Node.js 22.20 or later:

```bash
npx skills add mostrajs/skills
```

The skills are open source, in the [mostrajs/skills](https://github.com/mostrajs/skills) repository:

- **`mostra-cms-backend`** - writes your content models, the CMS config, and backend code that reads or writes documents through the plugin's workflows.
- **`mostra-cms-storefront`** - reads documents from the Store API and renders their blocks, rich text, media, and links in your storefront.

Your agent loads a skill when a task needs it. Before it writes code, the skill asks you a few questions, such as what kind of content you need and whether it has drafts. When you ask your agent to go ahead without questions, it takes the recommended options and lists them.

### Installing one skill

A storefront in a repository of its own needs only the storefront skill:

```bash
npx skills add mostrajs/skills --skill mostra-cms-storefront
```

- **`--skill <name>`** installs the skills you name.
- **`-a <agent>`** installs for one agent, such as `-a claude-code`.
- **`-g`** installs for your user, in every project.

`npx skills update` brings the latest version of the skills.

## Docs for agents

Each page of these docs has a Markdown version at the same address with `.md`, such as `https://mostrajs.com/docs/cms/models.md`. The skills fetch these pages when a task needs the details, and any agent can read them the same way.

- **`https://mostrajs.com/llms.txt`** lists every page of the docs and the tutorials, each with one sentence on what it covers.
- **`https://mostrajs.com/docs/cms/llms-full.txt`** holds every page of the CMS docs in one file, for an agent that reads them all at once.
