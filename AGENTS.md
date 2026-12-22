# Agents

### Git workflow (mandatory)

- **Always commit and push automatically** after finishing work — do **not** ask for confirmation before committing or pushing.
- **Always work directly on `main`** and push to `origin/main`. Do **not** create feature branches or PRs unless explicitly asked.
- **Always set both author and committer** to the GitHub identity accepted by Vercel:
  - Name: `Ayachui`
  - Email: `259912457+Ayachui@users.noreply.github.com`
  - Never commit as `Antigravity <noreply@github.com>`.
  ```bash
  GIT_COMMITTER_NAME="Ayachui" \
  GIT_COMMITTER_EMAIL="259912457+Ayachui@users.noreply.github.com" \
  git commit --author="Ayachui <259912457+Ayachui@users.noreply.github.com>" -m "..."
  git push origin main
  ```
- Do not commit generated cache files like `tsconfig.tsbuildinfo`.
