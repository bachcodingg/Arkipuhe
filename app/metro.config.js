// The app shares its tested logic with the rest of the repo, one folder up.
const { getDefaultConfig } = require("expo/metro-config");
const path = require("node:path");

const config = getDefaultConfig(__dirname);
config.watchFolders = [path.join(__dirname, "../src"), path.join(__dirname, "../ml/normaliser")];
config.resolver.nodeModulesPaths = [path.join(__dirname, "node_modules")];
module.exports = config;
