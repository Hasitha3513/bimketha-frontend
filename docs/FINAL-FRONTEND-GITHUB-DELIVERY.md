# Six-branch delivery

BIMKETHA-FINAL-CLOSURE supersedes the previous local-only delivery. The owner authorizes these six heads on the public repository [Hasitha3513/bimketha-frontend](https://github.com/Hasitha3513/bimketha-frontend). No tags, main update, merge, pull request, release or deployment. This document records the pre-publication scope. The owner receipt records the final commit, backup digest and live result after committing this file.

|Branch|SHA before closure|Unpublished increment|Remote at intake|
|---|---|---:|---|
|feature/v8.4-frontend-business-logic-audit|01c30456bad7aae28036a4994735c6134cfae186|19|Absent|
|feature/v8.5-frontend-functional-completion|998648ba3d988a909d817284fb7fcbe353b376f8|22|Absent|
|feature/v8.6-remaining-frontend-completion|eb1d9aa50fd15f7cb9ef17c6a0d60af6096e77d2|24|Absent|
|feature/v8.7-mobile-paint-recovery|ffb679b4c83f76651ca87d0fe2089f68e9321514|4|Absent|
|feature/v8.8-product-lcp-mobile-tbt|5bcdf41dc8fd05d3c3696a47ec00db52cf60a200|5|Absent|
|fix/frontend-final-acceptance|28ad4170e485650282e31c0492d5d331f6b10655|10|Absent|

The chain starts at published V8.3 `572b61fb6c7726d46cb1a3d14d26e10283f0ed60`. The existing 84 commits include the previous two local delivery commits. Only the correction head advances. Main at intake was `5c5b1e305b7693d6db58678afe680cd4d750e093`.

## Release checks

- Verify both origin URLs, GitHub access and live refs. The workflow API reported zero workflows, hooks returned an empty list and Pages returned HTTP 404. No deployment configuration appeared in the outgoing history. No authorization to deploy.
- Inventory all paths in the outgoing commits, including later removals. Scan new reachable blobs and commit messages since V8.3 for credential signatures, personal paths and contacts, sensitive filenames, generated files and opaque strings. The apparent home path was a relative storefront import crossing a line boundary in the scan. Pattern checks cannot guarantee the absence of every secret.
- Require a clean tree and compare committed application files with tested c780435. Back up with `git bundle create <external-file> --all`. Verify the bundle, restore into an isolated mirror, run full fsck, compare every head and check the old and new unpublished commit sets against the restored history. Preserve earlier bundles. Browser storage and ordinary uncommitted files are outside a Git bundle.
- Refresh origin without tags. Require new, identical or fast-forward heads. Use the exact table names as both sides of each refs/heads/ refspec. Run an atomic dry run with push.followTags=false before the atomic push with upstream tracking. Stop on conflict.
- Fetch the six tracking references, compare local and live SHA with git ls-remote, confirm expected upstream names and zero divergence, compare main before and after, and count any local commits missing from remotes. Check workflow activity. A local commit or a dry run alone cannot establish publication.
