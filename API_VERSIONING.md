# API versioning

`/api/v1/*` is the supported API surface for Stickly clients.

The unversioned authenticated `/api/*` resource routes are a temporary compatibility contract. They return `Deprecation: true`, a `Sunset` date of 16 September 2027, and a `Link` header identifying `/api/v1` as the successor. New client code must use `/api/v1/*`; the compatibility routes will be removed after the sunset date.

The legacy contract is covered by `backend/tests/Feature/FrontendApiTest.php`.
