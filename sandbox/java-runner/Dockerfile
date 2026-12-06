# The Java sandbox. Build from the repository root:
#   docker build -f sandbox/java-runner/Dockerfile -t java-sandbox .
# Run it ONLY on its own machine, as described in README.md.
FROM node:22-bookworm-slim

RUN apt-get update \
 && apt-get install -y --no-install-recommends openjdk-17-jdk-headless \
 && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY lib/learn/jdk.ts lib/learn/jdk.ts
COPY sandbox/java-runner/server.ts sandbox/java-runner/server.ts

# An unprivileged user, and nothing writable except /tmp (a tmpfs at run time).
RUN useradd --uid 10001 --no-create-home --shell /usr/sbin/nologin runner
USER runner
ENV NODE_ENV=production PORT=8790 TMPDIR=/tmp

EXPOSE 8790
CMD ["node", "--experimental-strip-types", "--no-warnings", "sandbox/java-runner/server.ts"]
