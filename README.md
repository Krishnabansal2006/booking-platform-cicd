# Booking Platform CI/CD Pipeline

## Assumptions

- Both the React frontend and Node.js backend are in one repository using npm.
- Developers work on feat/, fix/, or chore/ branches and open a Pull Request instead of pushing straight to main.
- Tests run with Jest and a temporary PostgreSQL container, and deployment uses Docker (simulated with echo commands here).

## Pipeline Architecture

The workflow runs when someone pushes to a working branch (feat/, fix/, chore/), opens a Pull Request to main, or merges code into main.

- quality: Runs Prettier and ESLint to check formatting and code style.
- test: Starts a PostgreSQL database container and runs the Jest tests at the same time as quality.
- build: Waits for quality and test to finish, then compiles TypeScript and builds the Docker image.
- deploy: Kept in the same workflow so it never runs if a check fails. It waits for build and uses an if condition so it only runs on pushes to main.

```mermaid
flowchart TD
    Start(["Push (feat/fix/chore/main) or PR to main"])

    Start --> Quality["quality<br/>(Prettier + ESLint)"]
    Start --> Test["test<br/>(PostgreSQL + Jest)"]

    Quality --> Build["build<br/>(TypeScript build + Docker image)"]
    Test --> Build

    Build --> Check{"Push to main?"}
    Check -- "No" --> Done(["Done (checks passed)"])
    Check -- "Yes" --> Deploy["deploy<br/>(Deploy Docker container)"]
```

## Key Design Decisions

### Parallel vs. Sequential Jobs
Checking formatting and running tests do not affect each other, so running quality and test together saves time. build waits for both via needs, and deploy waits for build so broken code never goes live.

### Caching
I turned on npm caching in actions/setup-node, which links the cache to package-lock.json. When packages stay the same, npm ci finishes in a few seconds instead of downloading everything again.

### Dependencies and Build Outputs
Each job runs npm ci on a fresh virtual machine to keep things clean and separate. In a real setup, build would upload the Docker image to Docker Hub and deploy would pull that same image.

### Triggers
Feature branches and PRs run quality, test, and build to catch mistakes before review. Merging into main runs them one more time to make sure combined changes work together, then runs deploy.

### Handling Failures
If any step fails, that job stops right away and GitHub skips the remaining jobs automatically. With branch protection rules on main, a failed check also blocks the PR merge button.

### Protecting Production and Secrets
deploy only runs on pushes to main, and passwords or tokens belong in GitHub Secrets instead of the YAML file. We can also add a GitHub Environment to deploy if we want manual approval before releasing.

## Scenario Answers

### 1. Tests take 15 minutes
Split unit and database tests into separate parallel jobs, or split Jest across multiple runners to run parts of the tests at the same time. We can also run quick unit tests on every push and save slow tests for PRs to main.

### 2. Adding a staging environment
Add a deploy-staging job right after build to put the new container on a test server first and run a quick check. Once that passes, add a deploy-production job that waits for manual approval before going live.

### 3. Rapid commits pushed in a row
No—use a concurrency setting with cancel-in-progress set to true on feature branches so older runs cancel automatically, while keeping it false on main so a live deploy never gets cut off.

### 4. Repeated dependency installs
With npm caching turned on, npm ci only takes a few seconds and keeps every job separate. If node_modules got really big, one install job could cache node_modules for the other jobs to reuse.

### 5. Deployment fails halfway through
Start the new Docker container while the old one is still running, and switch traffic over only after a health check passes. Tagging images with the commit ID instead of only latest also makes rolling back instant.