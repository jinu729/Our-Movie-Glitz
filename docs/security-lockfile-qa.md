# Dependency candidate QA

Run 47816933891: backend audit 30 → 8, frontend 81 → 35, but MySQL updated driver rejected untrusted RSA key retrieval. Candidate not committed. CI now copies the database container's public key directly; no automatic insecure key retrieval is enabled. For non-CI deployments use verified TLS or a trusted key configured through DB_SERVER_PUBLIC_KEY_FILE; deployment verification remains necessary.
