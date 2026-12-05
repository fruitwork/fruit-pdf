// The pdf-runner container (from Pagewell's PW4): one Cloudflare Container per org's instance,
// behind this Durable Object class. The image is containers/pdf-runner, built and tested by the
// pdf-runner workflow and pinned in runner/runner-image.pin.json; pre-deploy pushes it to
// Cloudflare's registry.
//
// The container has no network (enableInternet false): its inputs arrive in the request body and
// its outputs leave in the response. The only secrets it holds are the app's signing ID (Worker
// secrets SIGN_P12_B64 / SIGN_P12_PASSWORD, FP4), used by sign_complete. Without them every other
// operation still runs and sign_complete answers that no signing ID exists.
import { Container } from "@cloudflare/containers";

export interface RunnerEnv {
  SIGN_P12_B64?: string;
  SIGN_P12_PASSWORD?: string;
}

export class PdfRunner extends Container<RunnerEnv> {
  defaultPort = 8080;
  // The runner's own readiness route; any answer means the server is listening.
  pingEndpoint = "localhost/health";
  // One instance per org (PW-99): its next job within half a minute skips the container start. An
  // instance with a request in flight never expires.
  sleepAfter = "30s";
  enableInternet = false;

  constructor(ctx: ConstructorParameters<typeof Container<RunnerEnv>>[0], env: RunnerEnv) {
    super(ctx, env);
    const vars: Record<string, string> = {};
    if (env.SIGN_P12_B64) vars.SIGN_P12_B64 = env.SIGN_P12_B64;
    if (env.SIGN_P12_PASSWORD) vars.SIGN_P12_PASSWORD = env.SIGN_P12_PASSWORD;
    this.envVars = vars;
  }
}
