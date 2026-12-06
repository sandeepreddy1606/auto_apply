# Java sandbox

The hosted app never runs a learner's code itself. When the course needs full Java (a real JDK), the app sends the program here: a separate machine whose only job is to compile and run untrusted Java, in layers of limits.

| Layer | Limits |
|---|---|
| The machine | Its own small VM. Nothing else runs on it, and it holds no secrets except the sandbox token. **Outbound traffic is blocked** in the cloud firewall (for example, an empty egress list in the Oracle Cloud security list); only the app's address may reach port 8790. |
| The container | Read-only filesystem, a size-capped `/tmp`, an unprivileged user, no extra capabilities, capped memory, processes and CPU (`docker run` flags below). Using gVisor (`--runtime=runsc`) adds a second kernel boundary and is recommended. |
| Each run | Compile time 30 s, run time 0.5–10 s, JVM heap 256 MB, stack 8 MB, output 200 KB, its own temporary folder, two runs at a time (`lib/learn/jdk.ts`, `server.ts`). |

## Set up

On the sandbox VM (Ubuntu, with Docker):

```bash
git clone <this repository> && cd <it>
docker build -f sandbox/java-runner/Dockerfile -t java-sandbox .
docker run -d --name java-sandbox --restart unless-stopped \
  -p 8790:8790 \
  -e JAVA_SANDBOX_TOKEN="<a long random secret>" \
  --read-only --tmpfs /tmp:rw,size=128m,exec \
  --memory 1g --memory-swap 1g --pids-limit 256 --cpus 1.5 \
  --cap-drop ALL --security-opt no-new-privileges \
  java-sandbox
```

Then, on the app server, set:

```
JAVA_SANDBOX_URL=http://<sandbox-vm-private-ip>:8790
JAVA_SANDBOX_TOKEN=<the same secret>
```

The course shows "Full Java" as available once `GET /api/learn/run` reports `mode: "sandbox"`.

## Check it

```bash
curl -s http://<vm>:8790/health
curl -s -X POST http://<vm>:8790/run -H "Authorization: Bearer <secret>" -H "Content-Type: application/json" \
  -d '{"source":"public class Main { public static void main(String[] a) { System.out.println(6*7); } }","fileName":"Main.java","mainClass":"Main"}'
```

The free Oracle VM is ARM: `node:22-bookworm-slim` and `openjdk-17-jdk-headless` both exist for ARM, so the same image builds there.
