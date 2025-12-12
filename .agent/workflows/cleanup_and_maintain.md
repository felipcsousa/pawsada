---
description: Run maintenance checks (knip, lint) and clean up unused dependencies and files
---

1. Run knip to identify unused dependencies and files
   ```bash
   npx knip
   ```

2. Run lint to check for code quality issues
   ```bash
   npm run lint
   ```

3. If lint errors are found, fix them. If `knip` identifies unused dependencies or files, review them and remove if safe.

4. To remove unused dependencies identified by `knip`, run:
   ```bash
   npm uninstall <package-names>
   ```

5. To remove unused files identified by `knip`, run:
   ```bash
   rm <file-paths>
   ```
