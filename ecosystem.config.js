// PM2 Process Manager Configuration for Seekho
// Used by cPanel's "Setup Node.js App" or manual PM2 deployment
module.exports = {
  apps: [
    {
      name: 'seekho',
      script: 'server.js',
      cwd: './',
      instances: 1,
      exec_mode: 'fork',
      env_production: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      // Restart policy
      max_restarts: 10,
      min_uptime: '10s',
      max_memory_restart: '512M',

      // Logging
      error_file: './logs/pm2-error.log',
      out_file: './logs/pm2-out.log',
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
      merge_logs: true,

      // Watch (disabled in production)
      watch: false,
      ignore_watch: ['node_modules', '.next', 'logs', '.git'],
    },
  ],
}
