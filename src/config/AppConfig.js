class AppConfig {
  static instance;
  constructor() { if (AppConfig.instance) return AppConfig.instance; this.port = Number(process.env.PORT || 3000); AppConfig.instance = this; }
  static getInstance() { return AppConfig.instance || new AppConfig(); }
}
module.exports = AppConfig;
