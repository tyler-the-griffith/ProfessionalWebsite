# tylergriffith.us: the parts around the site

The site at https://tylergriffith.us/ is built and published by the `portfolio-site` repo. This repo holds what
sits beside it in the same folder on the host:

| Folder | What it is |
|---|---|
| `2025-version/` | The previous site, frozen (tag `2025-version` is how it stood at the main address) |
| `JungaWorkspace/`, `stemroom/`, `convection/` | Apps the site links to. Their addresses don't move |
| `new-version-wip/` | Redirects the address the current site was built at to the main address |
| `*.pdf` | Kept at their original addresses, because the site and older links use them |

`.gitignore` lists the files that belong to the current site; don't add those here.

## Updating

Commit and push, then on the host:

```
ssh junga.com@ssh.us.stackcp.com
cd tylergriffith.us/
git pull
```
