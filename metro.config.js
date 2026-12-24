const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Exclude Python backend from Metro
config.resolver.blockList = [
    /StudyKaro-Whisper[\\/].*/
];

module.exports = config;