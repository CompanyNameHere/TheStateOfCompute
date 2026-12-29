// PM2 config for the bare-metal / LXC deployment (see docs/deployment.md).
// Docker deployments use docker-compose.yml instead and ignore this file.
module.exports = {
  apps: [
    {
      name: "state-of-compute",
      // The standalone build from `next build` (output: "standalone").
      // Self-contained, so it does not depend on node_modules at runtime.
      script: ".next/standalone/server.js",
      cwd: __dirname,

      // MUST stay 1. The rate limiter in src/lib/rate-limit.ts is per-process,
      // and SQLite does not want concurrent writers from separate processes.
      instances: 1,
      exec_mode: "fork",

      env: {
        NODE_ENV: "production",
        PORT: 3000,
        // Bind to loopback only: nginx terminates TLS and is the sole entry
        // point. The app trusts X-Forwarded-For, so it must not be reachable
        // directly from the network.
        HOSTNAME: "127.0.0.1",
        NEXT_TELEMETRY_DISABLED: "1",
        // sharp over-allocates malloc arenas per thread on glibc without this.
        MALLOC_ARENA_MAX: "2",
      },

      watch: false,
      max_memory_restart: "600M",
      error_file: "./logs/pm2-err.log",
      out_file: "./logs/pm2-out.log",
      log_date_format: "YYYY-MM-DD HH:mm:ss",
      merge_logs: true,
      restart_delay: 4000,
      autorestart: true,
      // Stop a crash-loop from spinning the CPU forever.
      max_restarts: 10,
      min_uptime: "30s",
      kill_timeout: 10000,
    },
  ],
};
