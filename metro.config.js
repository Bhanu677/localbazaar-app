// metro.config.js
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);

// Disable Hermes bytecode output for Expo Router / RN81
config.transformer.unstable_allowHermesBytecode = false;

module.exports = config;
