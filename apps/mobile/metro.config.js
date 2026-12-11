const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// Watch all files in the monorepo (including packages/shared)
config.watchFolders = [monorepoRoot];

// Let Metro know where to resolve packages from in npm workspaces
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];

// Force Metro to resolve packages/shared cleanly
config.resolver.disableHierarchicalLookup = true;

module.exports = config;
