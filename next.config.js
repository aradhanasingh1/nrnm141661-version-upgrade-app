const withTypescript = require('@zeit/next-typescript');
const webpackConfig = require('./webpack.config');

module.exports = withTypescript({
  webpack: (config) => {
    Object.assign(config.resolve.alias, webpackConfig.resolve.alias);
    return config;
  },

  reactStrictMode: false,

  onDemandEntries: {
    maxInactiveAge: 1000 * 60 * 60,
    pagesBufferLength: 5,
  },
});
