module.exports = {
  apps: [
    {
      name: "partku",
      cwd: __dirname,
      script: "src/server.ts",
      interpreter: "node",
      node_args: "--import tsx",
      instances: 1,
      exec_mode: "fork",
      max_memory_restart: "300M",
      env: { NODE_ENV: "production", PORT: 3010 },
    },
  ],
};